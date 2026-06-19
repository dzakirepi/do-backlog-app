import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const response = await fetch('http://localhost:2310/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('role', data.role);
        localStorage.setItem('name', username); 
        navigate('/dashboard'); 
      } else {
        setError(data.error || 'Username atau password salah');
      }
    } catch (err) {
      setError('Gagal terhubung ke server backend');
    }
  };

  return (
    <div 
      className="min-h-screen w-full flex items-center justify-center bg-slate-100 bg-cover bg-center bg-no-repeat px-4 antialiased selection:bg-blue-500/10 relative overflow-hidden font-sans"
      style={{ backgroundImage: "url('/download.jpg')" }}
    >
      {/* Overlay Putih Super Tipis */}
      <div className="absolute inset-0 bg-white/15 pointer-events-none" />

      {/* Card Login Modern (Glassmorphism Effect) */}
      <div className="max-w-md w-full bg-white/85 backdrop-blur-md border border-white/60 p-8 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.04)] relative overflow-hidden z-10">
        
        {/* Header Section */}
        <div className="text-center mb-6 relative z-10">
          {/* Judul Utama */}
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Selamat Datang <span className="inline-block animate-bounce origin-bottom text-xl">👋</span>
          </h2>
          
          {/* Subtitle Instansi */}
          <p className="text-slate-500 text-xs mt-2 max-w-xs mx-auto leading-relaxed font-medium">
            Sistem Monitoring Kinerja Programmer <br />
            <span className="text-blue-600 font-bold tracking-wide uppercase text-[10px]">PT Digital Optima Integra</span>
          </p>
        </div>

        {/* Notifikasi Eror Versi Terang */}
        {error && (
          <div className="mb-5 p-3.5 bg-blue-50 border border-blue-100 text-blue-600 rounded-xl text-xs font-medium text-center tracking-wide backdrop-blur-sm">
            {error}
          </div>
        )}

        {/* Form Input */}
        <form onSubmit={handleLogin} className="space-y-5 relative z-10">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-widest">
              Username
            </label>
            <input 
              type="text" 
              required 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-white/90 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all duration-200 shadow-sm" 
              placeholder="Masukkan nama pengguna" 
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-widest">
              Password
            </label>
            <input 
              type="password" 
              required 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white/90 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all duration-200 shadow-sm" 
              placeholder="••••••••" 
            />
          </div>

          {/* Tombol Submit Biru Premium */}
          <button 
            type="submit" 
            className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold rounded-xl text-sm transition-all duration-200 shadow-md shadow-blue-600/10 active:scale-[0.99] mt-2 cursor-pointer"
          >
            Masuk ke Sistem
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;