package config

import (
	"database/sql"
	"fmt"
	"log"

	_ "github.com/lib/pq"
)

func ConnectDB() *sql.DB {
	// host := "localhost"
	// port := 5432
	// user := "postgres"
	// password := "231003"
	// dbname := "do-backlog-app"

	// // Susun connection string dengan benar
	// psqlInfo := fmt.Sprintf("host=%s port=%d user=%s password=%s dbname=%s sslmode=disable TimeZone=Asia/Shanghai",
	// 	host, port, user, password, dbname)

	connStr := "host=localhost user=postgres password=231003 dbname=do-backlog-app port=5432 sslmode=disable TimeZone=Asia/Shanghai" 

	db, err := sql.Open("postgres", connStr)
	if err != nil {
		log.Fatalf("Gagal membuka instansi koneksi: %v", err)
	}

	// Tes koneksi nyata ke PostgreSQL
	err = db.Ping()
	if err != nil {
		log.Println("\n========================================================")
		log.Println("🔴 KONEKSI DATABASE GAGAL!")
		log.Println("========================================================")
		log.Printf("Pesan Eror: %v\n", err)
		log.Println("--------------------------------------------------------")
		log.Println("👉 SOLUSI 1: Buka DBeaver, jalankan perintah ini di SQL Editor:")
		log.Println("   ALTER USER postgres WITH PASSWORD '231003';")
		log.Println("👉 SOLUSI 2: Cek kembali apakah port PostgreSQL laptopmu benar 5432.")
		log.Println("========================================================")
		log.Fatalf("Aplikasi dihentikan karena database tidak merespon.")
	}

	fmt.Println("🚀 Berhasil terhubung ke database PostgreSQL do-backlog-app!")
	return db
}
