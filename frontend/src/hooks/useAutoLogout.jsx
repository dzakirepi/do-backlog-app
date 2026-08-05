import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

const useAutoLogout = (timeoutInMinutes = 20) => {
  const navigate = useNavigate();
  const timerRef = useRef(null);

  // Konversi menit ke milidetik (20 menit = 1.200.000 ms)
  const TIMEOUT_MS = timeoutInMinutes * 60 * 1000;

  const handleLogout = async () => {
    // 1. Ambil identitas user dari localStorage SEBELUM dibersihkan
    const username = localStorage.getItem("name") || localStorage.getItem("username") || "Unknown";
    const role = localStorage.getItem("role") || "User";

    try {
      // 2. Kirim request catat log LOGOUT ke Backend Go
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
          details: `User ${username} otomatis logout karena tidak ada aktivitas selama ${timeoutInMinutes} menit`
        }),
      });
    } catch (error) {
      console.error("Gagal mencatat log auto-logout:", error);
    } finally {
      // 3. Bersihkan seluruh session
      localStorage.clear();

      // 4. Arahkan ke halaman login
      navigate("/login", { replace: true });
    }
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