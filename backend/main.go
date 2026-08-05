package main

import (
	"do-backlog-app/config"
	"do-backlog-app/controllers"
	"fmt"

	"github.com/gin-gonic/gin"
	_ "github.com/lib/pq"
	"golang.org/x/crypto/bcrypt"
)

func main() {
	// 1. Set Gin ke mode release agar log rute HTTP default tidak muncul di terminal
	gin.SetMode(gin.ReleaseMode)

	// 2. Tampilkan teks startup kustom di terminal
	fmt.Println("go backlog, do it")
	fmt.Println("Running on port: 2310")

	// 3. PANGGIL KONEKSI REAL DARI CONFIG DATABASE
	db := config.ConnectDB()
	defer db.Close()

	// Generasi hash password untuk keperluan seed/testing
	hashedPassword, _ := bcrypt.GenerateFromPassword([]byte("doit123"), 10)
	fmt.Println("==================================================")
	fmt.Println("STRING HASH ASLI DOIT123 ADALAH:")
	fmt.Println(string(hashedPassword))
	fmt.Println("==================================================")

	// 4. INISIALISASI ROUTER GIN
	r := gin.Default()

	r.Use(func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "http://localhost:5173")
		c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, accept, origin, Cache-Control, X-Requested-With")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, DELETE")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}
		c.Next()
	})

	// 6. DAFTARKAN SEMUA ROUTE API
	r.GET("/api/backlogs", controllers.GetBacklogs(db))
	r.POST("/api/backlogs", controllers.CreateBacklog(db))
	r.PUT("/api/backlogs/:id", controllers.UpdateBacklog(db))
	r.POST("/api/backlogs/:id/status", controllers.UpdateBacklogStatus(db))
	r.DELETE("/api/backlogs/:id", controllers.DeleteBacklog(db))

	r.GET("/api/national-events", controllers.GetNationalEvents(db))

	// === CUSTOMER ENDPOINTS ===
	r.GET("/api/customers", controllers.GetCustomers(db))
	r.POST("/api/customers", controllers.AddCustomer(db))
	r.PUT("/api/customers/:id", controllers.UpdateMasterData(db))
	r.DELETE("/api/customers/:id", controllers.DeleteCustomer(db))

	// === PROJECT ENDPOINTS ===
	r.GET("/api/projects", controllers.GetProjects(db))
	r.POST("/api/projects", controllers.AddProject(db))
	r.PUT("/api/projects/:id", controllers.EditProject(db))
	r.DELETE("/api/projects/:id", controllers.DeleteProject(db))

	// === MODULE ENDPOINTS ===
	r.GET("/api/modules", controllers.GetModules(db))
	r.POST("/api/modules", controllers.AddModule(db))
	r.PUT("/api/modules/:id", controllers.EditModule(db))
	r.DELETE("/api/modules/:id", controllers.DeleteModule(db))

	r.GET("/api/users", controllers.GetUsers(db))
	r.POST("/api/users", controllers.CreateUser(db))
	r.PUT("/api/users/:id", controllers.UpdateUser(db))
	r.POST("/api/users/:id/status", controllers.ToggleUserStatus(db))
	r.POST("/api/users/:id/password", controllers.ResetUserPassword(db))

	// Ubah dari "/api/report/performance" menjadi "/api/report"
	r.GET("/api/report", controllers.GetReport(db))
	r.POST("/api/login", controllers.LoginHandler(db))

	r.GET("/api/logs", controllers.GetLogs(db))
	r.POST("/api/logs", controllers.CreateLogHandler(db))
	r.DELETE("/api/logs", controllers.ClearLogsHandler(db))

	err := r.Run(":2310")
	if err != nil {
		fmt.Println("Gagal menjalankan server:", err)
	}

}
