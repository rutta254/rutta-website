import nodemailer from 'nodemailer';

export async function sendHayaEmail(to: string, subject: string, text: string) {
  try {
    const port = Number(process.env.EMAIL_SERVER_PORT || 465);
    const transport = nodemailer.createTransport({
      host: process.env.EMAIL_SERVER_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.EMAIL_SERVER_USER, pass: process.env.EMAIL_SERVER_PASSWORD },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 8000,
    });
    await transport.sendMail({ to, from: process.env.EMAIL_FROM, subject, text });
  } catch (error) {
    console.error('Haya chat email failed:', error);
  }
}