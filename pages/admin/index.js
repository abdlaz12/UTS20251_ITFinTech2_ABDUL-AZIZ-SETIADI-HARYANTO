'use client';
import React, { useEffect, useState } from 'react';
// --- Impor LineChart dan Line ---
import { 
  BarChart, Bar, LineChart, Line, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { TrendingUp, ShoppingBag, Calendar, User, BarChart2 } from 'lucide-react';
import { useRouter } from 'next/router';


export default function AdminDashboard() {
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({ monthlySales: {}, dailySales: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('orders'); // Default ke 'orders'
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const router = useRouter();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    router.push('/admin/login');
  };
  
  const handleGoToProducts = () => {
    router.push('/admin/products');
  };

  useEffect(() => {
    // Redirect jika tidak ada token setelah router siap
    if (!token && router.isReady) {
        router.push('/admin/login');
    }
  }, [token, router]);


  // Fetch data orders + stats
  useEffect(() => {
    // Hanya fetch jika ada token
    if (!token) {
        setLoading(false); 
        return;
    }

    const fetchData = async () => {
      setLoading(true); // Mulai loading saat fetch dimulai
      setError(null); // Reset error
      try {
        const headers = { Authorization: `Bearer ${token}` };

        const [ordersRes, statsRes] = await Promise.all([
          fetch('/api/admin/orders', { headers }),
          fetch('/api/admin/stats', { headers }),
        ]);

        // Tangani jika token tidak valid / kedaluwarsa
        if (ordersRes.status === 401 || statsRes.status === 401) {
            setError('Sesi Anda telah kedaluwarsa. Silakan login kembali.');
            localStorage.removeItem('token');
            localStorage.removeItem('role');
            if (router.isReady) router.push('/admin/login');
            return; // Hentikan fetch lebih lanjut
        }

        if (!ordersRes.ok || !statsRes.ok) {
          // Tangani error fetch lainnya
          const ordersError = !ordersRes.ok ? await ordersRes.text() : '';
          const statsError = !statsRes.ok ? await statsRes.text() : '';
          throw new Error(`Gagal mengambil data: ${ordersError} ${statsError}`);
        }

        const ordersData = await ordersRes.json();
        const statsData = await statsRes.json();

        setOrders(ordersData.orders || []); // Pastikan array jika data kosong
        setStats(statsData || { monthlySales: {}, dailySales: {} }); // Pastikan objek jika data kosong

      } catch (err) {
        console.error("Fetch error:", err); // Log error asli
        setError(err.message || 'Terjadi kesalahan saat mengambil data.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [token, router]); // Dependensi fetch data

  // Tampilkan loading spinner jika sedang memuat
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-indigo-600"></div>
      </div>
    );
  }

  // Tampilkan pesan error jika ada
  if (error) {
    return <div className="p-8 text-center text-red-600 font-semibold">Error: {error}</div>;
  }

  // Format data untuk grafik (pastikan stats tidak null/undefined)
  const monthlyData = Object.entries(stats.monthlySales || {}).map(([month, total]) => ({
    name: month,
    revenue: total, // Ganti nama dataKey agar lebih deskriptif
  }));

  const dailyData = Object.entries(stats.dailySales || {}).map(([date, total]) => ({
    name: date, // Tanggal (sudah per hari)
    revenue: total, // Pendapatan per hari itu
  }));

  // Helper untuk styling tab
  const getTabClass = (tabName) => {
    return activeTab === tabName
      ? 'border-b-2 border-indigo-600 text-indigo-600 font-semibold'
      : 'text-gray-500 hover:text-gray-700';
  };

  // Helper format mata uang untuk Y-Axis dan Tooltip
  const formatCurrencyAxis = (tickItem) => {
      if (tickItem >= 1000000) return `${(tickItem / 1000000).toFixed(1)} Jt`;
      if (tickItem >= 1000) return `${(tickItem / 1000).toFixed(0)} Rb`;
      return `Rp ${tickItem}`;
  };
  const formatCurrencyTooltip = (value) => `Rp ${value.toLocaleString('id-ID')}`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-white to-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-800">📊 Admin Dashboard</h1>
          <div className="flex gap-4">
            <button 
              onClick={handleGoToProducts} 
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition text-sm md:text-base"
            >
              Manage Products
            </button>
            <button 
              onClick={handleLogout} 
              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition text-sm md:text-base"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Navigasi Tab */}
        <div className="mb-8 border-b border-gray-200">
          <nav className="flex space-x-6 md:space-x-8">
            <button
              onClick={() => setActiveTab('orders')}
              className={`flex items-center gap-2 py-3 px-1 text-base md:text-lg ${getTabClass('orders')}`}
            >
              <ShoppingBag size={20} />
              Recent Orders
            </button>
            <button
              onClick={() => setActiveTab('charts')}
              className={`flex items-center gap-2 py-3 px-1 text-base md:text-lg ${getTabClass('charts')}`}
            >
              <BarChart2 size={20} />
              Revenue Charts
            </button>
          </nav>
        </div>

        {/* Konten Tab "Orders" */}
        {activeTab === 'orders' && (
          <div className="bg-white rounded-xl shadow-lg p-6 transition-opacity duration-300">
            <h2 className="text-2xl font-bold mb-4 flex text-black items-center gap-2">
              <ShoppingBag className="text-indigo-600" /> {/* Warna ikon disesuaikan */}
              Recent Orders
            </h2>
            {orders.length === 0 ? (
              <p className="text-gray-600">No recent orders found.</p> // Warna teks disesuaikan
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full border border-gray-200">
                  <thead className="bg-gray-800 text-white"> {/* Warna header tabel */}
                    <tr>
                      <th className="py-3 px-4 text-left text-sm font-semibold uppercase">Order ID</th>
                      <th className="py-3 px-4 text-left text-sm font-semibold uppercase">Customer</th>
                      <th className="py-3 px-4 text-left text-sm font-semibold uppercase">Total</th>
                      <th className="py-3 px-4 text-left text-sm font-semibold uppercase">Status</th>
                      <th className="py-3 px-4 text-left text-sm font-semibold uppercase">Created</th>
                      <th className="py-3 px-4 text-left text-sm font-semibold uppercase">Paid At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {orders.map((order, index) => (
                      <tr key={index} className="text-gray-700 hover:bg-gray-50 transition"> {/* Warna teks disesuaikan */}
                        <td className="py-3 px-4 text-sm">{order.orderId}</td>
                        <td className="py-3 px-4 text-sm flex items-center gap-2">
                          <User className="text-gray-500" size={16} /> {order.customerName} {/* Warna ikon disesuaikan */}
                        </td>
                        <td className="py-3 px-4 text-sm font-semibold text-indigo-700"> {/* Warna total disesuaikan */}
                          Rp {order.totalAmount.toLocaleString('id-ID')}
                        </td>
                        <td className={`py-3 px-4 text-sm font-semibold ${
                          order.paymentStatus === 'paid'
                            ? 'text-green-600'
                            : order.paymentStatus === 'pending'
                            ? 'text-yellow-600'
                            : 'text-red-600'
                        }`}>
                          {order.paymentStatus.toUpperCase()}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-600"> {/* Warna teks disesuaikan */}
                          {new Date(order.createdAt).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-500"> {/* Warna teks disesuaikan */}
                          {order.paidAt ? new Date(order.paidAt).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }) : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Konten Tab "Charts" */}
        {activeTab === 'charts' && (
          // --- Layout Atas-Bawah ---
          <div className="grid grid-cols-1 gap-8 transition-opacity duration-300"> 
            
            {/* Chart Bulanan (Bar) */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-bold mb-4 flex items-center text-gray-800 gap-2"> {/* Warna teks disesuaikan */}
                <TrendingUp className="text-indigo-600" />
                Monthly Revenue
              </h2>
              {monthlyData.length === 0 ? (
                <p className="text-gray-500">No monthly data available.</p>
              ) : (
                <ResponsiveContainer width="100%" height={350}> {/* Tinggi disesuaikan */}
                  <BarChart data={monthlyData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0"/> {/* Warna grid */}
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} /> {/* Ukuran font tick */}
                    <YAxis tickFormatter={formatCurrencyAxis} tick={{ fontSize: 12 }} width={80} /> {/* Lebar Y-axis */}
                    <Tooltip contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.9)', borderRadius: '8px', border: '1px solid #ccc' }} formatter={formatCurrencyTooltip} /> 
                    <Legend wrapperStyle={{ fontSize: '14px' }}/> {/* Ukuran font legend */}
                    <Bar dataKey="revenue" name="Monthly Revenue" fill="#4f46e5" radius={[4, 4, 0, 0]} /> {/* Warna dan radius bar */}
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Chart Harian (Line) */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-bold mb-4 flex text-gray-800 items-center gap-2"> {/* Warna teks disesuaikan */}
                <Calendar className="text-green-600" /> {/* Warna ikon disesuaikan */}
                Daily Revenue (Last 30 Days)
              </h2>
              {dailyData.length === 0 ? (
                <p className="text-gray-500">No daily data available.</p>
              ) : (
                <ResponsiveContainer width="100%" height={350}> {/* Tinggi disesuaikan */}
                  <LineChart data={dailyData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0"/> {/* Warna grid */}
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} /> {/* Ukuran font tick */}
                    <YAxis tickFormatter={formatCurrencyAxis} tick={{ fontSize: 12 }} width={80} /> {/* Lebar Y-axis */}
                    <Tooltip contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.9)', borderRadius: '8px', border: '1px solid #ccc' }} formatter={formatCurrencyTooltip} />
                    <Legend wrapperStyle={{ fontSize: '14px' }}/> {/* Ukuran font legend */}
                    <Line 
                      type="monotone" 
                      dataKey="revenue" 
                      name="Daily Revenue" 
                      stroke="#10b981" // Warna hijau
                      strokeWidth={2}
                      activeDot={{ r: 6, strokeWidth: 0, fill: '#10b981' }} // Dot saat hover
                      dot={false} // Sembunyikan titik biasa
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
            
          </div>
        )}

      </div>
    </div>
  );
}

