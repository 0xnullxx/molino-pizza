import type { Order, Reservation } from './types';

function getResendConfig() {
  return {
    apiKey: process.env.RESEND_API_KEY || '',
    from: process.env.RESEND_FROM || 'Molino Pizza <commandes@loannvnrr.fr>',
    siteUrl: (process.env.SITE_URL || 'https://molino.loannvnrr.fr').replace(/\/$/, ''),
  };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatPrice(v: number): string {
  return v.toFixed(2).replace('.', ',') + ' €';
}

async function sendEmail(params: { to: string; subject: string; html: string }): Promise<boolean> {
  const { apiKey, from } = getResendConfig();
  const to = params.to.trim();
  if (!apiKey || !to || !to.includes('@')) return false;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: 'commandes@loannvnrr.fr',
        subject: params.subject,
        html: params.html,
      }),
    });
    if (!res.ok) {
      console.error('[Resend] Error:', res.status, await res.text().catch(() => ''));
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Resend] Network error:', err);
    return false;
  }
}

function wrapLayout(title: string, badge: string, contentHtml: string): string {
  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px 12px;background:#f5efe7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#221916;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e5d8c8;">
    <tr>
      <td style="background:#1a1412;padding:24px 28px;color:#faf6f0;">
        <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#e5a862;font-weight:700;">${escapeHtml(badge)}</p>
        <h1 style="margin:6px 0 0;font-family:Georgia,serif;font-size:26px;font-weight:600;color:#faf6f0;">${escapeHtml(title)}</h1>
        <p style="margin:6px 0 0;font-size:12px;color:#c7b9ac;">Molino Pizza · 5 Rue Sauffroy, 75017 Paris · 09 53 64 87 54</p>
      </td>
    </tr>
    <tr>
      <td style="padding:26px 28px;">
        ${contentHtml}
      </td>
    </tr>
    <tr>
      <td style="background:#faf6f0;padding:16px 28px;text-align:center;font-size:11px;color:#7a6b60;border-top:1px solid #efe6db;">
        Molino Pizza · 5 Rue Sauffroy, 75017 Paris · Pour toute question : 09 53 64 87 54
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendOrderReceiptEmail(order: Order): Promise<boolean> {
  if (!order.customer_email) return false;
  const { siteUrl } = getResendConfig();
  const trackUrl = `${siteUrl}/suivi/${encodeURIComponent(order.order_code)}`;

  const itemsHtml = order.items
    .map((item) => {
      const extras = item.extras?.length
        ? `<div style="font-size:12px;color:#35543b;margin-top:2px;">+ ${escapeHtml(
            item.extras.map((e) => e.name).join(', ')
          )}</div>`
        : '';
      const removed = item.removed?.length
        ? `<div style="font-size:12px;color:#b93824;margin-top:2px;">Sans : ${escapeHtml(
            item.removed.join(', ')
          )}</div>`
        : '';
      const cooking =
        item.cooking && item.cooking !== 'Normale'
          ? `<div style="font-size:12px;color:#665850;margin-top:2px;">Cuisson : ${escapeHtml(
              item.cooking
            )}</div>`
          : '';
      return `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #efe6db;font-size:14px;">
          <strong>${item.quantity}× ${escapeHtml(item.name)}</strong>${extras}${removed}${cooking}
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #efe6db;font-size:14px;text-align:right;white-space:nowrap;font-weight:600;">
          ${formatPrice(item.price * item.quantity)}
        </td>
      </tr>`;
    })
    .join('');

  const modeLabel = order.order_type === 'delivery' ? 'Livraison Paris 17e' : 'À emporter (5 Rue Sauffroy)';

  const html = wrapLayout(
    `Merci ${order.customer_name} !`,
    `Reçu de commande · ${order.order_code}`,
    `
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#4a3e37;">
        Votre commande <strong>${escapeHtml(order.order_code)}</strong> a bien été transmise en cuisine chez Molino Pizza.
      </p>
      <div style="background:#faf6f0;border-radius:12px;padding:12px 16px;margin-bottom:18px;font-size:13px;color:#3b2f2a;">
        <div><strong>Mode :</strong> ${modeLabel}</div>
        <div style="margin-top:4px;"><strong>Créneau souhaité :</strong> ${escapeHtml(order.requested_time)}</div>
        ${
          order.delivery_address
            ? `<div style="margin-top:4px;"><strong>Adresse :</strong> ${escapeHtml(order.delivery_address)}</div>`
            : ''
        }
      </div>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
        ${itemsHtml}
        <tr>
          <td style="padding:14px 0 4px;font-size:16px;font-weight:700;">Total à régler</td>
          <td style="padding:14px 0 4px;font-size:16px;font-weight:700;text-align:right;color:#b93824;">${formatPrice(order.total)}</td>
        </tr>
      </table>
      <p style="margin:4px 0 22px;font-size:12px;color:#7a6b60;text-align:right;">
        Règlement sur place ou à la livraison (CB / Espèces)
      </p>
      <div style="text-align:center;">
        <a href="${trackUrl}" style="display:inline-block;background:#b93824;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 24px;border-radius:999px;">
          Suivre ma commande en direct
        </a>
      </div>
    `
  );

  return sendEmail({
    to: order.customer_email,
    subject: `Reçu Molino Pizza — Commande ${order.order_code} (${formatPrice(order.total)})`,
    html,
  });
}

export async function sendOrderStatusEmail(order: Order): Promise<boolean> {
  if (!order.customer_email) return false;
  if (!['preparing', 'ready', 'cancelled'].includes(order.status)) return false;

  const { siteUrl } = getResendConfig();
  const trackUrl = `${siteUrl}/suivi/${encodeURIComponent(order.order_code)}`;

  const copy: Record<string, { subject: string; title: string; body: string }> = {
    preparing: {
      subject: `Votre pizza est au four ! (${order.order_code})`,
      title: 'Votre commande est au four !',
      body: `Bonne nouvelle ${order.customer_name} : le pizzaiolo vient d'enfourner votre commande <strong>${escapeHtml(
        order.order_code
      )}</strong>. Elle sera prête très bientôt !`,
    },
    ready: {
      subject: `Votre commande Molino Pizza ${order.order_code} est prête !`,
      title: 'Votre commande est prête !',
      body:
        order.order_type === 'delivery'
          ? `Bonjour ${escapeHtml(order.customer_name)}, votre commande <strong>${escapeHtml(
              order.order_code
            )}</strong> vient de sortir du four et est prête pour la livraison !`
          : `Bonjour ${escapeHtml(order.customer_name)}, votre commande <strong>${escapeHtml(
              order.order_code
            )}</strong> est bien chaude et vous attend au comptoir au <strong>5 Rue Sauffroy, 75017 Paris</strong> !`,
    },
    cancelled: {
      subject: `Commande ${order.order_code} annulée — Molino Pizza`,
      title: 'Commande annulée',
      body: `Bonjour ${escapeHtml(order.customer_name)}, votre commande <strong>${escapeHtml(
        order.order_code
      )}</strong> a été annulée. N'hésitez pas à nous appeler au <strong>09 53 64 87 54</strong> pour toute question.`,
    },
  };

  const c = copy[order.status];
  const html = wrapLayout(
    c.title,
    `Suivi commande · ${order.order_code}`,
    `
      <p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#3b2f2a;">${c.body}</p>
      <div style="text-align:center;">
        <a href="${trackUrl}" style="display:inline-block;background:#1a1412;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 24px;border-radius:999px;">
          Voir mon reçu (${escapeHtml(order.order_code)})
        </a>
      </div>
    `
  );

  return sendEmail({
    to: order.customer_email,
    subject: c.subject,
    html,
  });
}

export async function sendReservationReceivedEmail(res: Reservation): Promise<boolean> {
  if (!res.customer_email) return false;

  const html = wrapLayout(
    'Demande de réservation reçue',
    `Réservation · ${res.reservation_code}`,
    `
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#4a3e37;">
        Bonjour <strong>${escapeHtml(res.customer_name)}</strong>, nous avons bien reçu votre demande de table chez Molino Pizza. Vous recevrez un email dès sa confirmation par notre équipe.
      </p>
      <div style="background:#faf6f0;border-radius:12px;padding:14px 16px;font-size:14px;color:#221916;">
        <div><strong>Date :</strong> ${escapeHtml(res.date)} à ${escapeHtml(res.time)}</div>
        <div style="margin-top:4px;"><strong>Couverts :</strong> ${res.guests} personne(s)</div>
        ${res.notes ? `<div style="margin-top:4px;"><strong>Remarque :</strong> ${escapeHtml(res.notes)}</div>` : ''}
      </div>
    `
  );

  return sendEmail({
    to: res.customer_email,
    subject: `Demande de table reçue — Molino Pizza (${res.date} à ${res.time})`,
    html,
  });
}

export async function sendReservationStatusEmail(res: Reservation): Promise<boolean> {
  if (!res.customer_email) return false;
  if (!['confirmed', 'cancelled'].includes(res.status)) return false;

  const isConfirmed = res.status === 'confirmed';
  const html = wrapLayout(
    isConfirmed ? 'Votre table est confirmée !' : 'Réservation non disponible',
    `Réservation · ${res.reservation_code}`,
    `
      <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3b2f2a;">
        ${
          isConfirmed
            ? `Bonjour <strong>${escapeHtml(res.customer_name)}</strong>, nous avons le plaisir de vous confirmer votre table chez Molino Pizza !`
            : `Bonjour <strong>${escapeHtml(res.customer_name)}</strong>, nous sommes désolés mais nous ne pouvons malheureusement pas honorer votre demande de table sur ce créneau. Appelez-nous au <strong>09 53 64 87 54</strong> pour trouver un autre horaire.`
        }
      </p>
      <div style="background:#faf6f0;border-radius:12px;padding:14px 16px;font-size:14px;color:#221916;">
        <div><strong>Date :</strong> ${escapeHtml(res.date)} à ${escapeHtml(res.time)}</div>
        <div style="margin-top:4px;"><strong>Couverts :</strong> ${res.guests} personne(s)</div>
        <div style="margin-top:4px;"><strong>Adresse :</strong> 5 Rue Sauffroy, 75017 Paris</div>
      </div>
    `
  );

  return sendEmail({
    to: res.customer_email,
    subject: isConfirmed
      ? `Table confirmée — Molino Pizza (${res.date} à ${res.time})`
      : `Mise à jour réservation ${res.reservation_code} — Molino Pizza`,
    html,
  });
}
