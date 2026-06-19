import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import DashboardLayout from './pages/DashboardLayout';
import DashboardHome from './pages/DashboardHome';
import MasterData from './pages/MasterData';
import Report from './pages/Report';
import UserManagement from './pages/UserManagement';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Jalur Publik */}
        <Route path="/login" element={<Login />} />
        
        {/* Jalur Terproteksi menggunakan DashboardLayout */}
        <Route path="/" element={<DashboardLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardHome />} />
          
          {/* ✅ DISELARASKAN: Mengikuti path yang ada di dalam Sidebar.jsx */}
          <Route path="master-data" element={<MasterData />} />
          <Route path="users" element={<UserManagement />} />
          
          {/* Jalur tambahan lain yang ada di Sidebar (bisa Anda buatkan komponennya nanti) */}
          <Route path="ide-saran" element={<div>Halaman Ide & Saran</div>} />
          <Route path="report" element={<Report />} />
          <Route path="logs" element={<div>Halaman Log Trail</div>} />
        </Route>

        {/* Jika mengetik alamat ngawur, kembalikan ke login */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;