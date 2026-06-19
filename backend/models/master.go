package models

type Kriteria struct {
	ID    int     `json:"id"`
	Kode  string  `json:"kode"`
	Nama  string  `json:"nama"`
	Bobot float64 `json:"bobot"`
	Jenis string  `json:"jenis"`
}

type Customer struct {
	ID           int    `json:"id"`
	CompanyAlias string `json:"company_alias"` 
	CompanyName  string `json:"company_name"`  
}

type Project struct {
	ID           int    `json:"id"`
	CompanyID    int    `json:"company_id"`   
	ProjectAlias string `json:"project_alias"` 
	ProjectName  string `json:"project_name"` 
}

type Module struct {
	ID           uint   `json:"id"`
	ProjectID    uint   `json:"project_id"`
	ModuleName   string `json:"module_name"`
	ModuleType   string `json:"module_type"`   
	ModuleFolder string `json:"module_folder"` 
	ParentID     uint   `json:"parent_id"`     
}

type CreateModuleRequest struct {
	ProjectID    uint   `json:"project_id" binding:"required"`
	ModuleName   string `json:"module_name" binding:"required"`
	ModuleType   string `json:"module_type" binding:"required"`
	ModuleFolder string `json:"module_folder" binding:"required"`
	ParentID     uint   `json:"parent_id" binding:"required"`
}
