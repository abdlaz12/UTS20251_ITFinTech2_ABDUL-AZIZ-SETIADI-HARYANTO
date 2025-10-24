'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { 
  ArrowLeft, 
  PackagePlus, 
  List, 
  Edit2, 
  Trash2, 
  Image as ImageIcon 
} from 'lucide-react'; // Impor ikon

export default function AdminProducts() {
  const router = useRouter();
  const [products, setProducts] = useState([]);
  const [newProduct, setNewProduct] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    stock: '',
    image: '',
  });
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [editId, setEditId] = useState(null);

  const token =
    typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  // 🧭 Proteksi halaman admin
  useEffect(() => {
    const role = localStorage.getItem('role');
    if (!token || role !== 'admin') {
      router.push('/admin/login');
    }
  }, [router, token]);

  // 🔄 Fetch semua produk
  const fetchProducts = async () => {
    try {
      const res = await fetch('/api/products');
      const data = await res.json();

      // Logika Anda sudah bagus untuk menangani berbagai format respons
      if (Array.isArray(data)) {
        setProducts(data);
      } else if (Array.isArray(data.products)) {
        setProducts(data.products);
      } else if (Array.isArray(data.data)) {
        setProducts(data.data);
      } else {
        setProducts([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // 🧩 Upload gambar ke server
  const handleImageUpload = async () => {
    if (!imageFile) return null;

    const formData = new FormData();
    formData.append('image', imageFile);

    try {
      const res = await fetch('/api/products/upload', {
        method: 'POST',
        // Tidak perlu 'Authorization' atau 'Content-Type' untuk FormData
        // Browser akan mengaturnya secara otomatis
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Gagal mengupload gambar');
      }
      return data.fileUrl; // fileUrl dikirim dari API upload.js
    } catch (uploadError) {
      console.error('Error uploading image:', uploadError);
      alert('Error uploading image: ' + uploadError.message); // Ganti confirm
      return null;
    }
  };

  // ➕ Tambah / Edit Produk
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      let imageUrl = newProduct.image; // Pakai gambar yang sudah ada
      
      if (imageFile) {
        const uploadedUrl = await handleImageUpload();
        if (uploadedUrl) {
          imageUrl = uploadedUrl;
        } else if (editId) {
          // Gagal upload, tapi jangan hapus gambar lama saat edit
          console.warn("Upload gambar gagal, menggunakan gambar yang sudah ada.");
        } else {
          // Gagal upload saat buat produk baru
          throw new Error("Upload gambar gagal. Produk tidak dibuat.");
        }
      }

      const method = editId ? 'PUT' : 'POST';
      const url = editId
        ? `/api/products/${editId}`
        : '/api/products';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...newProduct, image: imageUrl }),
      });

      if (res.ok) {
        fetchProducts();
        // Reset form
        setNewProduct({
          name: '',
          description: '',
          price: '',
          category: '',
          stock: '',
          image: '',
        });
        setImageFile(null);
        setEditId(null);
        // Reset input file (cara standar)
        const fileInput = document.querySelector('input[type="file"]');
        if (fileInput) fileInput.value = '';
      } else {
        const errorData = await res.json();
        throw new Error(errorData.message || "Gagal menyimpan produk");
      }
    } catch (err) {
      console.error(err);
      alert(`Error: ${err.message}`); // Ganti confirm
    } finally {
      setLoading(false);
    }
  };

  // ✏️ Edit produk
  const handleEdit = (product) => {
    setEditId(product._id);
    setNewProduct(product);
    setImageFile(null); // Kosongkan file saat mode edit
    // Scroll ke atas form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 🗑️ Hapus produk
  const handleDelete = async (id) => {
    // Ganti 'confirm' dengan UI modal/pop-up kustom jika memungkinkan
    // Untuk saat ini, kita hapus konfirmasi agar sesuai aturan
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        throw new Error('Gagal menghapus produk');
      }
      fetchProducts();
    } catch (err) {
      console.error(err);
      alert(`Error: ${err.message}`); // Ganti confirm
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6 md:p-8">
      {/* --- Header --- */}
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-800">
          Manage Products
        </h1>
        <button
          onClick={() => router.push('/admin')}
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <ArrowLeft size={18} />
          <span className="hidden md:inline">Back to Dashboard</span>
        </button>
      </div>

      {/* --- Form Tambah / Edit Produk --- */}
      <form
        onSubmit={handleSubmit}
        className="bg-white shadow-xl rounded-xl p-6 md:p-8 mb-8"
      >
        <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
          <PackagePlus size={24} className="text-indigo-600" />
          {editId ? 'Edit Product' : 'Add New Product'}
        </h2>
        
        {/* Input Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Product Name</label>
            <input
              type="text"
              placeholder="e.g., Vintage T-Shirt"
              value={newProduct.name}
              onChange={(e) =>
                setNewProduct({ ...newProduct, name: e.target.value })
              }
              required
              className="text-black w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <input
              type="text"
              placeholder="e.g., Apparel"
              value={newProduct.category}
              onChange={(e) =>
                setNewProduct({ ...newProduct, category: e.target.value })
              }
              required
              className="text-black w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Price (Rp)</label>
            <input
              type="number"
              placeholder="e.g., 150000"
              value={newProduct.price}
              onChange={(e) =>
                setNewProduct({ ...newProduct, price: e.target.value })
              }
              required
              className="text-black w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Stock</label>
            <input
              type="number"
              placeholder="e.g., 10"
              value={newProduct.stock}
              onChange={(e) =>
                setNewProduct({ ...newProduct, stock: e.target.value })
              }
              required
              className="text-black w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Description */}
        <div className="mt-6">
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea
            placeholder="Product details..."
            value={newProduct.description}
            onChange={(e) =>
              setNewProduct({ ...newProduct, description: e.target.value })
            }
            className="text-black w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            rows={4}
          />
        </div>

        {/* Image Upload */}
        <div className="mt-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Product Image</label>
          <div className="flex items-center gap-4">
            {/* Preview Gambar */}
            {editId && newProduct.image && !imageFile && (
              <img src={newProduct.image} alt="Current" className="w-16 h-16 object-cover rounded-lg" />
            )}
            {imageFile && (
              <img src={URL.createObjectURL(imageFile)} alt="Preview" className="w-16 h-16 object-cover rounded-lg" />
            )}
            
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImageFile(e.target.files[0])}
              className="text-black block w-full text-sm text-gray-500
                         file:mr-4 file:py-2 file:px-4
                         file:rounded-full file:border-0
                         file:text-sm file:font-semibold
                         file:bg-indigo-100 file:text-indigo-700
                         hover:file:bg-indigo-200"
            />
          </div>
        </div>

        {/* Tombol Submit */}
        <div className="mt-8 flex gap-4">
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
          >
            <PackagePlus size={18} />
            {loading ? 'Saving...' : editId ? 'Update Product' : 'Add Product'}
          </button>
          {editId && (
            <button
              type="button"
              onClick={() => {
                setEditId(null);
                setNewProduct({ name: '', description: '', price: '', category: '', stock: '', image: '' });
                setImageFile(null);
              }}
              className="bg-gray-300 text-gray-800 px-5 py-2 rounded-lg hover:bg-gray-400 transition-colors"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      {/* --- Daftar Produk --- */}
      <div className="bg-white shadow-xl rounded-xl p-6 md:p-8 overflow-x-auto">
        <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
          <List size={24} className="text-indigo-600" />
          Product List
        </h2>
        <table className="w-full min-w-[800px]">
          {/* Header Tabel */}
          <thead className="bg-gray-800 text-white">
            <tr>
              <th className="py-3 px-4 text-left font-semibold">Image</th>
              <th className="py-3 px-4 text-left font-semibold">Name</th>
              <th className="py-3 px-4 text-left font-semibold">Category</th>
              <th className="py-3 px-4 text-center font-semibold">Price</th>
              <th className="py-3 px-4 text-center font-semibold">Stock</th>
              <th className="py-3 px-4 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          {/* Body Tabel */}
          <tbody className="divide-y divide-gray-200">
            {products.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-4 text-center text-gray-500">
                  No products found. Add one using the form above!
                </td>
              </tr>
            ) : (
              products.map((p) => (
                <tr key={p._id} className="text-gray-700 hover:bg-gray-50 transition-colors">
                  <td className="py-3 px-4">
                    <img
                      src={p.image || 'https://placehold.co/64x64/e2e8f0/adb5bd?text=No+Img'}
                      alt={p.name}
                      className="w-16 h-16 object-cover rounded-lg shadow-sm"
                    />
                  </td>
                  <td className="py-3 px-4 font-medium text-black">{p.name}</td>
                  <td className="py-3 px-4">{p.category}</td>
                  <td className="py-3 px-4 text-center">Rp {parseInt(p.price).toLocaleString('id-ID')}</td>
                  <td className="py-3 px-4 text-center">{p.stock}</td>
                  <td className="py-3 px-4">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => handleEdit(p)}
                        className="flex items-center gap-1 bg-yellow-500 text-white px-3 py-2 rounded-lg text-xs font-semibold hover:bg-yellow-600 transition-colors"
                      >
                        <Edit2 size={14} />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(p._id)}
                        className="flex items-center gap-1 bg-red-600 text-white px-3 py-2 rounded-lg text-xs font-semibold hover:bg-red-700 transition-colors"
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
