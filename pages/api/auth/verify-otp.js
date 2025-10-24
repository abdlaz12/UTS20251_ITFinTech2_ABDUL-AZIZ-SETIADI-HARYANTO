// pages/api/auth/verify-otp.js
import dbConnect from '../../../lib/mongodb';
import User from '../../../models/User';
import crypto from 'crypto';

const MAX_OTP_ATTEMPTS = 5;

export default async function handler(req, res) {
  await dbConnect();
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed' });

  // --- TAMBAHAN DEBUG ---
  console.log('[VERIFY DEBUG] Menerima request body:', JSON.stringify(req.body));
  // --- AKHIR DEBUG ---

  const { email, otp } = req.body;
  
  if (!email || !otp) {
    console.error('[VERIFY DEBUG] Gagal: Email atau OTP tidak ada di request body.');
    return res.status(400).json({ message: 'Email and OTP required' });
  }

  const user = await User.findOne({ email: email.toLowerCase() });

  if (!user || !user.otp) {
    console.error('[VERIFY DEBUG] Gagal: User tidak ditemukan atau tidak ada OTP (mungkin sudah dipakai).');
    return res.status(400).json({ message: 'No OTP requested for this user' });
  }
  
  if (new Date() > user.otpExpires) {
    console.error('[VERIFY DEBUG] Gagal: OTP kadaluarsa.');
    return res.status(400).json({ message: 'OTP expired' });
  }

  if (user.otpAttempts >= MAX_OTP_ATTEMPTS) {
    console.error('[VERIFY DEBUG] Gagal: Terlalu banyak percobaan.');
    return res.status(429).json({ message: 'Too many attempts' });
  }

  const hashedInput = crypto.createHash('sha256').update(otp).digest('hex');
  
  if (hashedInput !== user.otp) {
    user.otpAttempts += 1;
    await user.save();
    console.error('[VERIFY DEBUG] Gagal: OTP salah.');
    return res.status(400).json({ message: 'Incorrect OTP' });
  }

  // OTP valid
  user.otp = null;
  user.otpExpires = null;
  user.otpAttempts = 0;
  user.otpVerified = true;
  await user.save();

  console.log('[VERIFY DEBUG] Sukses: OTP terverifikasi.');
  
  res.status(200).json({ 
    message: 'OTP verified successfully',
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  });
}