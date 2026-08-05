package controllers

import (
	"database/sql"
	"fmt"
	"net/http"

	"github.com/gin-gonic/gin"
)

type MenuResponse struct {
	Name string `json:"name"`
	Icon string `json:"icon"`
	Path string `json:"path"`
}
type Suggestion struct {
	ID              int    `json:"id"`
	UserID          int    `json:"user_id"`
	Username        string `json:"username"`
	Title           string `json:"title"`
	Category        string `json:"category"`
	Content         string `json:"content"`
	Status          string `json:"status"`
	ManagerFeedback string `json:"manager_feedback"`
}

func GetMenus(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		role := c.Query("role")
		if role == "" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Role tidak boleh kosong"})
			return
		}

		rows, err := db.Query("SELECT name, icon, path FROM menus WHERE role_id = $1", role)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mengambil data menu"})
			return
		}
		defer rows.Close()

		var listMenu []MenuResponse
		for rows.Next() {
			var m MenuResponse
			if err := rows.Scan(&m.Name, &m.Icon, &m.Path); err == nil {
				listMenu = append(listMenu, m)
			}
		}

		c.JSON(http.StatusOK, listMenu)
	}
}

func GetSuggestions(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"message": "Endpoint saran siap"})
	}
}

func CreateSuggestion(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		username := c.Query("username")
		role := c.Query("role")
		RecordLog(db, username, role, "CREATE", "Suggestion", "Membuat saran/masukan baru ke sistem")

		c.JSON(http.StatusOK, gin.H{"message": "Endpoint tambah saran siap"})
	}
}

func UpdateSuggestionStatus(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("id")
		username := c.Query("username")
		role := c.Query("role")

		RecordLog(db, username, role, "UPDATE", "Suggestion", fmt.Sprintf("Memberikan feedback atau mengubah status pada saran ID: %s", id))

		c.JSON(http.StatusOK, gin.H{"message": "Endpoint feedback siap"})
	}
}
