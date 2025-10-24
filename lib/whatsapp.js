// File: lib/whatsapp.js

const FONTE_API_KEY = process.env.FONTE_API_KEY;
const FONTE_URL = process.env.FONTE_URL;

/**
 * Mengirim pesan WhatsApp generik via Fonnte
 * @param {string} phone - Nomor tujuan (format 628xxxx)
 * @param {string} message - Isi pesan
 */
export async function sendWhatsAppMessage(phone, message) {
  if (!FONTE_API_KEY || !FONTE_URL) {
    console.warn('[Fonnte] Gagal: FONTE_API_KEY atau FONTE_URL tidak di-set.');
    // Jangan throw error agar tidak menghentikan alur utama
    return false;
  }

  try {
    const fonnteRes = await fetch(FONTE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': FONTE_API_KEY, // Sesuai Fonnte (tanpa Bearer)
      },
      body: JSON.stringify({
        target: phone,
        message: message,
        channel: 'whatsapp',
      }),
    });

    const fonnteData = await fonnteRes.json();
    if (fonnteData.status !== true) {
      throw new Error(fonnteData.reason || 'Fonnte API mengembalikan status false');
    }
    console.log(`[Fonnte] Pesan terkirim ke ${phone}.`);
    return true;

  } catch (fonnteError) {
    console.error(`[Fonnte] Gagal mengirim WA ke ${phone}:`, fonnteError.message);
    // Jangan throw error agar tidak menghentikan alur utama
    return false;
  }
}