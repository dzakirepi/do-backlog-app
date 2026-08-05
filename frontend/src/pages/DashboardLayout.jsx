import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar'; 
import useAutoLogout from "../hooks/useAutoLogout";

const DashboardLayout = () => {
  // ⏳ Pemicu Auto Logout 20 Menit
  useAutoLogout(20);
  
  const [isCollapsed, setIsCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  
  const currentName = localStorage.getItem('name') || 'User';

  // 🎯 Map untuk Judul Halaman Dinamis
  const pageTitles = {
    '/dashboard': 'Dashboard Backlog',
    '/master-data': 'Master Data Management',
    '/users': 'User Management',
    '/ide-saran': 'Ide & Saran Feedback',
    '/report': 'Laporan Performance',
    '/logs': 'System Log Trail'
  };

  const currentTitle = pageTitles[location.pathname] || 'System Monitoring';

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      console.log("Sesi tidak ditemukan atau kedaluwarsa. Mengalihkan ke login...");
      navigate('/login', { replace: true });
    }
  }, [location.pathname, navigate]);

  return (
    <div className="h-screen w-screen bg-slate-50 font-sans antialiased flex text-slate-800 overflow-hidden">
      
      {/* SIDEBAR */}
      <Sidebar isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} />

      {/* AREA KANAN */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-slate-50">
        
        {/* 🛠️ HEADER ATAS */}
        <header className="h-20 bg-white border-b border-slate-200 px-6 sm:px-14 flex items-center justify-between flex-shrink-0 shadow-sm z-10">
          <div className="flex items-center gap-5">
            
            {/* Tombol Hamburger */}
            <button 
              onClick={() => setIsCollapsed(!isCollapsed)}
              type="button" 
              className="p-2 hover:bg-slate-100 rounded-xl text-slate-500 hover:text-slate-700 transition-colors cursor-pointer"
            >
              <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            
            {/* 🌟 JUDUL SISTEM DINAMIS */}
            <div className="flex items-center">
              <span className="text-base sm:text-lg md:text-xl lg:text-2xl font-black text-slate-800 tracking-tight">
                {currentTitle}
              </span>
            </div>
          </div>

          {/* AREA PROFIL KANAN */}
          <div className="flex items-center gap-5">
            <div className="flex flex-col items-end hidden md:flex">
              <span className="text-sm md:text-base font-black text-slate-900">
                Halo, {currentName.charAt(0).toUpperCase() + currentName.slice(1)}!
              </span>
              <span className="text-xs text-emerald-600 font-bold flex items-center gap-1.5 mt-0.5">
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span> Active
              </span>
            </div>
            
            {/* Garis Pembatas Vertikal */}
            <div className="h-10 w-px bg-slate-200 hidden md:block"></div>
            
            {/* Avatar Profil */}
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center text-lg font-black shadow-md shadow-blue-600/20 uppercase">
              {currentName.charAt(0)}
            </div>
          </div>
        </header>

        {/* AREA DATA DINAMIS */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto p-6 md:p-8">
          <Outlet />
        </main>

      </div>
    </div>
  );
};

export default DashboardLayout;