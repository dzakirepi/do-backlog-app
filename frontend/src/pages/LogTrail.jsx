import React, { useState, useEffect } from 'react';

const LogTrail = () => {
  const [logs, setLogs] = useState([]);
  const [filterAction, setFilterAction] = useState('ALL');
  const [filterUser, setFilterUser] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Mengambil data role dan username dari localStorage
  const role = localStorage.getItem('role') || 'programmer';
  const username = localStorage.getItem('name') || '';

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const response = await fetch('http://localhost:2310/api/logs');
      const result = await response.json();
      
      // Mengambil array dari result.data sesuai return dari Go
      if (result.success && Array.isArray(result.data)) {
        setLogs(result.data);
      } else if (Array.isArray(result)) {
        setLogs(result);
      }
    } catch (error) {
      console.error("Gagal mengambil data log:", error);
    }
  };

  // Helper untuk format tampilan created_at ke format lokal yang rapi
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return isNaN(date.getTime()) ? dateString : date.toLocaleString('id-ID', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  // Logika Filter
  const filteredLogs = logs.filter(log => {
    // 1. Jika role programmer, wajib hanya log miliknya sendiri
    if (role.toLowerCase() === 'programmer' && username && log.user !== username) {
      return false;
    }

    // 2. Filter berdasarkan Action
    if (filterAction !== 'ALL' && log.action !== filterAction) {
      return false;
    }

    // 3. Filter berdasarkan User (khusus superior)
    if (filterUser !== 'ALL' && log.user !== filterUser) {
      return false;
    }

    // 4. Filter berdasarkan Rentang Tanggal (menggunakan created_at)
    if (startDate || endDate) {
      const logDate = log.created_at ? log.created_at.split('T')[0] : '';
      if (startDate && logDate < startDate) return false;
      if (endDate && logDate > endDate) return false;
    }

    return true;
  });

  // Dapatkan daftar unique user untuk dropdown filter (khusus superior)
  const uniqueUsers = [...new Set(logs.map(log => log.user))];

  const getBadgeColor = (action) => {
    switch (action) {
      case 'CREATE': return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'UPDATE': return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'DELETE': return 'bg-rose-100 text-rose-800 border-rose-300';
      case 'LOGIN':  return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'LOGOUT': return 'bg-slate-100 text-slate-800 border-slate-300';
      default:       return 'bg-purple-100 text-purple-800 border-purple-300';
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER & FILTER */}
      <div className="flex flex-col gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Audit Log Trail</h2>
            <p className="text-sm text-slate-500">
              Role terdeteksi: <span className="font-semibold text-blue-600 uppercase">{role}</span> — {
                role.toLowerCase() === 'programmer' 
                  ? 'Menampilkan riwayat aktivitas Anda pada sistem.' 
                  : 'Menampilkan seluruh rekam jejak aktivitas pengguna.'
              }
            </p>
          </div>
        </div>

        {/* BARIS 4 FILTER (Aksi, User, Start Date, End Date) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
          {/* 1. Filter Action */}
          <select 
            value={filterAction} 
            onChange={(e) => setFilterAction(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">Semua Action</option>
            <option value="LOGIN">LOGIN</option>
            <option value="LOGOUT">LOGOUT</option>
            <option value="CREATE">CREATE</option>
            <option value="UPDATE">UPDATE</option>
            <option value="DELETE">DELETE</option>
          </select>

          {/* 2. Filter User (Otomatis muncul jika role BUKAN programmer) */}
          {role.toLowerCase() !== 'programmer' && (
            <select 
              value={filterUser} 
              onChange={(e) => setFilterUser(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">Semua User</option>
              {uniqueUsers.map((u, idx) => (
                <option key={idx} value={u}>{u}</option>
              ))}
            </select>
          )}

          {/* 3. Start Date */}
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl">
            <span className="text-xs text-slate-400 font-medium whitespace-nowrap">Dari:</span>
            <input 
              type="date" 
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-transparent text-sm font-medium focus:outline-none w-full text-slate-700"
            />
          </div>

          {/* 4. End Date */}
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl">
            <span className="text-xs text-slate-400 font-medium whitespace-nowrap">Sampai:</span>
            <input 
              type="date" 
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-transparent text-sm font-medium focus:outline-none w-full text-slate-700"
            />
          </div>
        </div>
      </div>

      {/* TABEL LOG */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-xs">
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">Action</th>
                <th className="px-6 py-4">Module</th>
                <th className="px-6 py-4">Details</th>
                <th className="px-6 py-4">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-slate-400">
                    Belum ada catatan aktivitas yang ditemukan.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log, index) => (
                  <tr key={log.id || index} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4 font-bold text-slate-800 whitespace-nowrap">{log.user}</td>
                    <td className="px-6 py-4 font-medium text-slate-500 whitespace-nowrap uppercase text-xs">{log.role}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2.5 py-1 text-xs font-black rounded-lg border ${getBadgeColor(log.action)}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-700 whitespace-nowrap">{log.module}</td>
                    <td className="px-6 py-4 text-slate-600">{log.details}</td>
                    <td className="px-6 py-4 font-medium text-slate-600 whitespace-nowrap">{formatDate(log.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default LogTrail;