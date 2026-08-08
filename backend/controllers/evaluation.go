package controllers

import (
	"database/sql"
	"fmt"
	"math"
	"net/http"
	"sort"
	"strings"
	"time"

	"do-backlog-app/models"

	"github.com/gin-gonic/gin"
)

// Helper: Konversi Teks Skala ke Angka Matriks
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

// Helper: Hitung Ketepatan Waktu (Timeliness - C5)
func calculateTimelinessScore(status string, startStr, endStr string, actual *time.Time) float64 {
	if endStr == "" {
		return 2.0
	}
	layout := "2006-01-02"

	end, err := time.Parse(layout, endStr)
	if err != nil {
		return 2.0
	}

	if status != "Done" && status != "Close" {
		if time.Now().After(end) {
			return 1.0 // Terlambat
		}
		return 2.0 // On-Progress
	}

	if actual != nil {
		if actual.Before(end) || actual.Equal(end) {
			return 3.0 // Tepat Waktu
		}
		daysLate := actual.Sub(end).Hours() / 24
		if daysLate <= 3 {
			return 2.0 // Toleransi
		}
	}

	return 1.0
}

// Main Controller
func GetReport(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		var filter models.ReportFilter
		_ = c.ShouldBindQuery(&filter)

		username := c.Query("username")
		role := c.Query("role")

		// 1. Kriteria Default (Fallback jika tabel kriteria di DB belum diisi)
		kriteriaMap := map[string]models.Kriteria{
			"C1": {Kode: "C1", Bobot: 0.20},
			"C2": {Kode: "C2", Bobot: 0.20},
			"C3": {Kode: "C3", Bobot: 0.20},
			"C4": {Kode: "C4", Bobot: 0.20},
			"C5": {Kode: "C5", Bobot: 0.20},
		}

		rowsK, err := db.Query("SELECT id, kode, nama, bobot, jenis FROM kriteria")
		if err == nil {
			defer rowsK.Close()
			for rowsK.Next() {
				var k models.Kriteria
				if scanErr := rowsK.Scan(&k.ID, &k.Kode, &k.Nama, &k.Bobot, &k.Jenis); scanErr == nil {
					kriteriaMap[k.Kode] = k
				}
			}
		}

		// Query Backlogs yang sudah disesuaikan dengan nama kolom DB (id)
		baseQuery := `SELECT 
			COALESCE(id::text, ''), 
			COALESCE(task_name::text, ''), 
			COALESCE(pic::text, ''), 
			COALESCE(customer::text, ''), 
			COALESCE(project::text, ''), 
			COALESCE(module::text, ''), 
			COALESCE(start_date::text, ''), 
			COALESCE(end_date::text, ''), 
			actual_finish_date, 
			COALESCE(status::text, ''), 
			COALESCE(complexity::text, 'Low'), 
			COALESCE(difficulty::text, 'Low'), 
			COALESCE(priority::text, 'Low'), 
			COALESCE(request_by::text, ''), 
			COALESCE(is_event, false), 
			COALESCE(visibility::text, ''), 
			created_at, 
			COALESCE(purpose::text, '') 
		FROM backlogs WHERE 1=1`

		var args []interface{}
		placeholderIdx := 1

		// Filter Tanggal yang Aman untuk Tipe DATE PostgreSQL
		if filter.StartDate != "" {
			baseQuery += fmt.Sprintf(" AND (start_date::date >= $%d::date OR created_at::date >= $%d::date)", placeholderIdx, placeholderIdx)
			args = append(args, filter.StartDate)
			placeholderIdx++
		}
		if filter.EndDate != "" {
			baseQuery += fmt.Sprintf(" AND (end_date::date <= $%d::date OR created_at::date <= $%d::date)", placeholderIdx, placeholderIdx)
			args = append(args, filter.EndDate)
			placeholderIdx++
		}
		if filter.Customer != "" {
			baseQuery += fmt.Sprintf(" AND customer ILIKE $%d", placeholderIdx)
			args = append(args, "%"+filter.Customer+"%")
			placeholderIdx++
		}
		if filter.Pic != "" {
			baseQuery += fmt.Sprintf(" AND pic ILIKE $%d", placeholderIdx)
			args = append(args, "%"+filter.Pic+"%")
			placeholderIdx++
		}

		rowsB, err := db.Query(baseQuery, args...)
		if err != nil {
			fmt.Println("❌ ERROR QUERY BACKLOGS:", err) // Cetak error ke terminal jika SQL gagal

			c.JSON(http.StatusOK, gin.H{
				"status": "success",
				"data": models.DashboardResponse{
					Summary:   models.Summary{BestProgrammer: "-", TotalProgrammer: 0, TopScore: 0, AvgProductivity: 0},
					SawResult: []models.SAWResult{},
					Breakdown: models.Breakdown{
						Complexity: map[string]int{"Low": 0, "Mid": 0, "High": 0},
						Difficulty: map[string]int{"Low": 0, "Mid": 0, "High": 0},
						Priority:   map[string]int{"Low": 0, "Mid": 0, "High": 0},
					},
					SmartKpi: []interface{}{},
				},
			})
			return
		}
		defer rowsB.Close()

		var listBacklogs []models.Backlog
		compMap := map[string]int{"Low": 0, "Mid": 0, "High": 0}
		diffMap := map[string]int{"Low": 0, "Mid": 0, "High": 0}
		prioMap := map[string]int{"Low": 0, "Mid": 0, "High": 0}

		for rowsB.Next() {
			var b models.Backlog
			var actualDate sql.NullTime
			var createdAt sql.NullTime

			scanErr := rowsB.Scan(
				&b.BacklogCode, &b.TaskName, &b.Pic, &b.Customer, &b.Project, &b.Module,
				&b.StartDate, &b.EndDate, &actualDate, &b.Status,
				&b.Complexity, &b.Difficulty, &b.Priority, &b.RequestBy, &b.IsEvent,
				&b.Visibility, &createdAt, &b.Purpose,
			)

			if scanErr != nil {
				fmt.Println("❌ ERROR SCAN ROW:", scanErr)
				continue
			}

			if actualDate.Valid {
				b.ActualFinishDate = &actualDate.Time
			}
			if createdAt.Valid {
				b.CreatedAt = createdAt.Time
			}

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

		// 3. Hitung Matriks SAW
		sawResults := calculatePerformanceSAW(listBacklogs, kriteriaMap)

		// 4. Simpan Riwayat
		if filter.Action == "generate" && len(sawResults) > 0 {
			queryInsert := "INSERT INTO saw_history (pic, score, rank, start_date, end_date, customer, created_at) VALUES ($1, $2, $3, $4, $5, $6, NOW())"
			stmt, err := db.Prepare(queryInsert)
			if err == nil {
				defer stmt.Close()
				for _, res := range sawResults {
					var sDate, eDate, cust interface{}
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
			RecordLog(db, username, role, "GENERATE_REPORT", "Evaluation", "Men-generate dan menyimpan riwayat laporan kinerja SAW")
		}

		// 5. Response JSON
		var response models.DashboardResponse
		response.Breakdown.Complexity = compMap
		response.Breakdown.Difficulty = diffMap
		response.Breakdown.Priority = prioMap
		response.SmartKpi = make([]interface{}, 0)
		response.SawResult = sawResults

		response.Summary.TotalProgrammer = len(sawResults)
		response.Summary.BestProgrammer = "-"
		response.Summary.TopScore = 0
		response.Summary.AvgProductivity = 0

		if len(sawResults) > 0 {
			response.Summary.TopScore = sawResults[0].Score
			response.Summary.BestProgrammer = sawResults[0].Name

			var totalScoreAll float64
			for _, res := range sawResults {
				totalScoreAll += res.Score
			}
			response.Summary.AvgProductivity = math.Round((totalScoreAll / float64(len(sawResults))) * 100)
		}

		c.JSON(http.StatusOK, gin.H{
			"status":          "success",
			"action_executed": filter.Action,
			"data":            response,
		})
	}
}

// Fungsi Perhitungan SAW
func calculatePerformanceSAW(backlogs []models.Backlog, kriteriaMap map[string]models.Kriteria) []models.SAWResult {
	userStats := make(map[string]*models.UserStats)
	// Map lokal untuk menghitung workload
	workloadMap := make(map[string]float64)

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

			// --- LOGIKA BARU: Hitung Workload untuk Purpose Dev & Bugs ---
			p := strings.ToLower(strings.TrimSpace(b.Purpose))
			if p == "development" || p == "bugs" || p == "bug" {
				workloadMap[b.Pic] += 1.0
			}
		}

		userStats[b.Pic].TotalTimeliness += calculateTimelinessScore(b.Status, b.StartDate, b.EndDate, b.ActualFinishDate)
	}

	if len(userStats) == 0 {
		return []models.SAWResult{}
	}

	type MatrixRow struct{ C1, C2, C3, C4, C5 float64 }
	decisionMatrix := make(map[string]MatrixRow)

	maxC1, maxC2, maxC3, maxC4, maxC5 := 0.0, 0.0, 0.0, 0.0, 0.0

	for pic, s := range userStats {
		count := float64(s.TaskCount)
		if count == 0 {
			count = 1.0
		}

		avgC1 := s.TotalComplexity / count
		avgC2 := s.TotalDifficulty / count
		avgC3 := s.TotalPriority / count
		avgC5 := s.TotalTimeliness / count

		// Workload (C4)
		workload := workloadMap[pic]

		decisionMatrix[pic] = MatrixRow{C1: avgC1, C2: avgC2, C3: avgC3, C4: workload, C5: avgC5}

		maxC1 = math.Max(maxC1, avgC1)
		maxC2 = math.Max(maxC2, avgC2)
		maxC3 = math.Max(maxC3, avgC3)
		maxC4 = math.Max(maxC4, workload) // Cari nilai Max (Benefit)
		maxC5 = math.Max(maxC5, avgC5)
	}

	// Normalisasi
	var results []models.SAWResult
	for pic, matrix := range decisionMatrix {
		r1 := 1.0
		if maxC1 > 0 {
			r1 = matrix.C1 / maxC1
		}
		r2 := 1.0
		if maxC2 > 0 {
			r2 = matrix.C2 / maxC2
		}
		r3 := 1.0
		if maxC3 > 0 {
			r3 = matrix.C3 / maxC3
		}
		r5 := 1.0
		if maxC5 > 0 {
			r5 = matrix.C5 / maxC5
		}

		// Normalisasi C4 (Benefit: Semakin banyak semakin baik)
		r4 := 0.0
		if maxC4 > 0 {
			r4 = matrix.C4 / maxC4
		}

		w1 := kriteriaMap["C1"].Bobot
		w2 := kriteriaMap["C2"].Bobot
		w3 := kriteriaMap["C3"].Bobot
		w4 := kriteriaMap["C4"].Bobot
		w5 := kriteriaMap["C5"].Bobot

		finalVScore := (w1 * r1) + (w2 * r2) + (w3 * r3) + (w4 * r4) + (w5 * r5)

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

	return results
}
