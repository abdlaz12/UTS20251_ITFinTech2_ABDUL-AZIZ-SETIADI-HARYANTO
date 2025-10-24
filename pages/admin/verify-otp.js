// pages/admin/verify-otp.js
'use client';
import { useState } from 'react';
import { useRouter } from 'next/router';

export default function VerifyOtp() {
  const router = useRouter();
  const { email } = router.query; // Kita sudah punya email dari URL
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!email) {
      setError('Email not found in URL. Please go back to login.');
      setLoading(false);
      return;
    }

    try {
      // --- PERUBAHAN BESAR DI SINI ---
      // 1. Hapus 'fetch' ke /api/auth/get-user. Tidak perlu.
      // 2. Kirim 'email' langsung ke verify-otp, sesuai backend kita.
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: email, // Kirim email yang kita dapat dari URL
          otp: otp 
        }),
      });
      // --- AKHIR PERUBAHAN ---

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || 'OTP verification failed');
        setLoading(false);
        return;
      }

      // OTP berhasil, lanjut ke generate token
      // (Pastikan file /api/auth/generate-token.js ada - lihat Langkah 2)
      const tokenRes = await fetch('/api/auth/generate-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const tokenData = await tokenRes.json();
      if (!tokenRes.ok) {
        setError(tokenData.message || 'Token generation failed');
        setLoading(false);
        return;
      }

      // Simpan token dan redirect
      // CATATAN: Hati-hati menyimpan 'role' di localStorage, ini bisa tidak aman.
      localStorage.setItem('token', tokenData.token);
      localStorage.setItem('role', tokenData.role);
      

      // --- INI ADALAH LOGIKA PENGALIHAN YANG ANDA MINTA ---
      if (tokenData.role === 'admin') {
        router.push('/admin'); // Jika admin, arahkan ke /admin
      } else {
        router.push('/'); // Jika user biasa, arahkan ke halaman utama (sesuaikan jika perlu)
      }
      // --- AKHIR DARI LOGIKA PENGALIHAN ---

    } catch (err) {
      console.error(err);
      setError('Something went wrong. Please try again.');
      setLoading(false);
    }
  };

  // ... (Sisa JSX Anda sama, tidak perlu diubah) ...
  return (
    <div className="min-h-screen flex items-center justify-center bg-black p-4">
      <div className="bg-white shadow-xl rounded-2xl p-8 w-full max-w-md">
        <h1 className="text-3xl font-bold text-black mb-4 text-center">Verify OTP</h1>
        {error && <div className="bg-red-100 text-red-700 p-3 mb-4 rounded">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            placeholder="Enter OTP"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            className="w-full p-3 border rounded text-black"
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full p-3 bg-red-600 text-white rounded disabled:opacity-50"
          >
            {loading ? 'Verifying...' : 'Verify OTP'}
          </button>
        </form>
      </div>
    </div>
  );
}