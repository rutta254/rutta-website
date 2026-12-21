import nodemailer from 'nodemailer';

const ADMIN_EMAIL = 'the_subsaharan@proton.me';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function notifyFeedOrder(order: {
  orderCode: string;
  buyerName: string;
  buyerContact: string;
  deliveryArea?: string | null;
  notes?: string | null;
  totalPrice: number;
  items: { productName: string; quantity: number; unitPrice: number }[];
}) {
  try {
    const to = process.env.ADMIN_NOTIFY_EMAIL || ADMIN_EMAIL;
    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';

    const when = new Date().toLocaleString('en-KE', {
      timeZone: 'Africa/Nairobi',
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    const lines = order.items.map(
      (i) =>
        `${i.quantity} x ${i.productName} @ KES ${i.unitPrice.toLocaleString('en-KE')}`
    );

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
      subject: `New Haya Feeds order ${order.orderCode}`,
      text: [
        `New order ${order.orderCode} (${when}, Nairobi time)`,
        '',
        ...lines,
        `Total: KES ${order.totalPrice.toLocaleString('en-KE')}`,
        '',
        `Name: ${order.buyerName}`,
        `Contact: ${order.buyerContact}`,
        `Delivery area: ${order.deliveryArea || 'Not given'}`,
        `Notes: ${order.notes || 'None'}`,
        '',
        `Admin page: ${baseUrl}/admin`,
      ].join('\n'),
      html: `
        <p><strong>New order ${escapeHtml(order.orderCode)}</strong><br />${escapeHtml(when)} (Nairobi time)</p>
        <ul>${lines.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul>
        <p><strong>Total: KES ${order.totalPrice.toLocaleString('en-KE')}</strong></p>
        <p>
          <strong>Name:</strong> ${escapeHtml(order.buyerName)}<br />
          <strong>Contact:</strong> ${escapeHtml(order.buyerContact)}<br />
          <strong>Delivery area:</strong> ${escapeHtml(order.deliveryArea || 'Not given')}<br />
          <strong>Notes:</strong> ${escapeHtml(order.notes || 'None')}
        </p>
        <p><a href="${baseUrl}/admin">Open the admin page</a></p>
      `,
    });
  } catch (error) {
    console.error('Feed order notification failed:', error);
  }
}