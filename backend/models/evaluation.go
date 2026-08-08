package models

// Filter dari Request Query Parameter
type ReportFilter struct {
	StartDate string `form:"start_date"`
	EndDate   string `form:"end_date"`
	Customer  string `form:"customer"`
	Pic       string `form:"pic"`
	Action    string `form:"action"` // "view" atau "generate"
}

// Hasil Pemeringkatan SAW per Programmer
type SAWResult struct {
	Name  string  `json:"name"`
	Score float64 `json:"score"`
	Rank  int     `json:"rank"`
}

// Akumulasi Statistik Kinerja
type UserStats struct {
	Name            string  `json:"name"`
	TaskCount       int     `json:"task_count"`
	TotalComplexity float64 `json:"total_complexity"`
	TotalDifficulty float64 `json:"total_difficulty"`
	TotalPriority   float64 `json:"total_priority"`
	TotalTimeliness float64 `json:"total_timeliness"`
	Workload        float64 `json:"workload"` // Disesuaikan dengan rumus baru (Jumlah Pekerjaan)
}

// Summary Metrics untuk Dashboard
type Summary struct {
	TotalProgrammer int     `json:"totalProgrammer"`
	BestProgrammer  string  `json:"bestProgrammer"`
	TopScore        float64 `json:"topScore"`
	AvgProductivity float64 `json:"avgProductivity"`
}

// Breakdown Distribusi Task
type Breakdown struct {
	Complexity map[string]int `json:"complexity"`
	Difficulty map[string]int `json:"difficulty"`
	Priority   map[string]int `json:"priority"`
}

// Payload JSON Akhir untuk Response API
type DashboardResponse struct {
	Summary   Summary       `json:"summary"`
	SawResult []SAWResult   `json:"sawResult"`
	Breakdown Breakdown     `json:"breakdown"`
	SmartKpi  []interface{} `json:"smartKpi"`
}