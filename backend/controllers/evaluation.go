package controllers

import (
	"database/sql"
	"do-backlog-app/models"
	"math"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
)

// GetReport: Endpoint untuk mengambil data dan memicu perhitungan SAW
func GetReport(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		// 1. Ambil Kriteria (Bobot) dari database
		rowsK, _ := db.Query("SELECT kode, bobot, jenis FROM kriteria")
		var kriteria []models.Kriteria
		for rowsK.Next() {
			var k models.Kriteria
			rowsK.Scan(&k.Kode, &k.Bobot, &k.Jenis)
			kriteria = append(kriteria, k)
		}
		rowsK.Close()

		// 2. Ambil data backlog yang berstatus 'Done'
		rowsB, _ := db.Query("SELECT pic, complexity, difficulty, priority FROM backlogs WHERE status = 'Done'")
		var backlogs []models.Backlog
		for rowsB.Next() {
			var b models.Backlog
			rowsB.Scan(&b.Pic, &b.Complexity, &b.Difficulty, &b.Priority)
			backlogs = append(backlogs, b)
		}
		rowsB.Close()

		// 3. Panggil fungsi perhitungan SAW
		results := calculatePerformanceSAW(backlogs, kriteria)

		c.JSON(http.StatusOK, gin.H{"status": "success", "data": results})
	}
}

// calculatePerformanceSAW: Inti logika perhitungan SAW
func calculatePerformanceSAW(backlogs []models.Backlog, kriteria []models.Kriteria) []models.SAWResult {
	userStats := make(map[string]*models.UserStats)

	// 1. Aggregasi data per User (PIC) dengan konversi ke float64
	for _, b := range backlogs {
		if _, ok := userStats[b.Pic]; !ok {
			userStats[b.Pic] = &models.UserStats{}
		}

		c, _ := strconv.ParseFloat(b.Complexity, 64)
		d, _ := strconv.ParseFloat(b.Difficulty, 64)
		p, _ := strconv.ParseFloat(b.Priority, 64)

		userStats[b.Pic].TaskDone++
		userStats[b.Pic].Complexity += c
		userStats[b.Pic].Difficulty += d
		userStats[b.Pic].Priority += p
	}

	// 2. Cari nilai Maksimum untuk Normalisasi
	maxC, maxD, maxP := 0.0, 0.0, 0.0
	for _, s := range userStats {
		maxC = math.Max(maxC, s.Complexity)
		maxD = math.Max(maxD, s.Difficulty)
		maxP = math.Max(maxP, s.Priority)
	}

	// 3. Normalisasi & Perhitungan Skor Akhir (V)
	var results []models.SAWResult
	for user, s := range userStats {
		// Menghindari pembagian dengan nol
		if maxC == 0 {
			maxC = 1
		}
		if maxD == 0 {
			maxD = 1
		}
		if maxP == 0 {
			maxP = 1
		}

		// Rumus SAW: V = (W1*R1) + (W2*R2) + (W3*R3)
		score := (kriteria[0].Bobot * (s.Complexity / maxC)) +
			(kriteria[1].Bobot * (s.Difficulty / maxD)) +
			(kriteria[2].Bobot * (s.Priority / maxP))

		results = append(results, models.SAWResult{
			UserID:     user,
			TotalScore: score,
			TaskCount:  int(s.TaskDone),
		})
	}

	return results
}
