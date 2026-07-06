package controllers

import (
	"database/sql"
	"do-backlog-app/models" // Sesuaikan dengan nama modul di go.mod kamu
	"fmt"
	"math"
	"net/http"
	"sort"
	"time"

	"github.com/gin-gonic/gin"
)

func mapTextToScore(text string) float64 {
	switch text {
	case "Low", "low":
		return 1.0
	case "Mid", "mid":
		return 2.0
	case "High", "high":
		return 3.0
	default:
		return 1.0
	}
}

func calculateTimelinessScore(status string, startStr, endStr string, actual *time.Time) float64 {
	// Jika format date di PostgreSQL menggunakan standar YYYY-MM-DD
	layout := "2006-01-02"

	// Parsing teks tanggal dari database ke tipe data objek waktu (time.Time)
	end, err := time.Parse(layout, endStr)
	if err != nil {
		return 1.0 // Mengembalikan skor terendah jika tanggal tidak valid
	}

	// Logika jika status belum selesai (bukan Done/Close) tetapi waktu saat ini (hari ini) sudah melewati target end_date
	if status != "Done" && status != "Close" {
		if time.Now().After(end) {
			return 1.0 // Terlambat (Overdue)
		}
		return 2.0 // Masih berjalan (In Progress) dan belum melewati target
	}

	// Logika jika tugas sudah selesai dan memiliki record actual_finish_date
	if actual != nil {
		// Selesai tepat waktu atau bahkan lebih cepat dari target end_date
		if actual.Before(end) || actual.Equal(end) {
			return 3.0 // Sangat Baik
		}
		// Mengukur toleransi keterlambatan dalam hitungan hari
		daysLate := actual.Sub(end).Hours() / 24
		if daysLate <= 3 {
			return 2.0 // Cukup / Toleran
		}
	}

	return 1.0 // Terlambat Parah
}

func GetReport(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		var filter models.ReportFilter
		if err := c.ShouldBindQuery(&filter); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"status": "error", "message": err.Error()})
			return
		}

		// 1. Ambil Kriteria Bobot dari database (Menggunakan field dari models/master.go)
		rowsK, err := db.Query("SELECT kode, bobot, jenis FROM kriteria")
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"status": "error", "message": err.Error()})
			return
		}
		var listKriteria []models.Kriteria
		for rowsK.Next() {
			var k models.Kriteria
			// Menggunakan properti berhuruf besar sesuai file master.go kamu
			rowsK.Scan(&k.Kode, &k.Bobot, &k.Jenis)
			listKriteria = append(listKriteria, k)
		}
		rowsK.Close()

		// 2. Query Dinamis Tabel Backlogs dengan Placeholder PostgreSQL ($1, $2, dst)
		baseQuery := "SELECT pic, complexity, difficulty, priority, purpose, status, start_date, end_date, actual_finish_date FROM backlogs WHERE 1=1"
		var args []interface{}
		placeholderIdx := 1

		if filter.StartDate != "" && filter.EndDate != "" {
			baseQuery += fmt.Sprintf(" AND start_date >= $%d AND end_date <= $%d", placeholderIdx, placeholderIdx+1)
			args = append(args, filter.StartDate, filter.EndDate)
			placeholderIdx += 2
		}
		if filter.Customer != "" {
			baseQuery += fmt.Sprintf(" AND customer = $%d", placeholderIdx)
			args = append(args, filter.Customer)
			placeholderIdx++
		}
		if filter.Pic != "" {
			baseQuery += fmt.Sprintf(" AND pic = $%d", placeholderIdx)
			args = append(args, filter.Pic)
			placeholderIdx++
		}

		rowsB, err := db.Query(baseQuery, args...)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"status": "error", "message": err.Error()})
			return
		}

		var listBacklogs []models.Backlog
		compMap := map[string]int{"Low": 0, "Mid": 0, "High": 0}
		diffMap := map[string]int{"Low": 0, "Mid": 0, "High": 0}
		prioMap := map[string]int{"Low": 0, "Mid": 0, "High": 0}

		for rowsB.Next() {
			var b models.Backlog
			// Scan data dicocokkan ke nama properti di models/backlog.go kamu
			err := rowsB.Scan(&b.Pic, &b.Complexity, &b.Difficulty, &b.Priority, &b.Purpose, &b.Status, &b.StartDate, &b.EndDate, &b.ActualFinishDate)
			if err == nil {
				listBacklogs = append(listBacklogs, b)

				if _, ok := compMap[b.Complexity]; ok {
					compMap[b.Complexity]++
				}
				if _, ok := diffMap[b.Difficulty]; ok {
					diffMap[b.Difficulty]++
				}
				if _, ok := prioMap[b.Priority]; ok {
					prioMap[b.Priority]++
				}
			}
		}
		rowsB.Close()

		// 3. Hitung Matriks SAW
		sawResults, _ := calculatePerformanceSAW(listBacklogs, listKriteria)

		// 4. JIKA ACTION == "GENERATE", SIMPAN KE POSTGRESQL HISTORY
		if filter.Action == "generate" && len(sawResults) > 0 {
			queryInsert := 
				"INSERT INTO saw_history (pic, score, rank, start_date, end_date, customer) VALUES ($1, $2, $3, $4, $5, $6)"
			stmt, err := db.Prepare(queryInsert)
			if err == nil {
				defer stmt.Close()
				for _, res := range sawResults {
					var sDate, eDate, cust interface{}
					sDate = nil
					eDate = nil
					cust = nil
					if filter.StartDate != "" {
						sDate = filter.StartDate
					}
					if filter.EndDate != "" {
						eDate = filter.EndDate
					}
					if filter.Customer != "" {
						cust = filter.Customer
					}

					_, _ = stmt.Exec(res.Name, res.Score, res.Rank, sDate, eDate, cust)
				}
			}
		}

		// 5. Susun Response Akhir ke React
		var response models.DashboardResponse
		response.Breakdown.Complexity = compMap
		response.Breakdown.Difficulty = diffMap
		response.Breakdown.Priority = prioMap
		response.SmartKpi = make([]interface{}, 0)
		response.SawResult = sawResults

		response.Summary.TotalProgrammer = len(sawResults)
		if len(sawResults) > 0 {
			response.Summary.TopScore = sawResults[0].Score
			response.Summary.BestProgrammer = sawResults[0].Name
			var totalScoreAll float64
			for _, res := range sawResults {
				totalScoreAll += res.Score
			}
			response.Summary.AvgProductivity = math.Round((totalScoreAll / float64(len(sawResults))) * 100)
		}

		c.JSON(http.StatusOK, gin.H{"status": "success", "action_executed": filter.Action, "data": response})
	}
}

func calculatePerformanceSAW(backlogs []models.Backlog, kriteria []models.Kriteria) ([]models.SAWResult, map[string]*models.UserStats) {
	userStats := make(map[string]*models.UserStats)

	for _, b := range backlogs {
		if b.Pic == "" {
			continue
		}
		if _, ok := userStats[b.Pic]; !ok {
			userStats[b.Pic] = &models.UserStats{Name: b.Pic}
		}

		if b.Status == "Done" || b.Status == "Close" {
			userStats[b.Pic].TaskCount++
			userStats[b.Pic].TotalComplexity += mapTextToScore(b.Complexity)
			userStats[b.Pic].TotalDifficulty += mapTextToScore(b.Difficulty)
			userStats[b.Pic].TotalPriority += mapTextToScore(b.Priority)
		}
		userStats[b.Pic].TotalTimeliness += calculateTimelinessScore(b.Status, b.StartDate, b.EndDate, b.ActualFinishDate)
		if b.Purpose == "bugs" {
			userStats[b.Pic].BugsCount += 1.0
		}
	}

	type MatrixRow struct{ C1, C2, C3, C4 float64 }
	decisionMatrix := make(map[string]MatrixRow)

	maxC1, maxC2, maxC3 := 0.0, 0.0, 0.0
	minC4 := math.MaxFloat64

	for pic, s := range userStats {
		count := float64(s.TaskCount)
		if count == 0 {
			count = 1.0
		}

		avgC1 := s.TotalComplexity / count
		avgC2 := s.TotalDifficulty / count
		avgC3 := s.TotalPriority / count
		avgC4 := s.BugsCount

		decisionMatrix[pic] = MatrixRow{C1: avgC1, C2: avgC2, C3: avgC3, C4: avgC4}

		maxC1 = math.Max(maxC1, avgC1)
		maxC2 = math.Max(maxC2, avgC2)
		maxC3 = math.Max(maxC3, avgC3)
		minC4 = math.Min(minC4, avgC4)
	}

	if maxC1 == 0 {
		maxC1 = 1.0
	}
	if maxC2 == 0 {
		maxC2 = 1.0
	}
	if maxC3 == 0 {
		maxC3 = 1.0
	}
	if minC4 == math.MaxFloat64 {
		minC4 = 0.0
	}

	var results []models.SAWResult
	for pic, matrix := range decisionMatrix {
		r1 := matrix.C1 / maxC1
		r2 := matrix.C2 / maxC2
		r3 := matrix.C3 / maxC3
		r4 := 1.0
		if matrix.C4 > 0 {
			r4 = minC4 / matrix.C4
		} else if minC4 == 0 && matrix.C4 == 0 {
			r4 = 1.0
		}

		finalVScore := (kriteria[0].Bobot * r1) +
			(kriteria[1].Bobot * r2) +
			(kriteria[2].Bobot * r3) +
			(kriteria[3].Bobot * r4)

		results = append(results, models.SAWResult{
			Name:  pic,
			Score: math.Round(finalVScore*1000) / 1000,
		})
	}

	sort.Slice(results, func(i, j int) bool {
		return results[i].Score > results[j].Score
	})

	for idx := range results {
		results[idx].Rank = idx + 1
	}

	return results, userStats
}
