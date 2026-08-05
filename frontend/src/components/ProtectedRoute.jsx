import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

const ProtectedRoute = () => {
  // Cek token atau session pengguna
  const token = localStorage.getItem('token');

  // Jika TIDAK ADA token, cegah akses & langsung tendang ke /login
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // Jika ADA token, izinkan masuk ke halaman yang dituju
  return <Outlet />;
};

export default ProtectedRoute;