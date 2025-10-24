// File: pages/api/auth/generate-token.js
import dbConnect from '../../../lib/mongodb';
import User from '../../../models/User';
import jwt from 'jsonwebtoken';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  await dbConnect();
  
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }

  try {
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Keamanan: Pastikan OTP sudah diverifikasi SEBELUM generate token
    if (!user.otpVerified) {
      return res.status(403).json({ message: 'OTP not verified. Please verify OTP first.' });
    }

    // Buat JWT Token
    const token = jwt.sign(
      { 
        id: user._id, 
        email: user.email,
        role: user.role 
      },
      process.env.JWT_SECRET, // Pastikan JWT_SECRET ada di .env.local
      { expiresIn: '1d' } // Token berlaku 1 hari
    );

    // Keamanan: Setel ulang status verifikasi OTP setelah token dibuat
    user.otpVerified = false;
    await user.save();

    return res.status(200).json({ 
      token,
      role: user.role // Kirim role ke frontend
    });

  } catch (error) {
    console.error('Token generation error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}