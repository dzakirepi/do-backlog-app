import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

const useAutoLogout = (timeoutInMinutes = 20) => {
  const navigate = useNavigate();
  const timerRef = useRef(null);

  // Konversi menit ke milidetik (20 menit = 1.200.000 ms)
  const TIMEOUT_MS = timeoutInMinutes * 60 * 1000;

  const handleLogout = () => {
    // 1. Bersihkan seluruh session
    localStorage.clear();

    // 2. Arahkan ke halaman login
    navigate("/login", { replace: true });
  };

  const resetTimer = () => {
    // Reset timer setiap kali ada aktivitas user
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(handleLogout, TIMEOUT_MS);
  };

  useEffect(() => {
    // Hanya jalankan listener jika user sedang dalam kondisi Login
    const isAuthenticated = localStorage.getItem("role") || localStorage.getItem("username");
    if (!isAuthenticated) return;

    // Daftar aktivitas user yang akan memicu reset timer
    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];

    // Pasang listener & jalankan timer pertama kali
    events.forEach((event) => window.addEventListener(event, resetTimer));
    resetTimer();

    // Cleanup listener & timer saat komponen di-unmount / logout
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      events.forEach((event) => window.removeEventListener(event, resetTimer));
    };
  }, [navigate]);
};

export default useAutoLogout;