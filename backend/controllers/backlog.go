package controllers

import (
	"database/sql"
	"do-backlog-app/models"
	"fmt"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
)

// 1. GET ALL BACKLOGS
func GetBacklogs(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		role := c.Query("role")
		username := c.Query("username")

		var rows *sql.Rows
		var err error

		// Ditambahkan project dan module ke dalam query SELECT
		query := `SELECT id, task_name, purpose, pic, customer, project, module, start_date, end_date, status, 
				  complexity, difficulty, priority, request_by, is_event, visibility, created_at FROM backlogs`

		if role == "superior" {
			rows, err = db.Query(query + " ORDER BY created_at DESC")
		} else {
			rows, err = db.Query(query+`
						WHERE pic = $1
						OR visibility = 'all'
						OR visibility = 'programmer'
						ORDER BY created_at DESC`,
				username)
		}

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		defer rows.Close()

		var list []models.Backlog
		for rows.Next() {
			var b models.Backlog
			var startDate, endDate time.Time

			// Scan data termasuk project dan module
			err := rows.Scan(&b.BacklogCode, &b.TaskName, &b.Purpose, &b.Pic, &b.Customer, &b.Project, &b.Module, &startDate, &endDate,
				&b.Status, &b.Complexity, &b.Difficulty, &b.Priority, &b.RequestBy, &b.IsEvent, &b.Visibility, &b.CreatedAt)

			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
				return
			}

			b.StartDate = startDate.Format("2006-01-02")
			b.EndDate = endDate.Format("2006-01-02")
			list = append(list, b)
		}

		if list == nil {
			list = []models.Backlog{}
		}
		c.JSON(http.StatusOK, list)
	}
}

// 2. POST ADD BACKLOG
func CreateBacklog(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		var input models.Backlog

		if err := c.ShouldBindJSON(&input); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		role := c.Query("role")
		username := c.Query("username")

		var lastCode string

		err := db.QueryRow(`
			SELECT COALESCE(id, '')
			FROM backlogs
			WHERE id ~ '^BLG-[0-9]+$'
			ORDER BY CAST(REPLACE(id, 'BLG-', '') AS INTEGER) DESC
			LIMIT 1
		`).Scan(&lastCode)

		if err != nil && err != sql.ErrNoRows {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": err.Error(),
			})
			return
		}

		nextNumber := 1

		if lastCode != "" {
			var currentNumber int

			_, err = fmt.Sscanf(lastCode, "BLG-%d", &currentNumber)
			if err == nil {
				nextNumber = currentNumber + 1
			}
		}

		backlogCode := fmt.Sprintf("BLG-%05d", nextNumber)

		if role == "programmer" {
			input.Pic = username
			input.Visibility = username
		}

		query := `
			INSERT INTO backlogs ( id, task_name, pic, customer, project, module, start_date, 
				end_date, status, complexity, difficulty, priority, request_by, is_event, 
				visibility, purpose, created_at
			)
			VALUES (
				$1,$2,$3,$4,$5,$6,$7,$8,
				$9,$10,$11,$12,$13,$14,$15,$16,$17
			)
		`

		_, err = db.Exec(
			query, backlogCode, input.TaskName, input.Pic, input.Customer, input.Project,
			input.Module, input.StartDate, input.EndDate, "Open", input.Complexity, input.Difficulty,
			input.Priority, input.RequestBy, input.IsEvent, input.Visibility, input.Purpose,
			time.Now(),
		)

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": err.Error(),
			})
			return
		}

		// 📝 [LOG TRAIL] Catat aktivitas Create Backlog
		RecordLog(db, username, role, "CREATE", "Backlog", fmt.Sprintf("Membuat backlog baru: %s (%s)", backlogCode, input.TaskName))

		c.JSON(http.StatusOK, gin.H{
			"message":      "Data berhasil ditambahkan!",
			"backlog_code": backlogCode,
		})
	}
}

// 3. PUT EDIT BACKLOG
func UpdateBacklog(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("id")

		// Tangkap username & role dari query param untuk Log
		username := c.Query("username")
		role := c.Query("role")

		var input models.Backlog
		if err := c.ShouldBindJSON(&input); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		// Query UPDATE mencakup project, module, dan end_date
		query := `UPDATE backlogs SET task_name = $1, customer = $2, project = $3, module = $4, 
				  start_date = $5, end_date = $6, complexity = $7, difficulty = $8, priority = $9, 
				  is_event = $10, request_by = $11, visibility = $12, purpose = $13 WHERE id = $14`

		_, err := db.Exec(query, input.TaskName, input.Customer, input.Project, input.Module,
			input.StartDate, input.EndDate, input.Complexity, input.Difficulty, input.Priority, input.IsEvent, input.RequestBy, input.Visibility, input.Purpose, id)

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		// 📝 [LOG TRAIL] Catat aktivitas Update Backlog
		RecordLog(db, username, role, "UPDATE", "Backlog", fmt.Sprintf("Memperbarui data backlog ID: %s", id))

		c.JSON(http.StatusOK, gin.H{"message": "Backlog berhasil diperbarui!"})
	}
}

// 4. POST UPDATE STATUS
func UpdateBacklogStatus(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("id")

		// Tangkap username & role dari query param untuk Log
		username := c.Query("username")
		role := c.Query("role")

		type StatusInput struct {
			Status string `json:"status" binding:"required"` // Postpone, Reject, Done, Open
		}

		var input StatusInput
		if err := c.ShouldBindJSON(&input); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Status wajib diisi"})
			return
		}

		var err error

		if input.Status == "Done" {
			_, err = db.Exec(`
		UPDATE backlogs
		SET status = $1,
			actual_finish_date = NOW()
		WHERE id = $2
		  AND actual_finish_date IS NULL `, input.Status, id)
		} else {
			_, err = db.Exec(`
		UPDATE backlogs
		SET status = $1
		WHERE id = $2`, input.Status, id)
		}

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		// 📝 [LOG TRAIL] Catat aktivitas Update Status Backlog
		RecordLog(db, username, role, "UPDATE_STATUS", "Backlog", fmt.Sprintf("Mengubah status backlog ID: %s menjadi '%s'", id, input.Status))

		c.JSON(http.StatusOK, gin.H{
			"message": fmt.Sprintf("Status berhasil diubah menjadi %s", input.Status),
		})
	}
}

// 5. DELETE BACKLOG
func DeleteBacklog(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("id")

		// Tangkap username & role dari query param untuk Log
		username := c.Query("username")
		role := c.Query("role")

		_, err := db.Exec("DELETE FROM backlogs WHERE id = $1", id)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		// 📝 [LOG TRAIL] Catat aktivitas Delete Backlog
		RecordLog(db, username, role, "DELETE", "Backlog", fmt.Sprintf("Menghapus backlog ID: %s", id))

		c.JSON(http.StatusOK, gin.H{"message": "Backlog berhasil dihapus!"})
	}
}

// 6. GET NATIONAL EVENTS
func GetNationalEvents(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {

		monthStr := c.Query("month")
		yearStr := c.Query("year")

		month, err := strconv.Atoi(monthStr)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"status":  false,
				"message": "Format month tidak valid",
			})
			return
		}

		year, err := strconv.Atoi(yearStr)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"status":  false,
				"message": "Format year tidak valid",
			})
			return
		}

		query := `
			SELECT
				id,
				event_name,
				event_date,
				is_holiday,
				created_at,
				updated_at
			FROM national_events
			WHERE EXTRACT(MONTH FROM event_date)::int = $1
			AND EXTRACT(YEAR FROM event_date)::int = $2
			ORDER BY event_date ASC
		`

		rows, err := db.Query(query, month, year)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"status":  false,
				"message": "Gagal mengambil data dari database",
				"error":   err.Error(),
			})
			return
		}
		defer rows.Close()

		var events []models.NationalEvent

		for rows.Next() {
			var ev models.NationalEvent

			err := rows.Scan(
				&ev.ID,
				&ev.EventName,
				&ev.EventDate,
				&ev.IsHoliday,
				&ev.CreatedAt,
				&ev.UpdatedAt,
			)

			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{
					"status":  false,
					"message": "Gagal scan data event nasional",
					"error":   err.Error(),
				})
				return
			}

			events = append(events, ev)
		}

		if events == nil {
			events = []models.NationalEvent{}
		}

		c.JSON(http.StatusOK, events)
	}
}
