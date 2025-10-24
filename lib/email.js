import nodemailer from 'nodemailer';

/**
 * Mengirim OTP ke email via Nodemailer
 * @param {string} toEmail - Email tujuan
 * @param {string} otp - Kode OTP
 */
export async function sendOtpToEmail(toEmail, otp) {
  const EMAIL_USER = process.env.EMAIL_SERVER_USER;
  const EMAIL_PASS = process.env.EMAIL_SERVER_PASSWORD;
  const EMAIL_FROM = process.env.EMAIL_FROM;

  if (!EMAIL_USER || !EMAIL_PASS || !EMAIL_FROM) {
    console.error('[EMAIL DEBUG] Kredensial email tidak di-set di .env.local');
    throw new Error('Email service not configured');
  }

  // 1. Buat Transporter (Contoh untuk Gmail)
  // Untuk layanan lain (spt SendGrid), konfigurasinya berbeda
  const transporter = nodemailer.createTransport({
    service: 'gmail', // atau provider SMTP lain
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS,
    },
  });

  // 2. Tentukan Opsi Email
  const mailOptions = {
    from: EMAIL_FROM,
    to: toEmail,
    subject: `Kode Verifikasi (OTP) Anda: ${otp}`,
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
        <h2>Jangan Bagikan Kode Ini</h2>
        <p>Kode verifikasi Anda adalah:</p>
        <h1 style="font-size: 3em; letter-spacing: 5px; margin: 10px 0;">${otp}</h1>
        <p>Kode ini akan kedaluwarsa dalam 5 menit.</p>
        <hr/>
        <p style="font-size: 0.9em; color: #777;">Jika Anda tidak meminta kode ini, harap abaikan email ini.</p>
      </div>
    `,
  };

  // 3. Kirim Email
  try {
    console.log(`[EMAIL DEBUG] Mengirim OTP Email ke: ${toEmail}`);
    const info = await transporter.sendMail(mailOptions);
    console.log(`[EMAIL DEBUG] Email terkirim. Message ID: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error('[EMAIL DEBUG] Error saat mengirim email:', error);
    throw new Error('Failed to send OTP email');
  }
}