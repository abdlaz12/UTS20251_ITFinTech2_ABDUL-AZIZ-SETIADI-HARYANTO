// pages/api/auth/send-otp.js
import dbConnect from '../../../lib/mongodb';
import User from '../../../models/User';
import crypto from 'crypto';

const OTP_TTL_MIN = 5;       // OTP berlaku 5 menit
const MAX_OTP_REQUESTS = 3;  // max 3 per jam

export default async function handler(req, res) {
  await dbConnect();

  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const { phone } = req.body;
  if (!phone) return res.status(400).json({ message: 'Phone required' });

  const normalizedPhone = normalizePhone(phone);

  // Cari user
  let user = await User.findOne({ phone: normalizedPhone });
  if (!user) {
    user = await User.create({
      phone: normalizedPhone,
      name: 'Guest',
      email: `guest${Date.now()}@example.com`,
      password: 'guest123',
    });
  }

  // Rate limit sederhana
  const now = new Date();
  if (user.otpRequestedAt) {
    const oneHourAgo = new Date(now.getTime() - 60*60*1000);
    if (user.otpRequestedAt > oneHourAgo && user.otpRequestCount >= MAX_OTP_REQUESTS) {
      return res.status(429).json({ message: 'Too many OTP requests. Try again later.' });
    }
  } else {
    user.otpRequestCount = 0;
  }

  // Generate OTP 6 digit
  const rawOtp = Math.floor(100000 + Math.random() * 900000).toString();
  const hashedOtp = crypto.createHash('sha256').update(rawOtp).digest('hex');

  // Simpan OTP di DB
  user.otp = hashedOtp;
  user.otpExpires = new Date(now.getTime() + OTP_TTL_MIN * 60 * 1000);
  user.otpRequestedAt = now;
  user.otpRequestCount = (user.otpRequestCount || 0) + 1;
  user.otpAttempts = 0;
  user.otpVerified = false;
  await user.save();

  console.log(`OTP for ${normalizedPhone}: ${rawOtp} (hashed saved in DB)`);

  // Kirim OTP via WhatsApp Fonte
  try {
    const FONTE_API_KEY = process.env.FONTE_API_KEY;
    const FONTE_URL = process.env.FONTE_URL;

    const payload = {
      to: normalizedPhone,
      message: `Your verification code is ${rawOtp}. It will expire in ${OTP_TTL_MIN} minutes.`,
      channel: 'whatsapp', // pastikan provider Fonte mendukung ini
    };

    console.log('Sending OTP payload:', payload);

    const response = await fetch(FONTE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${FONTE_API_KEY}`,
      },
      body: JSON.stringify(payload),
    });

    const text = await response.text();
    console.log('Fonte response:', text);

    if (!response.ok) {
      throw new Error(`Failed to send OTP: ${text}`);
    }

    res.status(200).json({ message: 'OTP sent successfully via WhatsApp' });
  } catch (err) {
    console.error('Error sending OTP:', err);
    res.status(500).json({ message: err.message });
  }
}

// normalize phone ke 628...
function normalizePhone(phone) {
  let p = phone.trim().replace(/[\s()-]/g, '');
  if (p.startsWith('+')) p = p.slice(1);
  if (p.startsWith('0')) p = '62' + p.slice(1);
  return p;
}
