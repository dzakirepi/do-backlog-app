import React, { useState, useEffect } from "react";

const UserManagement = () => {
  // ================= 🔑 AMBIL DATA UTAMAKAN DARI SESSION ASLI =================
  const rawRole = localStorage.getItem("role") || "programmer";
  const userName = localStorage.getItem("name") || "User";

  // Fungsi helper untuk menyamakan persepsi role lama (admin/manager) ke "superior"
  const getNormalizedRole = (roleStr) => {
    const r = roleStr?.toLowerCase();
    if (r === "admin" || r === "manager" || r === "superior") return "superior";
    return "programmer";
  };

  const loggedInRole = getNormalizedRole(rawRole);

  // ================= STATE DATA REST API =================
  const [users, setUsers] = useState([]);
  
  // Jika programmer yang login, kunci default tab langsung ke "programmer"
  const [selectedRole, setSelectedRole] = useState(
    loggedInRole === "programmer" ? "programmer" : "superior"
  );

  // ================= STATE MODAL MANAGEMENT =================
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("edit"); 
  const [selectedUser, setSelectedUser] = useState(null);

  // ================= STATE FORM INPUT =================
  const [formData, setFormData] = useState({ username: "", name: "", role: "programmer", password: "" });
  const [newPassword, setNewPassword] = useState(""); // ✨ FIXED: State password baru untuk edit password kini sudah terdaftar!
  const [searchTerm, setSearchTerm] = useState("");
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });

  const API_BASE_URL = "http://localhost:2310/api";
  
  // Pilihan role di modal input data
  const rolesOptions = loggedInRole === "superior" ? ["superior", "programmer"] : ["programmer"];

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "success" }), 3500);
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/users`);
      if (res.ok) {
        const data = await res.json();
        setUsers(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      showToast("Gagal mengambil data user!", "error");
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // ================= 🎯 LOGIKA FILTER HAK AKSES USER =================
  const filteredUsers = (users || []).filter((u) => {
    const userRoleDB = getNormalizedRole(u.role);

    // ATURAN 1: Jika yang login adalah PROGRAMMER, dia HANYA boleh melihat role programmer
    if (loggedInRole === "programmer") {
      if (userRoleDB !== "programmer") return false;
    } else {
      // ATURAN 2: Jika SUPERIOR, filter data berdasarkan tombol Tab yang aktif
      if (userRoleDB !== selectedRole) return false;
    }
    
    // Filter pencarian nama / username
    const matchSearch = u.username?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                        u.name?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchSearch;
  });

  const handleOpenAdd = () => {
    setModalMode("add");
    setSelectedUser(null);
    setFormData({ 
      username: "", 
      name: "", 
      role: loggedInRole === "programmer" ? "programmer" : selectedRole, 
      password: "" 
    });
    setNewPassword(""); // Reset input text password baru
    setIsModalOpen(true);
  };

  const handleOpenDetail = (user) => {
    const userRoleDB = getNormalizedRole(user.role);
    // Proteksi tambahan: Programmer tidak boleh mengedit akun Superior lain jika iseng mengklik
    if (loggedInRole === "programmer" && userRoleDB === "superior") return;

    setSelectedUser(user);
    setModalMode("edit");
    setFormData({
      username: user.username || "",
      name: user.name || "",
      role: userRoleDB,
      password: ""
    });
    setNewPassword(""); // Reset input text password baru
    setIsModalOpen(true);
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    let url = `${API_BASE_URL}/users`;
    let method = "POST";
    let payload = { username: formData.username, name: formData.name, role: formData.role };

    if (modalMode === "add") {
      payload.password = formData.password;
    } else {
      url = `${API_BASE_URL}/users/${selectedUser.id}`;
      method = "PUT";
    }

    try {
      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        showToast(`User berhasil ${modalMode === "add" ? "ditambahkan" : "diperbarui"}!`);
        setIsModalOpen(false);
        fetchUsers();
      } else {
        const errData = await response.json();
        showToast(`Gagal: ${errData.error || "Terjadi kesalahan"}`, "error");
      }
    } catch (error) {
      showToast("Gagal terhubung ke server!", "error");
    }
  };

  const handleResetPassword = async (e) => {
    if (e) e.preventDefault();
    if (!newPassword || !newPassword.trim()) {
      showToast("Password baru tidak boleh kosong!", "error");
      return;
    }
  
    try {
      const response = await fetch(`${API_BASE_URL}/users/${selectedUser.id}/password`, {
        method: "POST", 
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword })
      });
  
      if (response.ok) {
        showToast("Password akun berhasil direset!");
        setIsModalOpen(false);
        setNewPassword(""); 
        fetchUsers(); 
      } else {
        const errData = await response.json();
        showToast(`Gagal: ${errData.error || "Gagal mengubah password"}`, "error");
      }
    } catch (err) {
      showToast("Gagal terhubung ke server!", "error");
    }
  };

  const handleToggleStatus = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/users/${selectedUser.id}/status`, { 
        method: "POST" 
      });
      
      if (response.ok) {
        showToast("Status keaktifan user berhasil diubah!");
        setIsModalOpen(false);
        fetchUsers(); 
      } else {
        const errData = await response.json();
        showToast(`Gagal: ${errData.error || "Gagal mengubah status"}`, "error");
      }
    } catch (err) {
      showToast("Gagal mengubah status akun!", "error");
    }
  };

  return (
    <div className="w-full bg-white border border-slate-200 rounded-2xl p-6 shadow-sm min-h-[500px] text-slate-700 font-sans relative">
      
      {toast.show && (
        <div className="fixed top-5 right-5 z-[100] flex items-center p-4 max-w-sm rounded-2xl shadow-xl border backdrop-blur-md bg-white/95 border-slate-100 animate-fadeIn">
          <div className={`p-2 rounded-xl text-white mr-3 text-sm flex items-center justify-center ${toast.type === "success" ? "bg-emerald-500" : "bg-blue-500"}`}>
            {toast.type === "success" ? "✨" : "⚠️"}
          </div>
          <div className="text-xs font-bold text-slate-800 pr-2">{toast.message}</div>
        </div>
      )}

      {/* ================= HEADER & TOOLBAR AREA ================= */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-100 pb-5 mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">
            User Management ({loggedInRole === "superior" ? "All Roles" : "Programmer Only"})
          </h1>
          <p className="text-slate-400 text-xs mt-0.5">Sistem Manajemen Hak Akses Pengguna Aplikasi.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
          
          {/* ✨ TOMBOL TAB TOGGLE HANYA MUNCUL JIKA YANG LOGIN ADALAH SUPERIOR */}
          {loggedInRole === "superior" && (
            <div className="flex bg-slate-100 p-1 rounded-xl gap-1 border border-slate-200/60 shadow-inner text-xs font-bold">
              {["superior", "programmer"].map((role) => (
                <button
                  key={role}
                  onClick={() => setSelectedRole(role)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase transition-all ${
                    selectedRole === role ? "bg-blue-600 text-white shadow-sm" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          )}

          <div className="relative">
            <input
              type="text"
              placeholder="Cari nama..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500 focus:bg-white w-48 transition-all font-medium"
            />
            <span className="absolute left-2.5 top-2 text-xs opacity-40">🔍</span>
          </div>
        </div>
      </div>

      {/* ================= GRID DATA USER CARD ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
        {filteredUsers.map((user) => (
          <div
            key={user.id}
            onClick={() => handleOpenDetail(user)}
            className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col items-center text-center cursor-pointer group relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 right-0 h-16 bg-blue-600 rounded-b-[40%] group-hover:scale-x-105 transition-transform"></div>
            <div className="w-16 h-16 bg-white border-2 border-white rounded-full flex items-center justify-center text-2xl shadow-md relative z-10 mt-2 bg-slate-50">👤</div>

            <div className="mt-4 relative z-10 w-full">
              <h3 className="text-xs font-bold text-slate-800 line-clamp-1 group-hover:text-blue-600 transition-colors px-1 uppercase">
                {user.name || "No Name"}
              </h3>
              <div className="w-8 border-b-2 border-slate-100 mx-auto my-2"></div>
              
              <div className="text-left space-y-1 text-[11px] text-slate-500 font-medium bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <p className="truncate"><span className="text-slate-400 font-bold">Username:</span> {user.username}</p>
                <p className="flex items-center gap-2">
                  <span className="text-slate-400 font-bold">Status:</span> 
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${user.is_active ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                    {user.is_active ? "Active" : "Inactive"}
                  </span>
                </p>
              </div>
            </div>
          </div>
        ))}

        <div
          onClick={handleOpenAdd}
          className="border-2 border-dashed border-slate-200 rounded-2xl p-5 bg-slate-50/50 hover:bg-white hover:border-blue-500 transition-all flex flex-col items-center justify-center text-center cursor-pointer min-h-[190px] group"
        >
          <div className="w-12 h-12 rounded-full border border-slate-300 bg-white flex items-center justify-center text-slate-400 text-xl font-bold group-hover:border-blue-500 group-hover:text-blue-600 transition-all shadow-inner">+</div>
          <span className="text-xs font-bold text-slate-500 mt-3 group-hover:text-blue-600 transition-colors">Add New User</span>
        </div>
      </div>

      {/* ================= MANAGEMENT MODAL CONTROL DIALOG ================= */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden border border-slate-100">
            
            <div className="bg-blue-600 px-6 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-sm uppercase tracking-wide">
                {modalMode === "add" ? "👤 Create New Account" : `⚙️ Account: ${selectedUser?.username}`}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-white/80 hover:text-white text-xl font-bold">&times;</button>
            </div>

            {modalMode !== "add" && (
              <div className="flex border-b bg-slate-50 text-xs font-bold text-slate-500">
                <button onClick={() => setModalMode("edit")} className={`flex-1 py-3 text-center ${modalMode === "edit" ? "bg-white border-t-2 border-blue-600 text-blue-600" : ""}`}>📝 Profile</button>
                <button onClick={() => setModalMode("password")} className={`flex-1 py-3 text-center ${modalMode === "password" ? "bg-white border-t-2 border-blue-600 text-blue-600" : ""}`}>🔑 Password</button>
                {loggedInRole === "superior" && (
                  <button onClick={() => setModalMode("delete")} className={`flex-1 py-3 text-center ${modalMode === "delete" ? "bg-white border-t-2 border-blue-600 text-blue-600" : ""}`}>⚠️ Status</button>
                )}
              </div>
            )}

            <div className="p-6">
              {(modalMode === "add" || modalMode === "edit") && (
                <form onSubmit={handleSubmitForm} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-400 mb-1 uppercase">Nama Lengkap</label>
                    <input type="text" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-xs outline-none focus:border-blue-500" placeholder="Contoh: Dariaz Zidane" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-400 mb-1 uppercase">Username login</label>
                    <input type="text" required value={formData.username} onChange={(e) => setFormData({ ...formData, username: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-xs outline-none focus:border-blue-500 font-mono" placeholder="Contoh: zidan" />
                  </div>
                  
                  {modalMode === "add" && (
                    <div>
                      <label className="block text-[10px] font-extrabold text-slate-400 mb-1 uppercase">Password Awal</label>
                      <input type="password" required value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-xs outline-none focus:border-blue-500" placeholder="Masukkan password awal..." />
                    </div>
                  )}

                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-400 mb-1 uppercase">Role</label>
                    {loggedInRole === "superior" ? (
                      <select value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-xs font-bold bg-slate-50">
                        <option value="superior">SUPERIOR</option>
                        <option value="programmer">PROGRAMMER</option>
                      </select>
                    ) : (
                      <input type="text" disabled value="PROGRAMMER" className="w-full px-3 py-2 border rounded-xl text-xs font-bold bg-slate-100 text-slate-500 outline-none" />
                    )}
                  </div>

                  <div className="flex justify-end gap-2 pt-4">
                    <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-xs bg-slate-100 text-slate-600 rounded-xl font-bold">Batal</button>
                    <button type="submit" className="px-4 py-2 text-xs bg-blue-600 text-white rounded-xl font-bold shadow-md hover:bg-blue-700">Simpan</button>
                  </div>
                </form>
              )}

              {modalMode === "password" && (
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleResetPassword(e);
                  }} 
                  className="space-y-4"
                >
                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-400 mb-1 uppercase">
                      Password Baru untuk {selectedUser?.username}
                    </label>
                    <input 
                      type="password" 
                      required
                      placeholder="Ketikkan password baru..." 
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl text-xs outline-none focus:border-blue-500" 
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button 
                      type="button" 
                      onClick={() => setIsModalOpen(false)} 
                      className="px-4 py-2 text-xs bg-slate-100 text-slate-600 rounded-xl font-bold"
                    >
                      Tutup
                    </button>
                    <button 
                      type="submit" 
                      className="px-4 py-2 text-xs bg-slate-800 text-white rounded-xl font-bold hover:bg-slate-900 transition-colors shadow-md"
                    >
                      🔒 Simpan Password Baru
                    </button>
                  </div>
                </form>
              )}

              {modalMode === "delete" && (
                <div className="text-center py-4 space-y-4">
                  <p className="text-xs text-slate-500">Ubah status keaktifan user untuk mengontrol izin login.</p>
                  <div className="flex justify-center gap-2">
                    <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-xs bg-slate-100 text-slate-600 rounded-xl font-bold">Batal</button>
                    <button type="button" onClick={handleToggleStatus} className={`px-5 py-2 text-xs font-bold rounded-xl text-white ${selectedUser?.is_active ? "bg-amber-500" : "bg-emerald-600"}`}>
                      {selectedUser?.is_active ? "🛑 Set Inactive" : "✅ Aktifkan"}
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default UserManagement;