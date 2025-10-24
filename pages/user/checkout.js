'use client';
import React, { useState, useEffect } from 'react';
// 1. Impor useRouter untuk navigasi dan mengambil data
import { useRouter } from 'next/router'; 
import { ArrowLeft, CreditCard } from 'lucide-react';

export default function CheckoutPage() {
  const [checkoutData, setCheckoutData] = useState({ name: '', email: '', phone: '' });
  const [cart, setCart] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter(); // 2. Inisialisasi router

  // 3. Modifikasi useEffect untuk mengambil data cart DAN data user
  useEffect(() => {
    // Ambil data keranjang (cart)
    const cartData = JSON.parse(localStorage.getItem('cart')) || [];
    setCart(cartData);

    // Fungsi untuk mengambil data profil user
    const fetchUserProfile = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        // Jika tidak ada token, paksa user login
        alert('Anda harus login untuk checkout.');
        router.push('/admin/login'); // Arahkan ke halaman login
        return;
      }

      try {
        // Panggil API profil yang sudah Anda buat
        const res = await fetch('/api/user/profile', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`, // Kirim token di header
          },
        });

        if (res.ok) {
          const data = await res.json();
          const userData = data.user; // Ambil data dari 'data.user'
          
          // 4. Isi state dengan data user yang login
          setCheckoutData({
            name: userData.name || '',
            email: userData.email || '',
            phone: userData.phone || '',
          });
        } else {
          // Token tidak valid atau kedaluwarsa
          console.error('Gagal mengambil profil:', await res.json());
          alert('Sesi Anda telah kedaluwarsa. Silakan login kembali.');
          localStorage.removeItem('token'); // Hapus token yang rusak
          localStorage.removeItem('role');
          router.push('/admin/login');
        }
      } catch (err) {
        console.error(err);
        alert('Gagal terhubung ke server untuk mengambil data Anda.');
      }
    };

    fetchUserProfile();
  }, [router]); // Tambahkan router sebagai dependency

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handlePayment = async () => {
    try {
      setIsLoading(true);
      
      // 5. PERBAIKAN BUG: URL API diubah ke path yang benar
      const res = await fetch('/api/webhooks/create-invoice', { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: total,
          name: checkoutData.name,
          email: checkoutData.email,
          phone: checkoutData.phone,
          items: cart,
        }),
      });

      const data = await res.json();
      if (data.invoice_url) {
        // Hapus cart dari localStorage setelah invoice berhasil dibuat
        localStorage.removeItem('cart');
        window.location.href = data.invoice_url; // Redirect ke Xendit
      } else {
        alert('Gagal membuat invoice: ' + (data.message || 'Error tidak diketahui'));
      }
    } catch (err) {
      console.error(err);
      alert('Terjadi kesalahan pada pembayaran.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-black to-indigo-100 p-6">
      <div className="max-w-5xl mx-auto">
        <button
          onClick={() => router.push('/user/cart')} // Gunakan router.push
          className="flex items-center gap-2 text-white hover:text-red-800 mb-6"
        >
          <ArrowLeft size={20} />
          Back to Cart
        </button>

        <h1 className="text-4xl font-bold text-red-800 mb-8">Checkout</h1>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-2xl text-black font-bold mb-4">Customer Information</h2>
            {['name', 'email', 'phone'].map((field) => (
              <div key={field} className="mb-4">
                <label className="block text-black font-bold mb-2 capitalize">{field}</label>
                <input
                  type={field === 'email' ? 'email' : field === 'phone' ? 'tel' : 'text'}
                  value={checkoutData[field]} // Nilai sudah otomatis terisi dari state
                  onChange={(e) => setCheckoutData({ ...checkoutData, [field]: e.target.value })}
                  className="w-full px-4 py-2 border text-black border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  placeholder={field === 'phone' ? '+62 812 3456 7890' : `Enter your ${field}`}
                  autoComplete={field}
                />
              </div>
            ))}
            <button
              onClick={handlePayment}
              disabled={isLoading || !checkoutData.name || !checkoutData.email || !checkoutData.phone}
              className="w-full bg-black text-white py-3 rounded-lg hover:bg-red-700 transition font-bold disabled:opacity-50"
            >
              {isLoading ? 'Processing...' : 'Pay Now'}
            </button>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-2xl text-black font-bold mb-4">Order Summary</h2>
            {cart.map(item => (
              <div key={item._id} className="flex justify-between text-gray-700 mb-2">
                <span>{item.name} x{item.quantity}</span>
                <span>Rp {(item.price * item.quantity).toLocaleString('id-ID')}</span>
              </div>
            ))}
            <div className="border-t pt-4 mt-4 flex justify-between items-center">
              <span className="font-bold text-gray-800 text-xl">Total:</span>
              <span className="font-bold text-red-600 text-2xl">Rp {total.toLocaleString('id-ID')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
