import React, { useState, useEffect } from "react";

const MasterData = () => {
  // ================= STATE DATA API =================
  const [customers, setCustomers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [modules, setModules] = useState([]);

  // ================= STATE SELEKSI (DRILL-DOWN) =================
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);

  // ================= STATE INTERAKSI & VIEW =================
  const [viewMode, setViewMode] = useState("grid"); 
  const [openMainModules, setOpenMainModules] = useState({}); 
  
  // ================= STATE CRUD & SEARCH =================
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("add"); // 'add' atau 'edit'
  const [activeEntity, setActiveEntity] = useState("customer"); // 'customer', 'project', atau 'module'
  const [targetItem, setTargetItem] = useState(null); // Menyimpan data item yang sedang di-edit
  
  // ================= STATE CUSTOM TOAST NOTIFICATION =================
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });
  
  const [confirmModal, setConfirmModal] = useState({ 
      show: false, 
      message: "", 
      onConfirm: null 
  });

  // Form State Multi-Fungsi
  const [formData, setFormData] = useState({
    company_name: "",
    company_alias: "",
    project_name: "",
    project_alias: "",
    module_name: "",
    module_type: "main",      
    module_folder: "folder",  
    parent_id: "0",           
  });

  const API_BASE_URL = "http://localhost:2310/api";

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: "", type: "success" });
    }, 3500);
  };

  // ================= FETCH DATA DARI BACKEND GO =================
  const fetchMasterData = async () => {
    try {
      const [resCust, resProj, resMod] = await Promise.all([
        fetch(`${API_BASE_URL}/customers`),
        fetch(`${API_BASE_URL}/projects`),
        fetch(`${API_BASE_URL}/modules`)
      ]);

      if (resCust.ok) setCustomers(await resCust.json());
      if (resProj.ok) setProjects(await resProj.json());
      if (resMod.ok) setModules(await resMod.json());
    } catch (error) {
      console.error("Gagal menarik data dari server Go:", error);
      showToast("Gagal terhubung ke server backend Go!", "error");
    }
  };

  useEffect(() => {
    fetchMasterData();
  }, []);

  // ================= LOGIKA FILTERING & GROUPING =================
  const filteredCustomers = customers.filter((cust) =>
    cust.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    cust.company_alias?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredProjects = projects.filter((p) => p.company_id === selectedCustomer?.id);
  const currentProjectModules = modules.filter((m) => m.project_id === selectedProject?.id);
  const mainModules = currentProjectModules.filter((m) => !m.parent_id || Number(m.parent_id) === 0);

  // ================= HANDLER AKSI KLIK DRILL DOWN =================
  const handleCustomerClick = (customer) => {
    setSelectedCustomer(customer);
    setSelectedProject(null); 
    setOpenMainModules({});
  };

  const handleProjectClick = (project) => {
    setSelectedProject(project);
    setOpenMainModules({}); 
  };

  const toggleMainModule = (mainId) => {
    setOpenMainModules((prev) => ({
      ...prev,
      [mainId]: !prev[mainId], 
    }));
  };

  // ================= HANDLER OPEN FORM MODAL (ADD / EDIT) =================
  const handleOpenAdd = (entity) => {
    if (entity === "project" && !selectedCustomer) {
      showToast("Silakan pilih Customer terlebih dahulu!", "error");
      return;
    }
    if (entity === "module" && !selectedProject) {
      showToast("Silakan pilih Project terlebih dahulu!", "error");
      return;
    }

    setActiveEntity(entity);
    setModalMode("add");
    setTargetItem(null);
    setFormData({
      company_name: "",
      company_alias: "",
      project_name: "",
      project_alias: "",
      module_name: "",
      module_type: "main",
      module_folder: "folder",
      parent_id: "0",
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (entity, item) => {
    setActiveEntity(entity);
    setModalMode("edit");
    setTargetItem(item);

    if (entity === "customer") {
      setFormData({ company_name: item.company_name, company_alias: item.company_alias });
    } else if (entity === "project") {
      setFormData({ project_name: item.project_name, project_alias: item.project_alias });
    } else if (entity === "module") {
      setFormData({
        module_name: item.module_name || "",
        module_type: item.module_type || "main",
        module_folder: item.module_folder || "folder",
        parent_id: item.parent_id ? String(item.parent_id) : "0",
      });
    }
    setIsModalOpen(true);
  };

  // ================= HANDLER DELETE DATA =================
  const handleDeleteClick = (entity, item) => {
    const itemName = item.company_name || item.project_name || item.module_name;
    
    setConfirmModal({
        show: true,
        message: `Apakah Anda yakin ingin menghapus ${entity} [ ${itemName} ] secara permanen?`,
        onConfirm: async () => {
            try {
                const response = await fetch(`${API_BASE_URL}/${entity}s/${item.id}`, { method: "DELETE" });
                if (response.ok) {
                    showToast(`${entity.toUpperCase()} Berhasil Dihapus!`, "success");
                    setConfirmModal({ show: false, message: "", onConfirm: null });
                    fetchMasterData();
                } else {
                    showToast(`Gagal menghapus ${entity}.`, "error");
                }
            } catch (error) {
                showToast("Gagal terhubung ke backend!", "error");
            }
        }
    });
};

  const handleParentChange = (e) => {
    const selectedParentId = e.target.value;
    setFormData({
      ...formData,
      parent_id: selectedParentId,
      module_type: selectedParentId === "0" ? "main" : "sub"
    });
  };

  // ================= HANDLER SUBMIT FORM (POST / PUT) =================
  const handleSubmitForm = async (e) => {
    e.preventDefault();
  
    let url = `${API_BASE_URL}/${activeEntity}s`;
    let method = modalMode === "add" ? "POST" : "PUT";
    let payload = {};

    if (modalMode === "edit") {
      url = `${API_BASE_URL}/${activeEntity}s/${targetItem.id}`;
      if (activeEntity === "customer") url = `${API_BASE_URL}/customers/${targetItem.id}`; // Sesuaikan endpoint lama jika pakai UpdateMasterData panel
    }

    // Konstruksi payload berdasarkan entitas aktif
    if (activeEntity === "customer") {
      payload = {
        company_name: formData.company_name,
        company_alias: formData.company_alias
      };
    } else if (activeEntity === "project") {
      payload = {
        company_id: selectedCustomer.id,
        project_name: formData.project_name,
        project_alias: formData.project_alias
      };
    } else if (activeEntity === "module") {
      payload = {
        project_id: selectedProject.id,
        module_name: formData.module_name,
        module_type: formData.module_type,
        module_folder: formData.module_folder,
        parent_id: parseInt(formData.parent_id) || 0 
      };
    }
  
    try {
      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
  
      if (response.ok) {
        showToast(`Data ${activeEntity} berhasil di-${modalMode === "add" ? "simpan" : "perbarui"}!`, "success");
        setIsModalOpen(false);
        fetchMasterData(); 
      } else {
        const errorData = await response.json();
        showToast(`Gagal: ${errorData.error || "Terjadi kesalahan server"}`, "error");
      }
    } catch (error) {
      showToast("Gagal terhubung ke backend Go!", "error");
    }
  };

  return (
    <div className="w-full space-y-6 pb-8 text-slate-700 relative">
      
      {/* ================= 🔔 FLOATING TOAST NOTIFICATION ================= */}
      {toast.show && (
        <div className="fixed top-5 right-5 z-[100] animate-bounce flex items-center p-4 max-w-sm rounded-2xl shadow-xl border backdrop-blur-md bg-white/95 border-slate-100">
          <div className={`p-2 rounded-xl text-white mr-3 text-sm flex items-center justify-center ${toast.type === "success" ? "bg-emerald-500" : "bg-rose-500"}`}>
            {toast.type === "success" ? "✨" : "⚠️"}
          </div>
          <div className="text-xs font-bold text-slate-800 pr-2">
            {toast.message}
          </div>
        </div>
      )}

      {/* ================= HEADER & TOOLBAR BAR ================= */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">MASTER DATA</h1>
          <p className="text-slate-400 text-xs mt-0.5"></p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
          <div className="relative">
            <input
              type="text"
              placeholder="Search Customer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500 focus:bg-white w-48 transition-all font-medium"
            />
            <span className="absolute left-2.5 top-2 text-xs opacity-40">🔍</span>
          </div>

          {/* Tombol Tambah Data Global */}
          <div className="bg-slate-100 p-1 rounded-xl flex gap-1 border border-slate-200/60 shadow-inner text-xs font-bold">
            <button onClick={() => handleOpenAdd("customer")} className="hover:bg-white text-blue-600 p-1.5 rounded-lg shadow-sm transition-all">
              🏢 + Customer
            </button>
            <button onClick={() => handleOpenAdd("project")} disabled={!selectedCustomer} className={`p-1.5 rounded-lg transition-all ${selectedCustomer ? "hover:bg-white text-amber-600 shadow-sm" : "opacity-40 cursor-not-allowed text-slate-400"}`}>
              🚀 + Project
            </button>
            <button onClick={() => handleOpenAdd("module")} disabled={!selectedProject} className={`p-1.5 rounded-lg transition-all ${selectedProject ? "hover:bg-white text-emerald-600 shadow-sm" : "opacity-40 cursor-not-allowed text-slate-400"}`}>
              📦 + Module
            </button>
          </div>

          <div className="bg-slate-100 p-1 rounded-xl flex gap-1 shadow-inner">
            <button type="button" onClick={() => setViewMode("grid")} className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${viewMode === "grid" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>
              📊 GRID
            </button>
            <button type="button" onClick={() => setViewMode("table")} className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${viewMode === "table" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>
              📋 TABLE
            </button>
          </div>
        </div>
      </div>

      {/* ================= 3 PANEL UTAMA ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[600px]">
        
        {/* PANEL 1: CUSTOMER */}
        <div className="bg-white border border-slate-200 rounded-2xl p-0 flex flex-col shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">🏢 Master Customer</h3>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {filteredCustomers.length === 0 ? (
              <div className="text-center text-xs text-slate-400 mt-10 italic">Data customer tidak ditemukan...</div>
            ) : viewMode === "grid" ? (
              filteredCustomers.map((cust) => (
                <div
                  key={`cust-${cust.id}`}
                  onClick={() => handleCustomerClick(cust)}
                  className={`p-3 rounded-xl border transition-all flex justify-between items-center cursor-pointer ${
                    selectedCustomer?.id === cust.id ? "bg-blue-50 border-blue-300 text-blue-700 shadow-sm" : "bg-white border-slate-200 hover:bg-slate-50/80"
                  }`}
                >
                  <div>
                    <div className="text-[10px] font-mono font-bold text-blue-600 uppercase tracking-wider">{cust.company_name || "NO ALIAS"}</div>
                    <div className="text-sm font-bold text-slate-800 mt-0.5">{cust.company_alias}</div>
                  </div>
                  <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => handleOpenEdit("customer", cust)} className="text-[10px] text-blue-600 bg-blue-100/50 px-2 py-0.5 rounded hover:bg-blue-100 font-bold">✏️</button>
                    <button onClick={() => handleDeleteClick("customer", cust)} className="text-[10px] text-red-500 bg-red-100/50 px-2 py-0.5 rounded hover:bg-red-200 font-bold">🗑️</button>
                  </div>
                </div>
              ))
            ) : (
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b text-slate-400 bg-slate-50"><th className="p-2 w-12">ID</th><th className="p-2">COMPANY</th><th className="p-2 text-right">AKSI</th></tr>
                </thead>
                <tbody>
                  {filteredCustomers.map((cust) => (
                    <tr key={`cust-tbl-${cust.id}`} onClick={() => handleCustomerClick(cust)} className={`border-b cursor-pointer hover:bg-slate-50 ${selectedCustomer?.id === cust.id ? "bg-blue-50/80 font-bold" : ""}`}>
                      <td className="p-2 font-mono text-slate-400">{cust.id}</td>
                      <td className="p-2"><strong>{cust.company_alias}</strong> - {cust.company_name}</td>
                      <td className="p-2 text-right space-x-1" onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => handleOpenEdit("customer", cust)} className="text-blue-600 hover:underline">Edit</button>
                        <button onClick={() => handleDeleteClick("customer", cust)} className="text-red-500 hover:underline">Hapus</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* PANEL 2: PROJECT */}
        <div className="bg-white border border-slate-200 rounded-2xl flex flex-col shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">🚀 Master Project</h3>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {!selectedCustomer ? (
              <div className="text-center text-xs text-slate-400 mt-10 italic">👈 Pilih customer terlebih dahulu</div>
            ) : filteredProjects.length === 0 ? (
              <div className="text-center text-xs text-slate-400 mt-10 italic">Belum ada project untuk customer ini</div>
            ) : viewMode === "grid" ? (
              filteredProjects.map((proj) => (
                <div
                  key={`proj-${proj.id}`}
                  onClick={() => handleProjectClick(proj)}
                  className={`p-3 rounded-xl border transition-all flex justify-between items-center cursor-pointer ${
                    selectedProject?.id === proj.id ? "bg-amber-50 border-amber-300 text-amber-700 shadow-sm" : "bg-white border-slate-200 hover:bg-slate-50/80"
                  }`}
                >
                  <div>
                    <div className="text-[10px] font-mono font-bold text-amber-600 uppercase tracking-wider">{proj.project_alias || "NO ALIAS"}</div>
                    <div className="text-sm font-bold text-slate-800 mt-0.5">{proj.project_name}</div>
                  </div>
                  <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => handleOpenEdit("project", proj)} className="text-[10px] text-amber-700 bg-amber-100/50 px-2 py-0.5 rounded hover:bg-amber-100 font-bold">✏️</button>
                    <button onClick={() => handleDeleteClick("project", proj)} className="text-[10px] text-red-500 bg-red-100/50 px-2 py-0.5 rounded hover:bg-red-200 font-bold">🗑️</button>
                  </div>
                </div>
              ))
            ) : (
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b text-slate-400 bg-slate-50"><th className="p-2 w-12">ID</th><th className="p-2">PROJECT</th><th className="p-2 text-right">AKSI</th></tr>
                </thead>
                <tbody>
                  {filteredProjects.map((proj) => (
                    <tr key={`proj-tbl-${proj.id}`} onClick={() => handleProjectClick(proj)} className={`border-b cursor-pointer hover:bg-slate-50 ${selectedProject?.id === proj.id ? "bg-amber-50/80 font-bold" : ""}`}>
                      <td className="p-2 font-mono text-slate-400">{proj.id}</td>
                      <td className="p-2"><strong>{proj.project_alias}</strong> - {proj.project_name}</td>
                      <td className="p-2 text-right space-x-1" onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => handleOpenEdit("project", proj)} className="text-blue-600 hover:underline">Edit</button>
                        <button onClick={() => handleDeleteClick("project", proj)} className="text-red-500 hover:underline">Hapus</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* PANEL 3: MODULE HIERARCHY */}
        <div className="bg-white border border-slate-200 rounded-2xl flex flex-col shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">📦 Module Hierarchy (Folder & File)</h3>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            {!selectedProject ? (
              <div className="text-center text-xs text-slate-400 mt-10 italic">👈 Pilih project terlebih dahulu</div>
            ) : currentProjectModules.length === 0 ? (
              <div className="text-center text-xs text-slate-400 mt-10 italic">Belum ada modul di project ini</div>
            ) : viewMode === "grid" ? (
              <div className="space-y-3">
                {mainModules.map((main) => {
                  const isExpanded = !!openMainModules[main.id];
                  const isFolder = main.module_folder?.toLowerCase() === "folder";
                  const childModules = currentProjectModules.filter((sub) => String(sub.parent_id) === String(main.id));

                  return (
                    <div key={`main-card-${main.id}`} className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
                      <div className="flex justify-between items-center p-3 bg-slate-50/80">
                        <span onClick={() => isFolder && toggleMainModule(main.id)} className={`text-xs font-bold text-slate-800 flex items-center gap-2 flex-1 ${isFolder ? "cursor-pointer select-none" : "cursor-default"}`}>
                          {isFolder ? "📁" : "📄"} {main.module_name}
                        </span>
                        
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => handleOpenEdit("module", main)} className="text-[10px] text-blue-600 bg-blue-50 px-2 py-0.5 rounded font-bold hover:bg-blue-100">✏️</button>
                          <button onClick={() => handleDeleteClick("module", main)} className="text-[10px] text-red-500 bg-red-50 px-2 py-0.5 rounded font-bold hover:bg-red-100">🗑️</button>
                          {isFolder && (
                            <span onClick={() => toggleMainModule(main.id)} className="text-[10px] bg-slate-200 font-bold text-slate-600 px-2 py-0.5 rounded-md cursor-pointer select-none">
                              {isExpanded ? "▲" : "▼"}
                            </span>
                          )}
                        </div>
                      </div>
                      
                      {isFolder && isExpanded && (
                        <div className="p-2 bg-white border-t border-slate-100 space-y-1.5 pl-6">
                          {childModules.length === 0 ? (
                            <div className="text-slate-400 text-[11px] italic p-1">Folder ini kosong</div>
                          ) : (
                            childModules.map((sub) => {
                              const isSubFolder = sub.module_folder?.toLowerCase() === "folder";
                              return (
                                <div key={`sub-card-${sub.id}`} className="p-2 text-xs font-medium text-slate-600 bg-slate-50/60 rounded-lg border border-dashed border-slate-200 flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <span className="text-blue-500">└─ {isSubFolder ? "📁" : "🔹"}</span> {sub.module_name}
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <button onClick={() => handleOpenEdit("module", sub)} className="text-[9px] bg-blue-100/60 text-blue-700 px-1.5 py-0.5 rounded font-bold">Edit</button>
                                    <button onClick={() => handleDeleteClick("module", sub)} className="text-[9px] bg-red-100/60 text-red-600 px-1.5 py-0.5 rounded font-bold">Hapus</button>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b text-slate-400 bg-slate-50"><th className="p-2 w-16">TYPE</th><th className="p-2">MODULE NAME</th><th className="p-2 text-right w-24">AKSI</th></tr>
                </thead>
                <tbody>
                  {mainModules.map((main) => {
                    const isExpanded = !!openMainModules[main.id];
                    const isFolder = main.module_folder?.toLowerCase() === "folder";
                    const childModules = currentProjectModules.filter((sub) => String(sub.parent_id) === String(main.id));

                    return (
                      <React.Fragment key={`main-row-${main.id}`}>
                        <tr className="border-b font-bold bg-slate-50/70">
                          <td onClick={() => isFolder && toggleMainModule(main.id)} className={`p-2.5 text-[10px] ${isFolder ? "text-indigo-600 cursor-pointer" : "text-slate-400"}`}>{main.module_folder?.toUpperCase()}</td>
                          <td onClick={() => isFolder && toggleMainModule(main.id)} className={`p-2.5 ${isFolder ? "cursor-pointer" : ""}`}>{isFolder ? "📁" : "📄"} {main.module_name}</td>
                          <td className="p-2 text-right space-x-1.5">
                            <button onClick={() => handleOpenEdit("module", main)} className="text-blue-600 hover:underline">Edit</button>
                            <button onClick={() => handleDeleteClick("module", main)} className="text-red-500 hover:underline">Hapus</button>
                          </td>
                        </tr>
                        {isFolder && isExpanded && (
                          childModules.length === 0 ? (
                            <tr className="border-b bg-white"><td className="p-2 text-slate-400 italic">SUB</td><td colSpan="2" className="p-2 pl-8 text-slate-400 italic">Folder ini kosong</td></tr>
                          ) : (
                            childModules.map((sub) => (
                              <tr key={`sub-row-${sub.id}`} className="border-b bg-white hover:bg-slate-50/40">
                                <td className="p-2 pl-4 text-emerald-600 text-[10px]">{sub.module_folder?.toUpperCase()}</td>
                                <td className="p-2 pl-8 text-slate-600 font-mono">└── {sub.module_folder?.toLowerCase() === "folder" ? "📁" : "🔹"} {sub.module_name}</td>
                                <td className="p-2 text-right space-x-1.5">
                                  <button onClick={() => handleOpenEdit("module", sub)} className="text-blue-600 hover:underline">Edit</button>
                                  <button onClick={() => handleDeleteClick("module", sub)} className="text-red-500 hover:underline">Hapus</button>
                                </td>
                              </tr>
                            ))
                          )
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

      </div>

      {/* ================= DYNAMIC MODAL BOX FOR ALL CRUD ENTITIES ================= */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl overflow-hidden border border-slate-100">
            
            <div className="bg-slate-800 px-6 py-4 flex justify-between items-center text-white">
              <div>
                <h3 className="font-bold text-sm">
                  {modalMode === "add" ? "➕ Tambah " : "✏️ Edit "} Data {activeEntity.toUpperCase()}
                </h3>
                <p className="text-[10px] text-slate-400 mt-0.5">Isi detail form data sesuai aturan relasi.</p>
              </div>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white text-2xl">&times;</button>
            </div>
            
            <form onSubmit={handleSubmitForm} className="p-6 space-y-4 max-h-[500px] overflow-y-auto">
              
              {/* FORM KHUSUS CUSTOMER */}
              {activeEntity === "customer" && (
                <div className="bg-blue-50/40 p-4 rounded-xl border border-blue-100/50 space-y-3">
                  <span className="text-[10px] font-extrabold text-blue-600 block uppercase">🏢 Data Perusahaan</span>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Company Name</label>
                    <input type="text" required value={formData.company_name} onChange={(e) => setFormData({...formData, company_name: e.target.value})} placeholder="Contoh: PT Digital Optima Integra" className="w-full px-3 py-2 border rounded-xl text-xs outline-none" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Company Alias</label>
                    <input type="text" required value={formData.company_alias} onChange={(e) => setFormData({...formData, company_alias: e.target.value})} placeholder="Contoh: DOI" className="w-full px-3 py-2 border rounded-xl text-xs outline-none" />
                  </div>
                </div>
              )}

              {/* FORM KHUSUS PROJECT */}
              {activeEntity === "project" && (
                <div className="bg-amber-50/40 p-4 rounded-xl border border-amber-100/50 space-y-3">
                  <span className="text-[10px] font-extrabold text-amber-600 block uppercase">🚀 Data Project (Customer: {selectedCustomer?.company_alias})</span>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Project Name</label>
                    <input type="text" required value={formData.project_name} onChange={(e) => setFormData({...formData, project_name: e.target.value})} placeholder="Contoh: Backlog Performance Monitoring" className="w-full px-3 py-2 border rounded-xl text-xs outline-none" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Project Alias</label>
                    <input type="text" required value={formData.project_alias} onChange={(e) => setFormData({...formData, project_alias: e.target.value})} placeholder="Contoh: DO-BACKLOG" className="w-full px-3 py-2 border rounded-xl text-xs outline-none" />
                  </div>
                </div>
              )}

              {/* FORM KHUSUS MODULE */}
              {activeEntity === "module" && (
                <div className="bg-indigo-50/40 p-4 rounded-xl border border-indigo-100/50 space-y-3">
                  <span className="text-[10px] font-extrabold text-indigo-600 block uppercase">📦 Data Modul (Project: {selectedProject?.project_alias})</span>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Module Item Title</label>
                    <input type="text" required value={formData.module_name} onChange={(e) => setFormData({...formData, module_name: e.target.value})} placeholder="Contoh: CORE DASHBOARD" className="w-full px-3 py-2 border rounded-xl text-xs outline-none" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Module Type View Structure</label>
                    <select value={formData.module_folder} onChange={(e) => setFormData({...formData, module_folder: e.target.value})} className="w-full px-3 py-2 border rounded-xl text-xs font-bold text-slate-700 outline-none">
                      <option value="folder">📁 FOLDER (Bisa memiliki Sub-Modul)</option>
                      <option value="file">📄 FILE (End File / Modul Akhir)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Pilih Module Induk (Parent)</label>
                    <select value={formData.parent_id} onChange={handleParentChange} className="w-full px-3 py-2 border rounded-xl text-xs outline-none">
                      <option value="0">-- Tanpa Induk (Akan Menjadi MAIN MODULE) --</option>
                      {currentProjectModules
                        ?.filter((mod) => mod.module_folder?.toLowerCase() === "folder" && String(mod.id) !== String(targetItem?.id))
                        ?.map((folderMod) => (
                          <option key={folderMod.id} value={folderMod.id}>{folderMod.module_name}</option>
                        ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Footer Modal Buttons */}
              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold">Batal</button>
                <button type="submit" className="px-4 py-2 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-sm">
                  {modalMode === "add" ? "Simpan Data" : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default MasterData;