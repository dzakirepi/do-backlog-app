package controllers

import (
	"database/sql"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5" // Pastikan kamu menggunakan library JWT untuk session
	"golang.org/x/crypto/bcrypt"
)

type LoginRequest struct {
	Username string `json:"username" binding:"required"`
	Password string `json:"password" binding:"required"`
}

// Ganti dengan secret key skripsi kamu
var jwtSecret = []byte("secret_key_skripsi_pt_doi_2026")

func LoginHandler(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req LoginRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Format input tidak sesuai"})
			return
		}

		var dbPassword string
		var role string
		var isActive bool
		var incorrectPassword int

		// 1. Ambil data user beserta kolom keamanan baru dari DB
		query := "SELECT password, role, is_active, incorrect_password FROM users WHERE username = $1"
		err := db.QueryRow(query, req.Username).Scan(&dbPassword, &role, &isActive, &incorrectPassword)

		if err == sql.ErrNoRows {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Username tidak terdaftar"})
			return
		} else if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal memproses data"})
			return
		}

		// 2. Cek apakah akun terblokir/nonaktif karena salah password > 5 kali
		if !isActive {
			c.JSON(http.StatusForbidden, gin.H{"error": "Akun Anda dinonaktifkan. Silakan hubungi Superior untuk aktivasi kembali."})
			return
		}

		// 3. Bandingkan password teks asli dengan Hash Bcrypt
		err = bcrypt.CompareHashAndPassword([]byte(dbPassword), []byte(req.Password))
		if err != nil {
			// Password Salah -> Naikkan jumlah incorrect_password di DB
			incorrectPassword++

			if incorrectPassword >= 5 {
				// Jika sudah 5 kali salah, kunci akun (is_active = false)
				db.Exec("UPDATE users SET incorrect_password = $1, is_active = false WHERE username = $2", incorrectPassword, req.Username)
				c.JSON(http.StatusForbidden, gin.H{"error": "Anda telah salah password 5 kali. Akun Anda otomatis dinonaktifkan!"})
			} else {
				// Update jumlah percobaan salah saja
				db.Exec("UPDATE users SET incorrect_password = $1 WHERE username = $2", incorrectPassword, req.Username)
				sisaPercobaan := 5 - incorrectPassword
				c.JSON(http.StatusUnauthorized, gin.H{"error": "Password yang Anda masukkan salah. Sisa percobaan: " + string(rune(sisaPercobaan+'0'))})
			}
			return
		}

		// 4. Jika Login Sukses -> Reset hitungan salah & Update last_login ke waktu sekarang
		_, err = db.Exec("UPDATE users SET incorrect_password = 0, last_login = $1 WHERE username = $2", time.Now(), req.Username)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal memperbarui session di database"})
			return
		}

		// 5. Generate JWT Token dengan masa kedaluwarsa 30 Menit untuk Auto Logout
		expirationTime := time.Now().Add(30 * time.Minute)
		claims := jwt.MapClaims{
			"username": req.Username,
			"role":     role,
			"exp":      expirationTime.Unix(), // Kunci auto-logout ada di sini
		}

		token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
		tokenString, err := token.SignedString(jwtSecret)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal membuat session token"})
			return
		}

		// Kirim response sukses ke React frontend
		c.JSON(http.StatusOK, gin.H{
			"token":   tokenString,
			"role":    role,
			"message": "Login berhasil!",
		})
	}
}
