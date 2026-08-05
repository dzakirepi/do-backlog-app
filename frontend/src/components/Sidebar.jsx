import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import logoDoit from '../assets/doit.png'; 

const Sidebar = ({ isOpen }) => {
  const navigate = useNavigate();
  const location = useLocation();
  
  // State untuk mengatur apakah sidebar sedang mengecil atau melebar
  const [isCollapsed, setIsCollapsed] = useState(false);
  
  const userRole = (localStorage.getItem('role') || 'programmer').toLowerCase();

  const allMenuItems = [
    { name: "Dashboard", icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6", path: "/dashboard", role_id: "superior" },
    { name: "Dashboard", icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6", path: "/dashboard", role_id: "programmer" },
    { name: "Data Master", icon: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z", path: "/master-data", role_id: "superior" },
    { name: "Data Master", icon: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z", path: "/master-data", role_id: "programmer" },
    { name: "User Management", icon: "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z", path: "/users", role_id: "superior" },
    { name: "User Management", icon: "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z", path: "/users", role_id: "programmer" },
    { name: "Report", icon: "M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z", path: "/report", role_id: "superior" },
    { name: "Log Trail", icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z", path: "/logs", role_id: "superior" },
    { name: "Log Trail", icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z", path: "/logs", role_id: "programmer" }
  ];

  const allowedMenus = allMenuItems.filter(menu => menu.role_id === userRole);

  // FUNGSI LOGOUT DENGAN PENCATATAN AUDIT LOG
  const handleLogout = async () => {
    // 1. Ambil identitas user dari localStorage SEBELUM dibersihkan
    const username = localStorage.getItem("name") || localStorage.getItem("username") || "Unknown";
    const role = localStorage.getItem("role") || "User";

    try {
      // 2. Kirim request catat LOGOUT ke Backend Go
      await fetch('http://localhost:2310/api/logs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user: username,
          role: role,
          action: 'LOGOUT',
          module: 'Authentication',
          details: `User ${username} telah keluar dari sistem`
        }),
      });
    } catch (error) {
      console.error("Gagal mencatat log logout:", error);
    } finally {
      // 3. Bersihkan localStorage & Arahkan ke Halaman Login
      localStorage.removeItem("role");
      localStorage.removeItem("name");
      localStorage.removeItem("username");
      localStorage.removeItem("token"); 

      navigate("/login");
    }
  };

  return (
    <aside 
      className={`fixed inset-y-0 left-0 z-30 bg-white text-slate-700 border-r border-slate-200 transition-all duration-300 transform lg:translate-x-0 lg:static lg:inset-auto ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      } ${isCollapsed ? 'w-20' : 'w-64'}`}
    >
      {/* Header Logo & Sistem Title */}
      <div className={`h-16 flex items-center border-b border-slate-100 bg-white transition-all duration-300 ${
        isCollapsed ? 'justify-center px-2' : 'px-4'
      }`}>
        <img 
          src={logoDoit} 
          alt="DOIT Logo"  
          className="h-7 w-auto object-contain flex-shrink-0" 
        />
        {!isCollapsed && (
          <div className="ml-2.5 pl-2.5 border-l border-slate-300 py-1 origin-left transition-all duration-200">
            <span className="text-[11px] font-bold text-blue-600 tracking-tight block uppercase leading-none">
              Backlog System
            </span>
            <span className="text-[10px] font-extrabold text-slate-400 block tracking-widest mt-0.5">
              DOIT
            </span>
          </div>
        )}
      </div>

      {/* Navigasi Menu */}
      <nav className="p-2.5 space-y-0.5 h-[calc(100vh-12rem)] overflow-y-auto custom-scrollbar">
        {!isCollapsed && (
          <p className="px-3 text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 mt-1 whitespace-nowrap">
          </p>
        )}
        
        {allowedMenus.map((menu, index) => {
          const isActive = location.pathname === menu.path;
          return (
            <button
              key={`${menu.name}-${index}`}
              type="button"
              onClick={() => navigate(menu.path)}
              title={isCollapsed ? menu.name : ""}
              className={`w-full flex items-center transition-all duration-150 group cursor-pointer ${
                isCollapsed ? 'justify-center py-3 px-0' : 'gap-3 px-3 py-2 text-xs'
              } font-bold uppercase tracking-wider ${
                isActive 
                  ? 'bg-red-50/60 text-blue-600 border-l-4 border-blue-600 rounded-r-xl' 
                  : 'hover:bg-slate-50 text-slate-500 hover:text-slate-800 border-l-4 border-transparent'
              }`}
            >
              <svg 
                className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'}`} 
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d={menu.icon} />
              </svg>
              {!isCollapsed && <span className="truncate whitespace-nowrap">{menu.name}</span>}
            </button>
          );
        })}
      </nav>

      {/* Footer Area: Collapse & Logout */}
      <div className="absolute bottom-0 inset-x-0 p-3 border-t border-slate-100 bg-slate-50/50 flex flex-col gap-1.5">
        
        {/* Tombol Collapse */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          type="button"
          className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-white hover:bg-slate-100 text-slate-600 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all duration-200 border border-slate-200 shadow-sm cursor-pointer"
        >
          <svg 
            className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-300 ${isCollapsed ? 'rotate-180' : ''}`} 
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M11 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          {!isCollapsed && <span>Collapse</span>}
        </button>

        {/* Tombol Logout */}
        <button
          onClick={handleLogout}
          type="button"
          title={isCollapsed ? "Keluar Sistem" : ""}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all duration-200 border border-red-200 shadow-sm cursor-pointer"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          {!isCollapsed && <span>Keluar</span>}
        </button>

      </div>
    </aside>
  );
};

export default Sidebar;