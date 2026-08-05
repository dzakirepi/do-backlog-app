package controllers

import (
	"database/sql"
	"log"
	"net/http"

	"do-backlog-app/models"

	"github.com/gin-gonic/gin"
)

// RecordLog dapat dipanggil secara internal oleh fungsi/handler lain di backend
func RecordLog(db *sql.DB, user, role, action, module, details string) {
	query := `
		INSERT INTO audit_logs ("user", role, action, module, details)
		VALUES ($1, $2, $3, $4, $5)
	`
	_, err := db.Exec(query, user, role, action, module, details)
	if err != nil {
		log.Printf("⚠️ Gagal mencatat log trail: %v\n", err)
	}
}

// GetLogs mengambil seluruh data log dari database
func GetLogs(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		query := `
			SELECT id, "user", role, action, module, details, created_at 
			FROM audit_logs 
			ORDER BY created_at DESC
		`
		rows, err := db.Query(query)
		if err != nil {
			log.Printf("⚠️ Query error: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mengambil data log"})
			return
		}
		defer rows.Close()

		logs := []models.AuditLog{}
		for rows.Next() {
			var l models.AuditLog
			if err := rows.Scan(&l.ID, &l.User, &l.Role, &l.Action, &l.Module, &l.Details, &l.CreatedAt); err != nil {
				log.Printf("⚠️ Scan error: %v", err)
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Error scanning log data"})
				return
			}
			logs = append(logs, l)
		}

		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"data":    logs,
		})
	}
}

// CreateLogHandler mencatat log baru via HTTP POST request
func CreateLogHandler(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		var logInput models.AuditLog
		if err := c.ShouldBindJSON(&logInput); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid JSON payload"})
			return
		}

		RecordLog(db, logInput.User, logInput.Role, logInput.Action, logInput.Module, logInput.Details)

		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"message": "Log berhasil dicatat",
		})
	}
}

func ClearLogsHandler(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		_, err := db.Exec(`TRUNCATE TABLE audit_logs RESTART IDENTITY`)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal menghapus log dari database"})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"message": "Seluruh data log berhasil dibersihkan",
		})
	}
}
