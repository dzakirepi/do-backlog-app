import React, { useState, useEffect } from "react";
import Select from "react-select";

const DashboardHome = () => {
  // Ambil data autentikasi dari localStorage (pastikan key-nya sesuai saat login)
  const userRole = (localStorage.getItem("role") || "programmer").toLowerCase();
  const userName = localStorage.getItem("name") || "Zidan";
  const userUsername = (localStorage.getItem("username") || userName.toLowerCase()).toLowerCase();

  const API_URL = "http://localhost:2310/api/backlogs"; 
  const BASE_API = "http://localhost:2310/api";

  // State Utama Data
  const [backlogs, setBacklogs] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState("backlog"); // backlog | event
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState(null);

  const [customersDB, setCustomersDB] = useState([]);
  const [projectsDB, setProjectsDB] = useState([]);
  const [modulesDB, setModulesDB] = useState([]);
  const [usersDB, setUsersDB] = useState([]);

  // ================= STATE CUSTOM NOTIFICATION & CONFIRMATION =================
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });
  
  const [confirmModal, setConfirmModal] = useState({ 
    show: false, 
    message: "", 
    onConfirm: null 
  });

  // Fungsi Pemicu Toast Custom (Pengganti alert sukses/gagal)
  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: "", type: "success" });
    }, 3500);
  };

  // State Filtering Data Frontend
  const [filterPic, setFilterPic] = useState(userRole === "programmer" ? userUsername : "All");
  const [filterCustomer, setFilterCustomer] = useState("All");
 
  const today = new Date();
  const todayFormatted = today.toISOString().slice(0, 10);
  const currentDay = today.getDay(); 
  const distanceToMonday = currentDay === 0 ? -6 : 1 - currentDay;
  const mondayOfThisWeek = new Date(today);
  mondayOfThisWeek.setDate(today.getDate() + distanceToMonday);
  const sundayOfThisWeek = new Date(mondayOfThisWeek);
  sundayOfThisWeek.setDate(mondayOfThisWeek.getDate() + 6);

  // State Filtering dengan default Minggu Ini (Contoh: Senin 8 s/d Minggu 14)
  const [filterStartDate, setFilterStartDate] = useState(mondayOfThisWeek.toISOString().slice(0, 10));
  const [filterEndDate, setFilterEndDate] = useState(sundayOfThisWeek.toISOString().slice(0, 10));

  const [searchQuery, setSearchQuery] = useState("");
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [currentPage, setCurrentPage] = useState(1);
  const [filterComplexity, setFilterComplexity] = useState("All");
  const [filterDifficulty, setFilterDifficulty] = useState("All");
  const [filterPriority, setFilterPriority] = useState("All");
  const [filterType, setFilterType] = useState("All");
  const [filterPurpose, setFilterPurpose] = useState("All");

  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("");

  const [currentMonth, setCurrentMonth] = useState(today.getMonth()); 
  const [currentYear, setCurrentYear] = useState(today.getFullYear()); 
  const [nationalEvents, setNationalEvents] = useState([]);

  const monthNames = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni", 
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
  const totalDaysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const prevMonthDays = new Date(currentYear, currentMonth, 0).getDate();

  const emptyDaysArray = [];
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    emptyDaysArray.push(prevMonthDays - i);
  }

  // Fungsi tombol panah kiri (<)
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
  };

  // Fungsi tombol panah kanan (>)
  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
  };

  const fetchNationalEvents = async () => {
    try {
      const month = String(currentMonth + 1).padStart(2, "0");
  
      const response = await fetch(
        `${BASE_API}/national-events?month=${month}&year=${currentYear}`
      );
  
      if (response.ok) {
        const data = await response.json();

        console.log("MONTH =", month);
        console.log("YEAR =", currentYear);
        console.log("EVENT DATA =", data);

        setNationalEvents(data || []);
      }
    } catch (error) {
      console.error("Gagal mengambil national events:", error);
    }
  };

  const handleCalendarClick = (day) => {
    const dateString =
      `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  
    setModalType("event");
  
    setFormData({
      taskName: "",
      pic: userRole === "programmer" ? userUsername : "",
      customer: "",
      project: "",
      module: "",
      startDate: dateString,
      endDate: dateString,
      complexity: "Low",
      difficulty: "Low",
      priority: "Low",
      requestBy: "Myself",
      purpose: "",
      isEvent: true, // FIX
      visibility: "all"
    });
  
    setCurrentId(null);
    setIsEditing(false);
    setIsModalOpen(true);
  };

  // State Form Input
  const [formData, setFormData] = useState({
    taskName: "",
    pic: userRole === "programmer" ? userUsername : "zidan",
    customer: "",
    project: "",
    module: "",
    startDate: todayFormatted,
    endDate: "",
    complexity: "Low",
    difficulty: "Low",
    priority: "Low",
    requestBy: "Myself",
    purpose: "",
    isEvent: false,
    visibility: "all"
  });

  // ================= 1. FETCH DATA DARI DATABASE (DENGAN FILTER QUERY ROLE) =================
  const fetchBacklogs = async () => {
    try {
      const response = await fetch(`${API_URL}?role=${userRole}&username=${userUsername}`);
      if (response.ok) {
        const data = await response.json();
        setBacklogs(data || []); 
      }
    } catch (error) {
      console.error("Gagal mengambil data dari database PostgreSQL:", error);
      showToast("Gagal terhubung ke database server!", "error");
    }
  };

  const fetchMasterData = async () => {
    try {
      const [resCustomer, resProject, resModule, resUsers] = await Promise.all([
        fetch(`${BASE_API}/customers`),
        fetch(`${BASE_API}/projects`),
        fetch(`${BASE_API}/modules`),
        fetch(`${BASE_API}/users`)
      ]);

      if (resCustomer.ok) setCustomersDB(await resCustomer.json());
      if (resProject.ok) setProjectsDB(await resProject.json());
      if (resModule.ok) setModulesDB(await resModule.json());
      if (resUsers.ok) { 
        const userData = await resUsers.json(); 
        console.log("USER DATA :", userData); 
        setUsersDB(userData || []);
      }
    } catch (error) {
      console.error("Gagal mengambil master data:", error);
    }
  };

  useEffect(() => {
  fetchBacklogs();
  fetchMasterData();

  if (userRole === "programmer") {
    setFilterPic(userUsername);
  }
  }, [userRole, userUsername]);

  useEffect(() => {
    fetchNationalEvents();
  }, [currentMonth, currentYear]);

  // ================= 2. FILTERING DATA FRONTEND =================
  const filteredBacklogs = backlogs.filter((item) => {
    const matchPic =
      filterPic === "All" ||
      (item.pic || "").toLowerCase() === filterPic.toLowerCase();
  
    const matchCustomer =
      filterCustomer === "All" ||
      item.customer === filterCustomer;
  
    const matchSearch =
      (item.taskName || "")
        .toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      (item.id || "")
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
  
    const matchDateRange =
      (!filterStartDate || item.endDate >= filterStartDate) &&
      (!filterEndDate || item.startDate <= filterEndDate);
    
    const matchOpenBacklog =
        !item.isEvent &&
        ["Open", "Postpone"].includes(item.status);
    
    const matchDate =
        matchDateRange || matchOpenBacklog;
  
    const matchComplexity =
      filterComplexity === "All" ||
      item.complexity === filterComplexity;
  
    const matchDifficulty =
      filterDifficulty === "All" ||
      item.difficulty === filterDifficulty;
  
    const matchPriority =
      filterPriority === "All" ||
      item.priority === filterPriority;

      const matchPurpose =
      filterPurpose === "All" ||
      item.purpose === filterPurpose;
  
    const matchType =
      filterType === "All"
        ? true
        : filterType === "Event"
        ? item.isEvent === true
        : item.isEvent === false;
  
    return (
      matchPic &&
      matchCustomer &&
      matchSearch &&
      matchDate &&
      matchComplexity &&
      matchDifficulty &&
      matchPriority &&
      matchPurpose &&
      matchType 
    );
  });

  const totalPages = Math.ceil(
    filteredBacklogs.length / rowsPerPage
  );
  
  const startIndex = (currentPage - 1) * rowsPerPage;
  
  const paginatedBacklogs =
    rowsPerPage === "all"
      ? filteredBacklogs
      : filteredBacklogs.slice(
          startIndex,
          startIndex + rowsPerPage
        );

  const stats = {
    total: filteredBacklogs.filter(b => !b.isEvent).length, 
    open: filteredBacklogs.filter(b => b.status === "Open" && !b.isEvent).length,
    postpone: filteredBacklogs.filter(b => b.status === "Postpone" && !b.isEvent).length,
    done: filteredBacklogs.filter(b => b.status === "Done" && !b.isEvent).length,
    reject: filteredBacklogs.filter(b => b.status === "Reject" && !b.isEvent).length,
  };

  // ================= 3. HANDLE INPUT & RESET FORM =================
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({ 
      ...formData, 
      [name]: type === "checkbox" ? checked : value 
    });
  };

  const openAddModal = () => {
    setModalType("backlog");
  
    setIsEditing(false);
    setCurrentId(null);
  
    setFormData({
      taskName: "",
      pic: userRole === "programmer" ? userUsername : "zidan",
      customer: "",
      project: "",
      module: "",
      startDate: todayFormatted,
      endDate: "",
      complexity: "Low",
      difficulty: "Low",
      priority: "Low",
      requestBy: "Myself",
      purpose: "",
      isEvent: false, 
      visibility: userRole === "programmer" ? userUsername : "all"
    });
  
    setSelectedCustomerId("");
    setSelectedProjectId("");
    setIsModalOpen(true);
  };
  // ================= 4. SAVE DATA (ADD / EDIT) =================
  const handleSaveBacklog = async (e) => {
    e.preventDefault();
    
    let payload = { ...formData };
    if (userRole === "programmer") {
      payload.pic = userUsername;
      payload.visibility = userUsername;
    }

    payload.isEvent = formData.isEvent;

    const url = isEditing ? `${API_URL}/${currentId}` : `${API_URL}?role=${userRole}&username=${userUsername}`;
    const method = isEditing ? "PUT" : "POST";

    try {
      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        showToast(`Data backlog berhasil di-${isEditing ? "perbarui" : "simpan"}!`, "success");
        fetchBacklogs(); 
        setIsModalOpen(false); 
      } else {
        showToast("Gagal menyimpan data ke PostgreSQL.", "error");
      }
    } catch (error) {
      console.error("Error saat menyimpan data:", error);
      showToast("Gagal terhubung ke backend server!", "error");
    }
  };

  // ================= 5. QUICK UPDATE STATUS (POSTPONE / REJECT / DONE) =================
  const handleUpdateStatus = async (id, currentStatus, targetStatus) => {

    if (currentStatus === "Done") {
      showToast("Task yang sudah Done tidak dapat diubah lagi!", "error");
      return;
    }
  
    setConfirmModal({
      show: true,
      message: `Apakah Anda yakin ingin mengubah status menjadi "${targetStatus}" ?`,
      onConfirm: async () => {
        try {
          const response = await fetch(`${API_URL}/${id}/status`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: targetStatus })
          });
  
          if (response.ok) {
            showToast(
              `Status tugas berhasil diubah ke [${targetStatus}]!`,
              "success"
            );
  
            setConfirmModal({
              show: false,
              message: "",
              onConfirm: null
            });
  
            fetchBacklogs();
          } else {
            showToast("Gagal memperbarui status tugas.", "error");
          }
        } catch (error) {
          console.error("Error update status:", error);
          showToast("Gagal menghubungi server!", "error");
        }
      }
    });
  };

  // ================= 6. TRIGGER EDIT MODAL =================
  const handleEditClick = (item) => {
    setIsEditing(true);

    // Ambil ID secara fleksibel dari backend (id / backlogCode / backlog_code)
    const actualId = item.id || item.backlogCode || item.backlog_code;
    setCurrentId(actualId);

    setFormData({
    taskName: item.taskName,
      pic: item.pic,
      customer: item.customer,
      project: item.project || "", // Tambahkan ini agar data project tidak hilang saat modal edit terbuka
      module: item.module || "",   // Tambahkan ini agar data module tidak hilang saat modal edit terbuka
      startDate: item.startDate,
      endDate: item.endDate,
      status: item.status,
      complexity: item.complexity,
      difficulty: item.difficulty,
      priority: item.priority,
      // requestBy: item.requestBy,
      requestBy: item.requestBy || item.request_by || "Myself",
      isEvent: item.isEvent,
      visibility: item.visibility,
      purpose: item.purpose
    });

    // Bagian pencarian ID Customer dan Project untuk dropdown otomatis tetap di bawahnya:
    const matchedCustomer = customersDB.find(c => c.company_alias === item.customer);
    if (matchedCustomer) {
      setSelectedCustomerId(matchedCustomer.id.toString());
      const matchedProject = projectsDB.find(p => p.project_alias === item.project && p.company_id === matchedCustomer.id);
      if (matchedProject) {
        setSelectedProjectId(matchedProject.id.toString());
      } else {
        setSelectedProjectId("");
      }
    } else {
      setSelectedCustomerId("");
      setSelectedProjectId("");
    }

    setIsModalOpen(true);
  };

  // ================= 7. DELETE DATA =================
  const handleDeleteClick = (id) => {
    if (!id) {
      showToast("Gagal menghapus: ID Backlog tidak valid / undefined!", "error");
      return;
    }

    setConfirmModal({
      show: true,
      message: "Apakah Anda yakin ingin menghapus data aktivitas backlog ini secara permanen?",
      onConfirm: async () => {
        try {
          const response = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
          if (response.ok) {
            showToast("Data backlog berhasil dihapus!", "success");
            setConfirmModal({ show: false, message: "", onConfirm: null });
            fetchBacklogs();
          } else {
            showToast("Gagal menghapus backlog dari server.", "error");
          }
        } catch (error) {
          console.error("Error deleting:", error);
          showToast("Gagal terhubung ke backend server!", "error");
        }
      }
    });
  };

  const formatModulesHierarchy = (modules) => {
    const result = [];
  
    // Fungsi rekursif (memanggil dirinya sendiri) untuk menelusuri hierarki
    const traverse = (parentId, level = 0) => {
      // 1. Cari semua module yang memiliki parent_id sesuai dengan target
      const children = modules.filter(mod => mod.parent_id === parentId);
      
      // 2. Masukkan anak-anak tersebut ke dalam array hasil secara berurutan
      children.forEach(child => {
        // Kita tambahkan properti 'level' untuk tahu seberapa menjorok posisinya nanti
        result.push({ ...child, level });
        
        // 3. Telusuri ke dalam lagi, apakah anak ini punya anak lagi di bawahnya?
        traverse(child.id, level + 1);
      });
    };
  
    // Kita mulai pencarian pertama dari parent_id = 0 (Folder paling luar / Root)
    traverse(0);
    return result;
  };



  const getBadgeStyle = (value) => {
    if (value === "High") return "bg-rose-50 text-rose-600 border border-rose-200 shadow-sm";
    if (value === "Mid") return "bg-amber-50 text-amber-600 border border-amber-200 shadow-sm";
    return "bg-emerald-50 text-emerald-600 border border-emerald-200 shadow-sm";
  };

  const filteredProjects = projectsDB.filter(
    project => project.company_id === Number(selectedCustomerId)
    );
    
  const rawFilteredModules = modulesDB.filter(
  module => module.project_id === Number(selectedProjectId));
  const filteredModules = formatModulesHierarchy(rawFilteredModules);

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

      {/* ================= HEADER BAR ================= */}
      <div className="bg-white/90 border border-slate-200/60 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 backdrop-blur-sm">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">DASHBOARD BACKLOG</h1>
          <p className="text-slate-500 text-sm font-medium mt-1">Sistem Pencatatan </p>
        </div>
        <button
          onClick={openAddModal}
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold px-5 py-3 rounded-xl shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
        >
          ➕ Input New Task
        </button>
      </div>

      {/* ================= FILTERS BAR ================= */}
      <div className="bg-white/90 border border-slate-200/60 rounded-2xl p-3 shadow-sm space-y-4 backdrop-blur-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Filter PIC</label>
            <select
              value={filterPic}
              onChange={(e) => setFilterPic(e.target.value)}
              disabled={userRole === "programmer"}
              className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-sm rounded-xl px-4 py-2.5 font-semibold focus:outline-none disabled:opacity-70"
            >
              {userRole !== "programmer" && (
                <option value="All">All Programmers</option>
              )}

              {usersDB
                .filter(user =>
                  userRole === "programmer"
                    ? user.username?.toLowerCase() === userUsername
                    : user.role?.toLowerCase() === "programmer"
                )
                .map(user => (
                  <option
                    key={user.id}
                    value={user.username?.toLowerCase()}
                  >
                    {user.name}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Filter Customer</label>
            <select value={filterCustomer} onChange={(e) => setFilterCustomer(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-sm rounded-xl px-4 py-2.5 font-semibold focus:outline-none">
            <option value="All">All Customers</option>
              {customersDB.map(customer => (
                <option
                  key={customer.id}
                  value={customer.company_alias}
                >
                  {customer.company_alias}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Start Date</label>
              <input type="date" name="startDate" value={filterStartDate} onChange={(e) => setFilterStartDate(e.target.value)} className="w-full bg-white border border-slate-200 text-slate-800 text-sm rounded-xl px-3 py-2 font-semibold focus:outline-none shadow-sm"/>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">End Date</label>
              <input type="date" name="endDate" value={filterEndDate} onChange={(e) => setFilterEndDate(e.target.value)} className="w-full bg-white border border-slate-200 text-slate-800 text-sm rounded-xl px-3 py-2 font-semibold focus:outline-none shadow-sm"/>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Search Task Name</label>
            <input type="text" placeholder="Cari deskripsi tugas..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-sm rounded-xl px-4 py-2.5 font-semibold focus:outline-none placeholder-slate-400" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 pt-4 border-t border-slate-100">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Data Type</label>
            <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-sm rounded-xl px-4 py-2.5 font-semibold focus:outline-none">
              <option value="All">All Data (Task & Event)</option>
              <option value="Backlog">Only Backlog Tasks</option>
              <option value="Event">Only Calendar Events</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Purpose
            </label>
                        
            <select value={filterPurpose} onChange={(e) => setFilterPurpose(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-sm rounded-xl px-4 py-2.5 font-semibold focus:outline-none">
              <option value="All">All Purpose</option>
              <option value="holiday">Holiday</option>
              <option value="wfh">WFH</option>
              <option value="meeting">Meeting</option>
              <option value="visit">Visit</option>
              <option value="development">Development</option>
              <option value="deployment">Deployment</option>
              <option value="bugs">Bug Fix</option>
              <option value="enhancement">Enhancement</option>
              <option value="support">Support</option>
              <option value="maintenance">Maintenance</option>
              <option value="research">Research</option>
              <option value="request">Request</option>
              <option value="data">Data</option>
              <option value="document">Document</option>      
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Complexity</label>
            <select value={filterComplexity} onChange={(e) => setFilterComplexity(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-sm rounded-xl px-4 py-2.5 font-semibold focus:outline-none">
              <option value="All">All Complexity</option>
              <option value="Low">Low</option>
              <option value="Mid">Mid</option>
              <option value="High">High</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Difficulty</label>
            <select value={filterDifficulty} onChange={(e) => setFilterDifficulty(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-sm rounded-xl px-4 py-2.5 font-semibold focus:outline-none">
              <option value="All">All Difficulty</option>
              <option value="Low">Low</option>
              <option value="Mid">Mid</option>
              <option value="High">High</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Priority</label>
            <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-sm rounded-xl px-4 py-2.5 font-semibold focus:outline-none">
              <option value="All">All Priority</option>
              <option value="Low">Low</option>
              <option value="Mid">Mid</option>
              <option value="High">High</option>
            </select>
          </div>
        </div>
      </div>

      {/* ================= MIDDLE GRID (CALENDAR & MATRIX) ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-4 bg-white/90 border border-slate-200/60 rounded-2xl p-4 shadow-sm flex flex-col backdrop-blur-sm">
          <div>
            {/* Header Kalender + Tombol Navigasi */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
              {/* <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Project Calendar</h3> */}
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Project Calendar ({nationalEvents.length +
                  backlogs.filter(
                    b =>
                      b.isEvent &&
                      b.startDate.startsWith(
                        `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}`
                      )
                  ).length})
              </h3>
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-100 rounded-xl px-1 py-0.5">
                <button type="button" onClick={handlePrevMonth} className="p-1 text-slate-500 hover:text-blue-600 font-bold text-xs cursor-pointer transition-colors">&lt;</button>
                <span className="text-[11px] font-extrabold text-blue-600 px-1 min-w-[80px] text-center">
                  {monthNames[currentMonth]} {currentYear}
                </span>
                <button type="button" onClick={handleNextMonth} className="p-1 text-slate-500 hover:text-blue-600 font-bold text-xs cursor-pointer transition-colors">&gt;</button>
              </div>
            </div>

            {/* Nama Hari */}
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 uppercase mb-1">
              <div className="text-rose-500">Su</div><div>Mo</div><div>Tu</div><div>We</div><div>Th</div><div>Fr</div><div>Sa</div>
            </div>

            {/* Grid Angka Tanggal */}
            <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold">
              {/* Tanggal buram bulan lalu */}
              {emptyDaysArray.map((prevDay, idx) => (
                <div key={`prev-${idx}`} className="p-1 text-slate-300 font-medium opacity-30 flex items-center justify-center h-7 w-7 mx-auto">
                  {prevDay}
                </div>
              ))}

              {/* Tanggal aktif bulan berjalan */}
              {[...Array(totalDaysInMonth)].map((_, i) => {
                const day = i + 1;
                const dateString = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                const isSelected = selectedDate === dateString;

                const hasItem = backlogs.some(b => b.startDate === dateString);
                const hasEvent = backlogs.some(b => b.startDate === dateString && b.isEvent);

                const hasNationalEvent = nationalEvents.some(ne => {
                  const eventDate =
                    ne.eventDate ||
                    ne.event_date;
                
                  return eventDate?.substring(0, 10) === dateString;
                });

                return (
                  <button 
                    key={day} 
                    type="button"
                    onClick={() => handleCalendarClick(day)} 
                    className={`h-7 w-7 mx-auto rounded-lg transition-all relative flex items-center justify-center cursor-pointer text-xs ${
                      isSelected 
                        ? "bg-blue-600 text-white font-black shadow-sm" 
                        : hasNationalEvent
                          ? "text-rose-600 bg-rose-50/70 hover:bg-rose-100 font-bold"
                          : "text-slate-700 hover:bg-slate-100 font-semibold"
                    }`}
                  >
                    {day}
                    {((hasItem || hasNationalEvent) && !isSelected) && (
                      <span className={`absolute bottom-0.5 w-1 h-1 rounded-full ${
                        hasNationalEvent ? "bg-rose-600 animate-pulse" : hasEvent ? "bg-rose-400" : "bg-amber-400"
                      }`}></span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
            
          {/* Bagian Keterangan Info Deskripsi Event */}
          <div className="mt-2 border-t border-slate-100 pt-2 max-h-[120px] overflow-y-auto space-y-1">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Events on This Month:</p>
            
            {/* Event Libur Nasional */}
            {/* {nationalEvents.map((ev) => (
              <div key={`nat-${ev.id}`} className="bg-rose-50 border border-rose-100 text-rose-700 px-2 py-1 rounded-lg text-[10px] font-semibold leading-tight flex items-center gap-1">
                <span>🇮🇩</span> 
                <strong>{ev.eventDate ? parseInt(ev.eventDate.substring(8, 10)) : ""} {monthNames[currentMonth]}:</strong> {ev.eventName} (Libur Nasional)
              </div>
            ))} */}

            {nationalEvents.map((ev) => {
              const eventDate = ev.eventDate || ev.event_date;
              const eventName = ev.eventName || ev.event_name;

              return (
                <div
                  key={`nat-${ev.id}`}
                  className="bg-rose-50 border border-rose-100 text-rose-700 px-2 py-1 rounded-lg text-[10px] font-semibold leading-tight flex items-center gap-1"
                >
                  <span>🇮🇩</span>

                  <strong>
                    {eventDate ? parseInt(eventDate.substring(8, 10)) : ""}
                    {" "}
                    {monthNames[currentMonth]}:
                  </strong>

                  {eventName} (Libur Nasional)
                </div>
              );
            })}

            {/* Event Backlog Internal */}
            {backlogs.filter(b => b.isEvent && b.startDate.startsWith(`${currentYear}-${String(currentMonth + 1).padStart(2, "0")}`)).map((ev) => (
              <div key={`internal-${ev.id}`} className="bg-amber-50 border border-amber-100 text-amber-800 px-2 py-1 rounded-lg text-[10px] font-semibold leading-tight flex items-center gap-1">
                <span>📢</span> 
                <strong>{ev.startDate.split("-")[2]} {monthNames[currentMonth]}:</strong> {ev.taskName}
              </div>
            ))}
            
            {/* Tampilan jika kosong */}
            {nationalEvents.length === 0 && backlogs.filter(b => b.isEvent && b.startDate.startsWith(`${currentYear}-${String(currentMonth + 1).padStart(2, "0")}`)).length === 0 && (
              <p className="text-[9px] italic text-slate-400 text-center py-1">Tidak ada agenda penting bulan ini.</p>
            )}
          </div>
        </div>
          
          
        {/* ================= REVISED WORKLOAD & COMPLETION MATRIX ================= */}
        <div className="lg:col-span-8 bg-white/90 border border-slate-200/60 rounded-2xl p-4 shadow-sm flex flex-col justify-between backdrop-blur-sm min-h-[290px]">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-4">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Workload & Completion Matrix</h3>
          </div>

          <div className="space-y-4 flex-1 flex flex-col justify-center py-2">
          <div>
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
              <span>Open Backlogs</span>
              <span className="text-blue-600 font-extrabold">
                {stats.total > 0 ? Math.round((stats.open / stats.total) * 100) : 0}%
              </span>
            </div>
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden shadow-inner">
              <div 
                className="bg-gradient-to-r from-blue-500 to-indigo-600 h-full transition-all" 
                style={{ width: `${stats.total > 0 ? (stats.open / stats.total) * 100 : 0}%` }}
              ></div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
              <span>Postponed / Delayed Backlogs</span>
              <span className="text-amber-600 font-extrabold">
                {stats.total > 0 ? Math.round((stats.postpone / stats.total) * 100) : 0}%
              </span>
            </div>
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden shadow-inner">
              <div 
                className="bg-gradient-to-r from-amber-500 to-orange-500 h-full transition-all" 
                style={{ width: `${stats.total > 0 ? (stats.postpone / stats.total) * 100 : 0}%` }}
              ></div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
              <span>Total Backlog Baseline</span>
              <span className="text-slate-600 font-extrabold">
                {stats.total > 0 ? 100 : 0}%
              </span>
            </div>
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden shadow-inner">
              <div 
                className="bg-gradient-to-r from-slate-400 to-slate-600 h-full transition-all" 
                style={{ width: `${stats.total > 0 ? 100 : 0}%` }}
              ></div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
              <span>Task Completed Rate (Done)</span>
              <span className="text-emerald-600 font-extrabold">
                {stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0}%
              </span>
            </div>
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden shadow-inner">
              <div 
                className="bg-gradient-to-r from-emerald-500 to-green-600 h-full transition-all" 
                style={{ width: `${stats.total > 0 ? (stats.done / stats.total) * 100 : 0}%` }}
              ></div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 border-t border-slate-100 pt-4">
          {[
            { 
              label: "Complexity", 
              key: "complexity", 
              textColor: "text-purple-600 bg-purple-50 border-purple-100/70" 
            },
            { 
              label: "Difficulty", 
              key: "difficulty", 
              textColor: "text-indigo-600 bg-indigo-50 border-indigo-100/70" 
            },
            { 
              label: "Priority", 
              key: "priority", 
              textColor: "text-rose-600 bg-rose-50 border-rose-100/70" 
            }
          ].map((param) => (
            <div key={param.label} className="bg-slate-50/50 p-3 rounded-xl border border-slate-100 flex flex-col justify-between">
              {/* Header Label dengan Warna Unik Masing-masing */}
              <h4 className={`text-[10px] font-extrabold uppercase tracking-wider mb-2.5 py-1 px-2 rounded-md border text-center ${param.textColor}`}>
                {param.label}
              </h4>

              <div className="grid grid-cols-3 gap-1.5">
                {['Low', 'Mid', 'High'].map((level) => {
                  const count = filteredBacklogs.filter(b => b[param.key] === level).length;

                  // Penentuan warna angka dinamis berdasarkan tingkatan level
                  let levelNumberColor = "text-slate-700";
                  if (level === 'Low') levelNumberColor = "text-emerald-600";
                  if (level === 'Mid') levelNumberColor = "text-amber-600";
                  if (level === 'High') levelNumberColor = "text-rose-600";
                
                  return (
                    <div key={level} className="bg-white border border-slate-100 rounded-lg p-1.5 text-center shadow-xs">
                      <p className="text-[9px] font-bold text-slate-400 uppercase mb-0.5">{level}</p>
                      <p className={`text-sm font-black ${levelNumberColor}`}>{count}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
              
        </div>
      </div>

      {/* ================= BACKLOG LIST TABLE ================= */}
      <div className="bg-white/90 border border-slate-200/60 rounded-2xl shadow-sm overflow-hidden backdrop-blur-sm">
         <div className="px-6 py-4 border-b border-slate-100 bg-white/50 flex justify-between items-center">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
            Backlog & Event Database Table
          </h3>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-500">
                Show
              </label>

              <select
                value={rowsPerPage}
                onChange={(e) => {
                  const value =
                    e.target.value === "all"
                      ? "all"
                      : Number(e.target.value);
                
                  setRowsPerPage(value);
                  setCurrentPage(1);
                }}
                className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-semibold focus:outline-none"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value="all">All</option>
              </select>

              <span className="text-xs text-slate-500">
                entries
              </span>
            </div>

            <div className="px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-bold border border-blue-100">
              {filteredBacklogs.length} Items
            </div>
          </div>
        </div>
        
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse min-w-max">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100">
                <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider">No</th>
                <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider min-w-[350px]">Task / Event Name</th>
                <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Customer</th>
                <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Project</th>
                <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Module</th>
                <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Purpose</th>
                <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Start Date</th>
                <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider">End Date</th>
                <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider">PIC</th>
                <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-center">Complexity</th>
                <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-center">Difficulty</th>
                <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-center">Priority</th>
                <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-center">Request By</th>
                <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-center">Status</th>
                <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-center min-w-[180px]">Action</th>
                <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-center">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm font-semibold text-slate-600">
              {filteredBacklogs.length === 0 ? (
                <tr>
                  <td colSpan="16" className="p-8 text-center text-slate-400 font-medium">
                    Tidak ada data aktivitas ditemukan
                  </td>
                </tr>
              ) : (
                  paginatedBacklogs.map((row, index) => {
                  const canManage =
                    userRole === "superior" ||
                    row.pic?.toLowerCase() === userUsername?.toLowerCase();

                    const isDone = row.status === "Done";
                
                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-slate-50/60 transition-colors"
                    >
                      <td className="p-4 text-center font-bold text-slate-700">
                        {rowsPerPage === "all"
                          ? index + 1
                          : startIndex + index + 1}
                      </td>

                      <td className="p-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          {row.isEvent && (
                            <span className="bg-rose-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded">
                              EVENT
                            </span>
                          )}

                          <span className="font-bold text-slate-800">
                            {row.taskName}
                          </span>
                        </div>
                      </td>
                          
                      <td className="p-4 whitespace-nowrap">
                        {row.customer || "-"}
                      </td>
                          
                      <td className="p-4 whitespace-nowrap">
                        {row.project || "-"}
                      </td>
                          
                      <td className="p-4 whitespace-nowrap">
                        {row.module || "-"}
                      </td>
                          
                      <td className="p-4 whitespace-nowrap">
                        {row.purpose || "-"}
                      </td>
                          
                      <td className="p-4 whitespace-nowrap">
                        {row.startDate || "-"}
                      </td>
                          
                      <td className="p-4 whitespace-nowrap">
                        {row.endDate || "-"}
                      </td>
                          
                      <td className="p-4">
                        <span className="px-2.5 py-1 bg-slate-100 rounded-xl text-slate-700 capitalize font-bold text-xs">
                          {row.pic || "System/All"}
                        </span>
                      </td>
                          
                      <td className="p-4 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${getBadgeStyle(
                            row.complexity
                          )}`}
                        >
                          {row.complexity}
                        </span>
                      </td>
                          
                      <td className="p-4 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${getBadgeStyle(
                            row.difficulty
                          )}`}
                        >
                          {row.difficulty}
                        </span>
                      </td>
                          
                      <td className="p-4 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${getBadgeStyle(
                            row.priority
                          )}`}
                        >
                          {row.priority}
                        </span>
                      </td>
                          
                      <td className="p-4 text-center">
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-violet-50 text-violet-600 border border-violet-200">
                          {row.requestBy || "-"}
                        </span>
                      </td>
                          
                      <td className="p-4 text-center">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                            row.status === "Done"
                              ? "bg-green-50 text-green-600 border border-green-200"
                              : row.status === "Open"
                              ? "bg-blue-50 text-blue-600 border border-blue-200"
                              : row.status === "Postpone"
                              ? "bg-amber-50 text-amber-600 border border-amber-200"
                              : "bg-rose-50 text-rose-600 border border-rose-200"
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                        
                      <td className="p-4 text-center">

                        {row.isEvent ? (
                        
                          row.status !== "Done" && (
                            <div className="flex justify-center">
                              <button
                                onClick={() => handleUpdateStatus(
                                  row.id,
                                  row.status,
                                  "Done"
                                )}
                                className="bg-green-600 text-white text-[10px] px-2 py-1 rounded font-bold hover:bg-green-700 cursor-pointer"
                              >
                                Done
                              </button>
                            </div>
                          )
                                
                        ) : (
                        
                          row.status !== "Done" && (
                            <div className="flex flex-wrap gap-1 justify-center">
                            
                              <button
                                onClick={() => handleUpdateStatus(
                                  row.id,
                                  row.status,
                                  "Open"
                                )}
                                className="bg-blue-600 text-white text-[10px] px-2 py-1 rounded font-bold hover:bg-blue-700 cursor-pointer"
                              >
                                Open
                              </button>
                                
                              <button
                                onClick={() => handleUpdateStatus(
                                  row.id,
                                  row.status,
                                  "Done"
                                )}
                                className="bg-green-600 text-white text-[10px] px-2 py-1 rounded font-bold hover:bg-green-700 cursor-pointer"
                              >
                                Done
                              </button>
                                
                              <button
                                onClick={() => handleUpdateStatus(
                                  row.id,
                                  row.status,
                                  "Postpone"
                                )}
                                className="bg-amber-500 text-white text-[10px] px-2 py-1 rounded font-bold hover:bg-amber-600 cursor-pointer"
                              >
                                Postpone
                              </button>
                                
                              <button
                                onClick={() => handleUpdateStatus(
                                  row.id,
                                  row.status,
                                  "Reject"
                                )}
                                className="bg-rose-600 text-white text-[10px] px-2 py-1 rounded font-bold hover:bg-rose-700 cursor-pointer"
                              >
                                Reject
                              </button>     
                            </div>
                          )      
                        )}
                      </td>
                      <td className="p-4 text-center">
                        {canManage && (
                          <div className="flex gap-2 justify-center text-sm">
                            <button
                              onClick={() => handleEditClick(row)}
                              className="text-slate-400 hover:text-blue-600 cursor-pointer"
                              title="Edit"
                            >
                              ✏️
                            </button>
                        
                            <button
                              onClick={() =>
                                handleDeleteClick(
                                  row.id || row.backlogCode || row.backlog_code
                                )
                              }
                              className="text-slate-400 hover:text-rose-600 cursor-pointer"
                              title="Delete"
                            >
                              🗑️
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {rowsPerPage !== "all" && totalPages > 1 && (
            <div className="flex justify-between items-center px-6 py-4 border-t border-slate-100 bg-white">
              <div className="text-sm text-slate-500">
                Showing {startIndex + 1} -{" "}
                {Math.min(startIndex + rowsPerPage, filteredBacklogs.length)} of{" "}
                {filteredBacklogs.length} entries
              </div>

              <div className="flex gap-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => prev - 1)}
                  className={`px-3 py-1 rounded-lg text-sm font-semibold ${
                    currentPage === 1
                      ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                      : "bg-blue-500 text-white hover:bg-blue-600"
                  }`}
                >
                  Prev
                </button>

                {Array.from({ length: totalPages }, (_, i) => (
                  <button
                    key={i + 1}
                    onClick={() => setCurrentPage(i + 1)}
                    className={`px-3 py-1 rounded-lg text-sm font-semibold ${
                      currentPage === i + 1
                        ? "bg-blue-500 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}

                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => prev + 1)}
                  className={`px-3 py-1 rounded-lg text-sm font-semibold ${
                    currentPage === totalPages
                      ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                      : "bg-blue-500 text-white hover:bg-blue-600"
                  }`}
                >
                  Next
                </button>
              </div>
            </div>
          )}
      </div>

      {/* ================= MODAL FORM OVERLAY (ADD & EDIT) ================= */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-3xl w-full p-6 space-y-5 my-8">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-xl text-slate-800">
                {modalType === "event"
                  ? "Event Calendar"
                  : isEditing
                    ? "Edit Task"
                    : "Add New Task"}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold text-xl cursor-pointer">✕</button>
            </div>
            
            <form onSubmit={handleSaveBacklog} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Nama Kegiatan / Tugas
              </label>

              <input
                type="text"
                name="taskName"
                required
                value={formData.taskName}
                onChange={handleInputChange}
                placeholder="e.g., Implementasi Perhitungan Metode SAW"
                className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-sm rounded-xl px-4 py-2.5 font-semibold focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Purpose
              </label>

              <select
                name="purpose"
                value={formData.purpose}
                onChange={handleInputChange}
                className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-sm rounded-xl px-3 py-2.5 font-semibold focus:outline-none"
              >
                <option value="">Select Purpose</option>

                {modalType === "event" ? (
                  <>
                    <option value="holiday">Holiday</option>
                    <option value="wfh">WFH</option>
                    <option value="meeting">Meeting</option>
                    <option value="visit">Visit</option>
                  </>
                ) : (
                  <>
                    <option value="development">Development</option>
                    <option value="deployment">Deployment</option>
                    <option value="bugs">Bug Fix</option>
                    <option value="enhancement">Enhancement</option>
                    <option value="support">Support</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="research">Research</option>
                    <option value="request">Request</option>
                    <option value="data">Data</option>
                    <option value="document">Document</option>
                  </>
                )}
              </select>
            </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    PIC Assignment
                  </label>
                                
                  <input
                    type="text"
                    value={userName}
                    disabled
                    className="w-full bg-slate-100 border border-slate-200 text-slate-800 text-sm rounded-xl px-3 py-2.5 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Start Date</label>
                  <input type="date" name="startDate" required value={formData.startDate} onChange={handleInputChange} className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-sm rounded-xl px-3 py-2.5 font-semibold focus:outline-none" /> 
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">End Date</label>
                  <input type="date" name="endDate" required value={formData.endDate} onChange={handleInputChange} className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-sm rounded-xl px-3 py-2.5 font-semibold focus:outline-none" />
                </div>
              </div>

              {modalType !== "event" && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 border-t border-slate-100 pt-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Customer / Target</label>
                    <Select
                      placeholder="Cari Customer..."
                      isSearchable
                      menuPortalTarget={document.body}
                      menuPosition="fixed"
                      styles={{
                        menuPortal: (base) => ({
                          ...base,
                          zIndex: 9999
                        })
                      }}
                      options={customersDB.map(c => ({
                        value: c.id,
                        label: c.company_alias
                      }))}
                      value={
                        selectedCustomerId
                          ? {
                              value: Number(selectedCustomerId),
                              label:
                                customersDB.find(
                                  c => c.id === Number(selectedCustomerId)
                                )?.company_alias || ""
                            }
                          : null
                      }
                      onChange={(selected) => {
                        setSelectedCustomerId(selected?.value || "");
                        setSelectedProjectId("");
                      
                        const selectedCustomer = customersDB.find(
                          c => c.id === selected?.value
                        );
                        
                        setFormData({
                          ...formData,
                          customer: selectedCustomer?.company_alias || "",
                          project: "",
                          module: ""
                        });
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Project</label>
                    <Select
                      placeholder="Cari Project..."
                      isSearchable
                      isDisabled={!selectedCustomerId}
                      options={filteredProjects.map(project => ({
                        value: project.id,
                        label: project.project_alias
                      }))}
                      value={
                        filteredProjects.find(
                          p => p.id === Number(selectedProjectId)
                        )
                          ? {
                              value: Number(selectedProjectId),
                              label: filteredProjects.find(
                                p => p.id === Number(selectedProjectId)
                              ).project_alias
                            }
                          : null
                      }
                      onChange={(selected) => {
                        setSelectedProjectId(selected?.value || "");
                      
                        const selectedProject = projectsDB.find(
                          p => p.id === selected?.value
                        );
                        
                        setFormData({
                          ...formData,
                          project: selectedProject?.project_alias || "",
                          module: ""
                        });
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Module</label>
                    <Select
                      placeholder="Cari Module..."
                      isSearchable
                      isDisabled={!selectedProjectId}
                      options={filteredModules.map(mod => ({
                        value: mod.module_name,
                        label:
                          mod.module_folder === "folder"
                            ? `📁 ${mod.module_name}`
                            : `${"    ".repeat(mod.level)}↳ ${mod.module_name}`,
                        isDisabled: mod.module_folder === "folder"
                        }))}
                      value={
                        formData.module
                          ? {
                              value: formData.module,
                              label: formData.module
                            }
                          : null
                      }
                      onChange={(selected) =>
                        setFormData({
                          ...formData,
                          module: selected?.value || ""
                        })
                      }
                    />
                  </div>
                </div>
              )}

              {modalType === "event"  && userRole === "superior" && (
                <div className="bg-amber-50 p-4 rounded-xl border border-amber-100">
                  <label className="block text-xs font-bold text-amber-700 uppercase tracking-wider mb-1.5">
                    Target Visibilitas Event
                  </label>
                  <select 
                    name="visibility" 
                    value={formData.visibility} 
                    onChange={handleInputChange} 
                    className="w-full bg-white border border-amber-200 text-slate-800 text-sm rounded-xl px-3 py-2.5 font-semibold focus:outline-none"
                  >
                    <option value="all">Seluruh Anggota (Event Nasional)</option>
                    {usersDB.map(user => (
                      <option key={user.id} value={user.username.toLowerCase()}>
                        Khusus {user.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {modalType !== "event" && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50/50 p-4 rounded-xl border border-slate-100">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Request By</label>
                  <select 
                    name="requestBy" 
                    value={formData.requestBy || ""} 
                    onChange={handleInputChange} 
                    className="w-full bg-white border border-slate-200 text-slate-800 text-sm rounded-xl px-2 py-2 font-semibold focus:outline-none shadow-sm"
                  >
                    <option value="Myself">Myself</option>
                    <option value="Client">Client</option>
                    {formData.requestBy && 
                     formData.requestBy !== "Myself" && 
                     formData.requestBy !== "Client" && 
                     !usersDB.some(u => u.username?.toLowerCase() === formData.requestBy?.toLowerCase() || u.name?.toLowerCase() === formData.requestBy?.toLowerCase()) && (
                       <option value={formData.requestBy}>{formData.requestBy}</option>
                    )}

                    {/* Render list dari user ber-role superior */}
                    {usersDB
                      .filter(u => u.role?.toLowerCase() === "superior")
                      .map(u => {
                        const isSavedAsName = (item) => item.requestBy === u.name || item.request_by === u.name;
                        const optionValue = u.username ? u.username.toLowerCase() : u.name;
                      
                        return (
                          <option key={u.id} value={optionValue}>
                            {u.name}
                          </option>
                        );
                      })
                    }
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Complexity</label>
                  <select name="complexity" value={formData.complexity} onChange={handleInputChange} className="w-full bg-white border border-slate-200 text-slate-800 text-sm rounded-xl px-2 py-2 font-semibold focus:outline-none shadow-sm">
                    <option value="Low">Low</option>
                    <option value="Mid">Mid</option>
                    <option value="High">High</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Difficulty</label>
                  <select name="difficulty" value={formData.difficulty} onChange={handleInputChange} className="w-full bg-white border border-slate-200 text-slate-800 text-sm rounded-xl px-2 py-2 font-semibold focus:outline-none shadow-sm">
                    <option value="Low">Low</option>
                    <option value="Mid">Mid</option>
                    <option value="High">High</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Priority</label>
                  <select name="priority" value={formData.priority} onChange={handleInputChange} className="w-full bg-white border border-slate-200 text-slate-800 text-sm rounded-xl px-2 py-2 font-semibold focus:outline-none shadow-sm">
                    <option value="Low">Low</option>
                    <option value="Mid">Mid</option>
                    <option value="High">High</option>
                  </select>
                </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 mt-6">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-sm font-bold transition-all cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition-all shadow-md shadow-blue-500/20 cursor-pointer">
                  Simpan Data
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= 🚨 FLOATING CONFIRMATION MODAL ================= */}
      {confirmModal.show && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[110] p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="text-center">
              <span className="text-3xl">⚠️</span>
              <h3 className="font-bold text-base text-slate-800 mt-2">Konfirmasi Aksi</h3>
              <p className="text-xs text-slate-500 font-medium mt-2 leading-relaxed">{confirmModal.message}</p>
            </div>
            <div className="flex justify-end space-x-2 pt-4 mt-4 border-t border-slate-100">
              <button 
                type="button" 
                onClick={() => setConfirmModal({ show: false, message: "", onConfirm: null })} 
                className="px-4 py-2 text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold cursor-pointer transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmModal.onConfirm}
                className="px-4 py-2 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-sm cursor-pointer transition-colors"
              >
                Ya, Lanjutkan
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default DashboardHome;