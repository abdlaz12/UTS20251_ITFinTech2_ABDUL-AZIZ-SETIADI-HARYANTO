// File: pages/api/user/profile.js
import dbConnect from '../../../lib/mongodb';
import User from '../../../models/User'; // Pastikan path ke model User benar
import jwt from 'jsonwebtoken';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  await dbConnect();

  try {
    // 1. Ambil token dari header Authorization
    const authHeader = req.headers['authorization'];
    if (!authHeader) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const token = authHeader.split(' ')[1]; // Formatnya "Bearer <token>"
    if (!token) {
      return res.status(401).json({ message: 'Malformed token' });
    }

    // 2. Verifikasi token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3. Ambil data user dari DB menggunakan ID di dalam token
    const user = await User.findById(decoded.id).select('-password -otp -otpExpires -otpVerified');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // 4. Kirim data user ke frontend
    // (Kode 'profile.js' Anda mengharapkan format { user: ... })
    res.status(200).json({ user: user });

  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Invalid or expired token' });
    }
    console.error('Get profile error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}