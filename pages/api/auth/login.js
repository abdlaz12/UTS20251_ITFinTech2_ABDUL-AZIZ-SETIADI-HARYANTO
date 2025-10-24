// pages/api/auth/login.js
import dbConnect from '../../../lib/mongodb';
import User from '../../../models/User';
import crypto from 'crypto';
import { sendOtpToPhone } from '../../../lib/otp'; 
import { sendOtpToEmail } from '../../../lib/email';

export default async function handler(req, res) {
  await dbConnect();

  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // === Generate OTP 6 digit ===
    const rawOtp = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedOtp = crypto.createHash('sha256').update(rawOtp).digest('hex');
    user.otp = hashedOtp;
    user.otpExpires = new Date(Date.now() + 5 * 60 * 1000); // 5 menit
    await user.save();

    // Kirim OTP via Fonte
    try{
    await sendOtpToPhone(user.phone, rawOtp);
    // Kirim OTP via Email (Nodemailer)
    await sendOtpToEmail(user.email, rawOtp); // <-- 2. PANGGIL FUNGSI BARU

    } catch (otpError) {
      // Jika salah satu gagal, tetap lanjutkan
      // Anda bisa membuat log error di sini, tapi jangan blokir login
      console.error("Gagal mengirim salah satu OTP, tapi tetap lanjutkan:", otpError.message);
    }
    // Jangan kirim token dulu, frontend akan redirect ke OTP verification
    return res.status(200).json({
      message: 'OTP sent. Please verify to login.',
      email: user.email,
    });

  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}
