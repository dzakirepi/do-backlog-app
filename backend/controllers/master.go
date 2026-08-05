package controllers

import (
	"database/sql"
	"do-backlog-app/models"
	"fmt"
	"net/http"

	"github.com/gin-gonic/gin"
)

func GetKriteria(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"message": "Endpoint kriteria siap",
		})
	}
}

func GetCustomers(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		rows, err := db.Query("SELECT id, company_alias, company_name FROM master_customers ORDER BY id ASC")
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		defer rows.Close()

		var customers []models.Customer
		for rows.Next() {
			var cust models.Customer
			if err := rows.Scan(&cust.ID, &cust.CompanyAlias, &cust.CompanyName); err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
				return
			}
			customers = append(customers, cust)
		}
		if customers == nil {
			customers = []models.Customer{}
		}
		c.JSON(http.StatusOK, customers)
	}
}

func GetProjects(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		rows, err := db.Query("SELECT id, company_id, project_alias, project_name FROM master_projects ORDER BY id ASC")
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		defer rows.Close()

		var projects []models.Project
		for rows.Next() {
			var proj models.Project
			if err := rows.Scan(&proj.ID, &proj.CompanyID, &proj.ProjectAlias, &proj.ProjectName); err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
				return
			}
			projects = append(projects, proj)
		}
		if projects == nil {
			projects = []models.Project{}
		}
		c.JSON(http.StatusOK, projects)
	}
}

func GetModules(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		rows, err := db.Query("SELECT id, project_id, module_name, module_type, module_folder, parent_id FROM master_modules ORDER BY id ASC")
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		defer rows.Close()

		var modules []models.Module
		for rows.Next() {
			var mod models.Module

			if err := rows.Scan(&mod.ID, &mod.ProjectID, &mod.ModuleName, &mod.ModuleType, &mod.ModuleFolder, &mod.ParentID); err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
				return
			}
			modules = append(modules, mod)
		}
		if modules == nil {
			modules = []models.Module{}
		}
		c.JSON(http.StatusOK, modules)
	}
}

func DeleteCustomer(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("id")
		username := c.Query("username")
		role := c.Query("role")

		_, err := db.Exec("DELETE FROM master_customers WHERE id = $1", id)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal menghapus data: " + err.Error()})
			return
		}

		RecordLog(db, username, role, "DELETE", "Master Customer", fmt.Sprintf("Menghapus master customer ID: %s", id))

		c.JSON(http.StatusOK, gin.H{"message": "Customer Berhasil Dihapus!"})
	}
}

func DeleteProject(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("id")
		username := c.Query("username")
		role := c.Query("role")

		_, err := db.Exec("DELETE FROM master_projects WHERE id = $1", id)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal menghapus project: " + err.Error()})
			return
		}

		RecordLog(db, username, role, "DELETE", "Master Project", fmt.Sprintf("Menghapus master project ID: %s", id))

		c.JSON(http.StatusOK, gin.H{"message": "Project Berhasil Dihapus!"})
	}
}

type UpdateMasterRequest struct {
	CompanyName  string `json:"company_name" binding:"required"`
	CompanyAlias string `json:"company_alias" binding:"required"`
	ProjectID    int    `json:"project_id"`
	ProjectName  string `json:"project_name"`
	ProjectAlias string `json:"project_alias"`
}

func UpdateMasterData(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		customerID := c.Param("id")
		username := c.Query("username")
		role := c.Query("role")

		var req UpdateMasterRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Data input edit tidak valid"})
			return
		}

		tx, err := db.Begin()
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal transaksi DB"})
			return
		}

		queryCust := "UPDATE master_customers SET company_name = $1, company_alias = $2, updated_at = NOW() WHERE id = $3"
		_, err = tx.Exec(queryCust, req.CompanyName, req.CompanyAlias, customerID)
		if err != nil {
			tx.Rollback()
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mengubah Customer"})
			return
		}

		tx.Commit()

		RecordLog(db, username, role, "UPDATE", "Master Customer", fmt.Sprintf("Memperbarui master customer ID: %s (%s)", customerID, req.CompanyName))

		c.JSON(http.StatusOK, gin.H{"status": "success", "message": "Perubahan berhasil disimpan!"})
	}
}

func AddModule(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		username := c.Query("username")
		role := c.Query("role")

		var req models.Module
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Data tidak valid: " + err.Error()})
			return
		}

		query := `
				INSERT INTO master_modules
				(project_id,module_name,module_type,
				module_folder,parent_id)
				VALUES ($1,$2,$3,$4,$5)
				`

		_, err := db.Exec(query, req.ProjectID, req.ModuleName, req.ModuleType, req.ModuleFolder, req.ParentID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal insert modul: " + err.Error()})
			return
		}

		RecordLog(db, username, role, "CREATE", "Master Module", fmt.Sprintf("Menambahkan master module baru: %s", req.ModuleName))

		c.JSON(http.StatusOK, gin.H{"status": "success", "message": "Modul berhasil ditambahkan!"})
	}
}

func EditModule(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("id")
		username := c.Query("username")
		role := c.Query("role")

		var req models.Module
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Data update tidak valid"})
			return
		}

		query := `UPDATE master_modules SET project_id=$1, module_name=$2, module_type=$3, module_folder=$4, parent_id=$5 
				  WHERE id=$6`

		_, err := db.Exec(query, req.ProjectID, req.ModuleName, req.ModuleType, req.ModuleFolder, req.ParentID, id)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal update modul: " + err.Error()})
			return
		}

		RecordLog(db, username, role, "UPDATE", "Master Module", fmt.Sprintf("Memperbarui master module ID: %s (%s)", id, req.ModuleName))

		c.JSON(http.StatusOK, gin.H{"status": "success", "message": "Modul berhasil diupdate!"})
	}
}

func DeleteModule(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("id")
		username := c.Query("username")
		role := c.Query("role")

		_, err := db.Exec("DELETE FROM master_modules WHERE id = $1", id)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal hapus modul: " + err.Error()})
			return
		}

		RecordLog(db, username, role, "DELETE", "Master Module", fmt.Sprintf("Menghapus master module ID: %s", id))

		c.JSON(http.StatusOK, gin.H{"status": "success", "message": "Modul berhasil dihapus!"})
	}
}

func AddCustomer(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		username := c.Query("username")
		role := c.Query("role")

		var req struct {
			CompanyName  string `json:"company_name" binding:"required"`
			CompanyAlias string `json:"company_alias" binding:"required"`
		}
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Data input customer tidak valid"})
			return
		}

		query := `
				INSERT INTO master_customers
				(company_name, company_alias, created_at, updated_at)
				VALUES ($1,$2,NOW(),NOW())
				`

		_, err := db.Exec(query,
			req.CompanyName,
			req.CompanyAlias)

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal insert customer ke database: " + err.Error()})
			return
		}

		RecordLog(db, username, role, "CREATE", "Master Customer", fmt.Sprintf("Menambahkan master customer baru: %s", req.CompanyName))

		c.JSON(http.StatusOK, gin.H{"status": "success", "message": "Customer berhasil ditambahkan!"})
	}
}

func AddProject(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		username := c.Query("username")
		role := c.Query("role")

		var req struct {
			CompanyID    int    `json:"company_id" binding:"required"`
			ProjectName  string `json:"project_name" binding:"required"`
			ProjectAlias string `json:"project_alias" binding:"required"`
		}
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Data input project tidak valid"})
			return
		}

		query := `
				INSERT INTO master_projects
				(company_id, project_name, project_alias,
				created_at, updated_at)
				VALUES ($1,$2,$3,NOW(),NOW())
				`
		_, err := db.Exec(query, req.CompanyID, req.ProjectName, req.ProjectAlias)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal insert project ke database: " + err.Error()})
			return
		}

		RecordLog(db, username, role, "CREATE", "Master Project", fmt.Sprintf("Menambahkan master project baru: %s", req.ProjectName))

		c.JSON(http.StatusOK, gin.H{"status": "success", "message": "Project berhasil ditambahkan!"})
	}
}

func EditProject(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("id")
		username := c.Query("username")
		role := c.Query("role")

		var req struct {
			ProjectName  string `json:"project_name" binding:"required"`
			ProjectAlias string `json:"project_alias" binding:"required"`
		}
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Data update project tidak valid"})
			return
		}

		query := "UPDATE master_projects SET project_name = $1, project_alias = $2, updated_at = NOW() WHERE id = $3"
		_, err := db.Exec(query, req.ProjectName, req.ProjectAlias, id)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal update data project: " + err.Error()})
			return
		}

		RecordLog(db, username, role, "UPDATE", "Master Project", fmt.Sprintf("Memperbarui master project ID: %s (%s)", id, req.ProjectName))

		c.JSON(http.StatusOK, gin.H{"status": "success", "message": "Project berhasil diupdate!"})
	}
}