'use client';

import React, { useState, useEffect } from 'react';
import { ShoppingCart } from 'lucide-react';
import UserNavbar from '../../components/UserNavbar'; // ✅ import navbar

export default function UserDashboard() {
  const [products, setProducts] = useState([]);
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) window.location.href = '/auth/login';
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch('/api/products');
        const data = await res.json();
        setProducts(data.products || []);
      } catch (err) {
        console.error('Error fetching products:', err);
      }
    };
    fetchProducts();

    const savedCart = JSON.parse(localStorage.getItem('cart')) || [];
    setCartCount(savedCart.length);
  }, []);

  const addToCart = (product) => {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    const existingItem = cart.find(item => item._id === product._id);
    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      cart.push({ ...product, quantity: 1 });
    }
    localStorage.setItem('cart', JSON.stringify(cart));
    setCartCount(cart.length);
    alert('✅ Product added to cart!');
  };

  const formatPrice = (price) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(price);

  return (
    <div className="min-h-screen bg-gradient-to-br from-black to-gray-800">
      {/* ✅ Navbar selalu tampil di atas */}
      <UserNavbar cartCount={cartCount} />

      <div className="p-6 max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold text-white mb-8">Trift Now</h1>

        {/* ✅ PERUBAHAN 1: 
          Grid diubah agar menampilkan lebih banyak kolom di layar besar (lg:grid-cols-4, xl:grid-cols-5).
          Ini akan otomatis "memperkecil" ukuran setiap kartu.
          Jarak antar kartu (gap) juga dikurangi.
        */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {products.length === 0 ? (
            <p className="text-center text-gray-600 col-span-3">No products available.</p>
          ) : (
            products.map(product => (
              <div key={product._id} className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition">
                
                {/* ✅ PERUBAHAN 2: 
                  Container gambar diubah.
                  - Dihapus: flex, items-center, justify-center, dan background gradient.
                  - Ditambah: aspect-square (membuat rasio 1:1, kotak) dan bg-gray-100 (placeholder).
                */}
                <div className="w-full aspect-square bg-gray-100">
                  {product.image?.includes('/uploads/')
                    ? (
                      /* ✅ PERUBAHAN 3:
                        Class gambar diubah dari "h-40 w-40" menjadi "w-full h-full object-cover".
                        Ini membuat gambar mengisi penuh container (yang sudah di-set aspect-square).
                      */
                      <img 
                        src={product.image} 
                        alt={product.name} 
                        className="w-full h-full object-cover" 
                      />
                    )
                    : (
                      // Ini untuk fallback jika tidak ada gambar, agar tetap rapi
                      <div className="w-full h-full flex items-center justify-center text-4xl text-gray-300">
                        🛒
                      </div>
                    )
                  }
                </div>
                
                <div className="p-4">
                  <h3 className="text-lg font-bold text-red-800 mb-2">{product.name}</h3>
                  <p className="text-xl font-bold text-black mb-4">{formatPrice(product.price)}</p>
                  <button
                    onClick={() => addToCart(product)}
                    className="w-full bg-black text-white py-2 rounded-md text-sm hover:bg-red-800 transition"
                  >
                    Add to Cart
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}