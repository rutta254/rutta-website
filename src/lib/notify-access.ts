import nodemailer from 'nodemailer';

export async function notifyAccessRequest(email: string | null, reason: string, sections: string[]) {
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
    await transport.sendMail({
      to: process.env.ADMIN_NOTIFY_EMAIL || 'the_subsaharan@proton.me',
      from: process.env.EMAIL_FROM,
      subject: `Access request: ${email}`,
      text: `From: ${email}\nSections: ${sections.join(', ')}\n\n${reason}\n\nReview it: ${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/admin`,
    });
  } catch (error) {
    console.error('Access request email failed:', error);
  }
}