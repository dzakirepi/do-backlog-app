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
    // PERUBAHAN UTAMA: Menggunakan gradasi warna Full Biru Langit cerah ke Biru Royal (Sky - Cyan - Blue)
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-tr from-sky-400 via-cyan-200 to-blue-500 px-4 antialiased selection:bg-blue-500/10 relative overflow-hidden font-sans">
      
      {/* Ornamen Cahaya Ambient Biru untuk efek kedalaman (Mesh Effect) */}
      <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] rounded-full bg-white/30 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-sky-300/40 blur-[120px] pointer-events-none" />

      {/* Card Login Modern (Glassmorphism Putih Bersih) */}
      <div className="max-w-md w-full bg-white/85 backdrop-blur-xl border border-white/60 p-8 rounded-2xl shadow-[0_20px_50px_rgba(14,165,233,0.15)] relative overflow-hidden z-10">
        
        {/* Header Section */}
        <div className="text-center mb-6 relative z-10">
          {/* Judul Utama */}
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Selamat Datang <span className="inline-block animate-bounce origin-bottom text-xl">👋</span>
          </h2>
          
          {/* Subtitle Instansi */}
          <p className="text-slate-600 text-xs mt-2 max-w-xs mx-auto leading-relaxed font-semibold">
            Sistem Monitoring Kinerja Programmer <br />
            <span className="text-blue-600 font-black tracking-wide uppercase text-[10px]">PT Digital Optima Integra</span>
          </p>
        </div>

        {/* Notifikasi Eror */}
        {error && (
          <div className="mb-5 p-3.5 bg-red-50 border border-red-100 text-red-600 rounded-xl text-xs font-medium text-center tracking-wide backdrop-blur-sm">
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
              className="w-full bg-white border border-slate-200/80 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all duration-200 shadow-sm" 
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
              className="w-full bg-white border border-slate-200/80 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all duration-200 shadow-sm" 
              placeholder="••••••••" 
            />
          </div>

          {/* Tombol Submit Biru Premium */}
          <button 
            type="submit" 
            className="w-full py-3.5 bg-gradient-to-r from-sky-400 to-blue-500 hover:from-sky-500 hover:to-blue-600 text-white font-semibold rounded-xl text-sm transition-all duration-200 shadow-lg shadow-sky-400/20 active:scale-[0.99] mt-2 cursor-pointer"
          >
            Masuk ke Sistem
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;