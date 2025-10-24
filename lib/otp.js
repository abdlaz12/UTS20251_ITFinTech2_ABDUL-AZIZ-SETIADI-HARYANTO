// lib/otp.js

/**
 * Mengirim OTP ke nomor WA via Fonte
 * @param {string} phone - nomor tujuan (format 628xxxx)
 * @param {string} otp - kode OTP
 */
export async function sendOtpToPhone(phone, otp) {
  const FONTE_API_KEY = process.env.FONTE_API_KEY;
  const FONTE_URL = process.env.FONTE_URL;

  if (!FONTE_API_KEY || !FONTE_URL) {
    console.error('[OTP DEBUG] FONTE_API_KEY atau FONTE_URL tidak ditemukan');
    throw new Error('FONTE_API_KEY atau FONTE_URL tidak di-set');
  }

  console.log(`[OTP DEBUG] Mengirim OTP ke: ${phone}`);
  console.log(`[OTP DEBUG] OTP: ${otp}`);
  console.log(`[OTP DEBUG] Menggunakan URL: ${FONTE_URL}`);
  console.log(`[OTP DEBUG] Menggunakan Key: ${FONTE_API_KEY.substring(0, 4)}...`);

  try {
    const res = await fetch(FONTE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': FONTE_API_KEY, // TETAPKAN INI (tanpa Bearer)
      },
      body: JSON.stringify({
        target: phone,
        message: `Your verification code is ${otp}. It will expire in 5 minutes.`,
        channel: 'whatsapp', // TETAPKAN INI
      }),
    });

    // --- AWAL PERUBAHAN LOGIKA ---

    // Fonnte mengirim HTTP 200 bahkan saat gagal.
    // Kita harus mem-parse JSON untuk menemukan status sebenarnya.
    const responseData = await res.json();

    console.log(`[OTP DEBUG] Respon mentah dari Fonnte:`, JSON.stringify(responseData));

    // Periksa status di dalam JSON, BUKAN res.ok
    if (responseData.status === false) {
      // Ini adalah error yang sebenarnya
      console.error(`[OTP DEBUG] Fonnte API gagal. Alasan: ${responseData.reason}`);
      throw new Error(`Gagal kirim OTP: ${responseData.reason || 'Token tidak valid'}`);
    }

    // --- AKHIR PERUBAHAN LOGIKA ---

    // Jika kita sampai di sini, berarti responseData.status adalah true
    console.log(`[OTP DEBUG] OTP berhasil dikirim (Status Fonnte: true)`);
    return true;

  } catch (error) {
    // Tangkap error fetch ATAU error 'throw' dari atas
    console.error('[OTP DEBUG] Error saat mengirim OTP:', error.message);
    throw error;
  }
}