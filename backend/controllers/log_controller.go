package controllers

import (
	"database/sql"
	"log"
	"net/http"

	"do-backlog-app/models"

	"github.com/gin-gonic/gin"
)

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

func GetLogs(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		query := `SELECT id, "user", role, action, module, details, created_at FROM audit_logs ORDER BY created_at DESC`
		rows, err := db.Query(query)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mengambil data log"})
			return
		}
		defer rows.Close()

		var logs []models.AuditLog
		for rows.Next() {
			var l models.AuditLog
			if err := rows.Scan(&l.ID, &l.User, &l.Role, &l.Action, &l.Module, &l.Details, &l.CreatedAt); err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Error scanning log data"})
				return
			}
			logs = append(logs, l)
		}

		if logs == nil {
			logs = []models.AuditLog{}
		}

		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"data":    logs,
		})
	}
}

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
