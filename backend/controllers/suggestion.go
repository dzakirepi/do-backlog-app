package controllers

import (
	"database/sql"
	"net/http"

	"github.com/gin-gonic/gin"
)

// Handler dummy tambahan jika diperlukan (karena sebagian besar sudah ada di system.go)
func GetSuggestionStats(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"message": "Statistik saran siap",
		})
	}
}