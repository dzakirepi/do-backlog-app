package models

// Menampung parameter query string dari frontend React
type ReportFilter struct {
	StartDate string `form:"start_date"`
	EndDate   string `form:"end_date"`
	Customer  string `form:"customer"`
	Pic       string `form:"pic"`
	Action    string `form:"action"` // "view" atau "generate"
}

type UserStats struct {
	Name            string
	TaskCount       int
	TotalComplexity float64
	TotalDifficulty float64
	TotalPriority   float64
	TotalTimeliness float64
	BugsCount       float64
}

type SAWResult struct {
	Rank  int     `json:"rank"`
	Name  string  `json:"name"`
	Score float64 `json:"score"`
}

type DashboardResponse struct {
	Summary struct {
		TotalProgrammer int     `json:"total_programmer"`
		TopScore        float64 `json:"top_score"`
		AvgProductivity float64 `json:"avg_productivity"`
		BestProgrammer  string  `json:"best_programmer"`
	} `json:"summary"`
	Breakdown struct {
		Complexity map[string]int `json:"complexity"`
		Difficulty map[string]int `json:"difficulty"`
		Priority   map[string]int `json:"priority"`
	} `json:"breakdown"`
	SmartKpi  []interface{} `json:"smart_kpi"`
	SawResult []SAWResult   `json:"saw_result"`
}
