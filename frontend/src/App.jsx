import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import DashboardLayout from './pages/DashboardLayout';
import DashboardHome from './pages/DashboardHome';
import MasterData from './pages/MasterData';
import Report from './pages/Report';
import UserManagement from './pages/UserManagement';
import LogTrail from './pages/LogTrail';

// 1. Import ProtectedRoute
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Jalur Publik */}
        <Route path="/login" element={<Login />} />
        
        {/* 🔒 JALUR TERPROTEKSI TOTAL */}
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<DashboardLayout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardHome />} />
            <Route path="master-data" element={<MasterData />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="ide-saran" element={<div>Halaman Ide & Saran</div>} />
            <Route path="report" element={<Report />} />
            <Route path="logs" element={<LogTrail />} />
          </Route>
        </Route>

        {/* Jika mengetik alamat ngawur, kembalikan ke login */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;