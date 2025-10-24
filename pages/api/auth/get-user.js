// File: pages/api/auth/get-user.js
import dbConnect from '../../../lib/mongodb';
import User from '../../../models/User';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  await dbConnect();

  const { email } = req.query; // Ambil email dari query URL

  if (!email) {
    return res.status(400).json({ message: 'Email query parameter is required' });
  }

  try {
    const user = await User.findOne({ email: email.toLowerCase() })
                           .select('-password -otp -otpExpires -otpAttempts'); // Jangan kirim data sensitif

    if (!user) {
      // Ini adalah 404 logis (user tidak ada), bukan 404 file
      return res.status(404).json({ message: 'User not found' });
    }

    // Kirim kembali data pengguna
    return res.status(200).json({ user });

  } catch (error) {
    console.error('Error fetching user:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}