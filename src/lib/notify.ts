import nodemailer from 'nodemailer';

const ADMIN_EMAIL = 'the_subsaharan@proton.me';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function notifyNewMember(user: {
  email?: string | null;
  name?: string | null;
}) {
  try {
    const email = user.email?.trim().toLowerCase();
    if (!email || email === ADMIN_EMAIL) return;

    const to = process.env.ADMIN_NOTIFY_EMAIL || ADMIN_EMAIL;
    const name = user.name?.trim() || 'Not provided';
    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
    const adminUrl = `${baseUrl}/admin`;

    const when = new Date().toLocaleString('en-KE', {
      timeZone: 'Africa/Nairobi',
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    const port = Number(process.env.EMAIL_SERVER_PORT || 465);
    const transport = nodemailer.createTransport({
      host: process.env.EMAIL_SERVER_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.EMAIL_SERVER_USER,
        pass: process.env.EMAIL_SERVER_PASSWORD,
      },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 8000,
    });

    await transport.sendMail({
      to,
      from: process.env.EMAIL_FROM,
      subject: `New Rutta Group member: ${email}`,
      text: [
        'A new member has just registered.',
        '',
        `Email: ${email}`,
        `Name: ${name}`,
        `Time (Nairobi): ${when}`,
        '',
        'Their profile is not completed yet.',
        `Open the admin page: ${adminUrl}`,
      ].join('\n'),
      html: `
        <p>A new member has just registered.</p>
        <p>
          <strong>Email:</strong> ${escapeHtml(email)}<br />
          <strong>Name:</strong> ${escapeHtml(name)}<br />
          <strong>Time (Nairobi):</strong> ${escapeHtml(when)}
        </p>
        <p>Their profile is not completed yet.</p>
        <p><a href="${adminUrl}">Open the admin page</a></p>
      `,
    });
  } catch (error) {
    console.error('New member notification failed:', error);
  }
}