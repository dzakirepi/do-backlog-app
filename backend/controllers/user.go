package controllers

import (
	"database/sql"
	"do-backlog-app/models"
	"fmt"
	"net/http"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
)

// 1. GET Semua User
func GetUsers(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		rows, err := db.Query("SELECT id, username, role, name, is_active FROM users")
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		defer rows.Close()

		var users []models.User
		for rows.Next() {
			var u models.User
			if err := rows.Scan(&u.ID, &u.Username, &u.Role, &u.Name, &u.IsActive); err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
				return
			}
			users = append(users, u)
		}

		if users == nil {
			users = []models.User{}
		}

		c.JSON(http.StatusOK, users)
	}
}

// 2. POST Tambah User
func CreateUser(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		username := c.Query("username")
		role := c.Query("role")

		var input models.User
		if err := c.ShouldBindJSON(&input); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		if input.Password == "" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Password tidak terbaca dari frontend atau kosong!"})
			return
		}

		hashed, err := bcrypt.GenerateFromPassword([]byte(input.Password), bcrypt.DefaultCost)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal enkripsi password"})
			return
		}

		query := `INSERT INTO users (username, password, role, name, is_active, incorrect_password) 
				  VALUES ($1, $2, $3, $4, $5, $6)`

		_, err = db.Exec(query, input.Username, string(hashed), input.Role, input.Name, true, 0)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		RecordLog(db, username, role, "CREATE", "User", fmt.Sprintf("Membuat user baru: %s (%s)", input.Username, input.Role))

		c.JSON(http.StatusOK, gin.H{"message": "User berhasil dibuat"})
	}
}

func ResetUserPassword(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("id")
		username := c.Query("username")
		role := c.Query("role")

		type PasswordInput struct {
			Password string `json:"password" binding:"required"`
		}

		var input PasswordInput
		if err := c.ShouldBindJSON(&input); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Format input password tidak sesuai atau kosong"})
			return
		}

		hashed, err := bcrypt.GenerateFromPassword([]byte(input.Password), bcrypt.DefaultCost)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal enkripsi password baru"})
			return
		}

		query := `UPDATE users SET password = $1, incorrect_password = 0, is_active = true WHERE id = $2`
		_, err = db.Exec(query, string(hashed), id)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal menyimpan ke database"})
			return
		}

		RecordLog(db, username, role, "RESET_PASSWORD", "User", fmt.Sprintf("Melakukan reset password untuk user ID: %s", id))

		c.JSON(http.StatusOK, gin.H{"message": "Password berhasil diperbarui"})
	}
}

func UpdateUser(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("id")
		username := c.Query("username")
		role := c.Query("role")

		var input models.User
		if err := c.ShouldBindJSON(&input); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		query := `UPDATE users SET username = $1, name = $2, role = $3 WHERE id = $4`
		_, err := db.Exec(query, input.Username, input.Name, input.Role, id)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		RecordLog(db, username, role, "UPDATE", "User", fmt.Sprintf("Memperbarui data profil user ID: %s (%s)", id, input.Username))

		c.JSON(http.StatusOK, gin.H{"message": "User berhasil diupdate"})
	}
}

func ToggleUserStatus(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("id")
		username := c.Query("username")
		role := c.Query("role")

		var isActive bool
		err := db.QueryRow("SELECT is_active FROM users WHERE id = $1", id).Scan(&isActive)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": "User tidak ditemukan"})
			return
		}

		newStatus := !isActive
		_, err = db.Exec("UPDATE users SET is_active = $1 WHERE id = $2", newStatus, id)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		statusText := "Aktif"
		if !newStatus {
			statusText = "Non-Aktif"
		}
		RecordLog(db, username, role, "TOGGLE_STATUS", "User", fmt.Sprintf("Mengubah status user ID: %s menjadi %s", id, statusText))

		c.JSON(http.StatusOK, gin.H{"message": "Status diubah", "is_active": newStatus})
	}
}
