import nodemailer from 'nodemailer';

const sendEmail = async ({ to, subject, text, html }) => {
  if (!process.env.SMTP_HOST && process.env.NODE_ENV === 'development') {
    console.log(`[DEV EMAIL] To: ${to}\nSubject: ${subject}\n${text}`);
    return;
  }

  const port = Number(process.env.SMTP_PORT) || 587;
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
    port,
    secure: port === 465, // 465 = implicit TLS, 587 = STARTTLS
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });

  await transporter.sendMail({ from: process.env.EMAIL_FROM, to, subject, text, html });
};

export default sendEmail;
