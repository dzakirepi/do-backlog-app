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
	// 1. PANGGIL KONEKSI REAL DARI CONFIG DATABASE
	db := config.ConnectDB()
	defer db.Close()

	// Generasi hash password untuk keperluan seed/testing
	hashedPassword, _ := bcrypt.GenerateFromPassword([]byte("doit123"), 10)
	fmt.Println("==================================================")
	fmt.Println("STRING HASH ASLI DOIT123 ADALAH:")
	fmt.Println(string(hashedPassword))
	fmt.Println("==================================================")

	// 2. INISIALISASI ROUTER GIN
	r := gin.Default()

	// 🔴 3. WAJIB DI TARUH DI SINI (Sebelum semua definisi endpoint/rute)
	// Middleware CORS agar React (localhost:5173) bisa berkomunikasi dengan Go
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

	// 4. DAFTARKAN SEMUA ROUTE API (Ganti bagian master data dengan susunan ini)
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

	// === MODULE ENDPOINTS (Tambahkan prefix /api agar sinkron dengan React) ===
	r.GET("/api/modules", controllers.GetModules(db))
	r.POST("/api/modules", controllers.AddModule(db))
	r.PUT("/api/modules/:id", controllers.EditModule(db))
	r.DELETE("/api/modules/:id", controllers.DeleteModule(db))

	r.GET("/api/users", controllers.GetUsers(db))
	r.POST("/api/users", controllers.CreateUser(db))
	r.PUT("/api/users/:id", controllers.UpdateUser(db))
	r.POST("/api/users/:id/status", controllers.ToggleUserStatus(db))
	r.POST("/api/users/:id/password", controllers.ResetUserPassword(db))

	// Di main.go
	r.GET("/api/report/performance", controllers.GetReport(db))

	r.POST("/api/login", controllers.LoginHandler(db))

	// Jalankan backend di port 2310
	r.Run(":2310")
}
