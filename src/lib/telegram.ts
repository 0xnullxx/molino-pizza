import type { Order, Reservation } from './types';
import { getSettings } from './db';

function getTelegramConfig() {
  const settings = getSettings();
  return {
    token: process.env.TELEGRAM_BOT_TOKEN || '',
    adminChatId: process.env.TELEGRAM_ADMIN_CHAT_ID || settings.telegram_admin_chat_id || '',
    botUsername: process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || 'MolinoPizzaBOT',
  };
}

export async function telegramCall(method: string, payload: Record<string, unknown>) {
  const { token } = getTelegramConfig();
  if (!token) return null;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch (err) {
    console.error('[Telegram] error:', err);
    return null;
  }
}

function formatPrice(v: number) {
  return v.toFixed(2).replace('.', ',') + ' €';
}

export async function notifyAdminOrderTelegram(order: Order) {
  const { token, adminChatId } = getTelegramConfig();
  if (!token || !adminChatId) return;

  const lines = order.items
    .map((it) => {
      let s = `• <b>${it.quantity}× ${it.name}</b>`;
      if (it.extras?.length) s += ` (+ ${it.extras.map((e) => e.name).join(', ')})`;
      if (it.removed?.length) s += ` [SANS: ${it.removed.join(', ')}]`;
      if (it.cooking && it.cooking !== 'Normale') s += `\n   ↳ ${it.cooking}`;
      return s;
    })
    .join('\n');

  const text =
    `🍕 <b>Nouvelle commande ${order.order_code}</b>\n` +
    `👤 ${order.customer_name} · ${order.customer_phone}\n` +
    `📦 ${order.order_type === 'delivery' ? 'Livraison' : 'À emporter'} · <b>${order.requested_time}</b>\n` +
    (order.delivery_address ? `📍 ${order.delivery_address}\n` : '') +
    `\n${lines}\n\n` +
    (order.promo_code ? `🏷️ Promo ${order.promo_code} (-${formatPrice(order.discount_amount)})\n` : '') +
    `💶 <b>Total : ${formatPrice(order.total)}</b> (${order.payment_status === 'paid' ? 'Payé CB' : 'Sur place'})\n` +
    (order.notes ? `📝 Note : ${order.notes}` : '');

  await telegramCall('sendMessage', {
    chat_id: adminChatId,
    text,
    parse_mode: 'HTML',
    reply_markup: {
      inline_keyboard: [
        [
          { text: '🔥 Mettre au four', callback_data: `ord:${order.id}:preparing` },
          { text: '✅ Prête', callback_data: `ord:${order.id}:ready` },
        ],
        [
          { text: '🎉 Terminée', callback_data: `ord:${order.id}:completed` },
          { text: '❌ Annuler', callback_data: `ord:${order.id}:cancelled` },
        ],
      ],
    },
  });
}

export async function notifyAdminReservationTelegram(res: Reservation) {
  const { token, adminChatId } = getTelegramConfig();
  if (!token || !adminChatId) return;

  const text =
    `📅 <b>Nouvelle réservation ${res.reservation_code}</b>\n` +
    `👤 ${res.customer_name} · ${res.customer_phone}\n` +
    `🗓️ <b>${res.date} à ${res.time}</b> · <b>${res.guests} pers.</b>\n` +
    (res.notes ? `📝 ${res.notes}` : '');

  await telegramCall('sendMessage', {
    chat_id: adminChatId,
    text,
    parse_mode: 'HTML',
    reply_markup: {
      inline_keyboard: [
        [
          { text: '✅ Confirmer', callback_data: `res:${res.id}:confirmed` },
          { text: '❌ Refuser', callback_data: `res:${res.id}:cancelled` },
        ],
      ],
    },
  });
}

export async function notifyCustomerOrderCreatedTelegram(order: Order) {
  if (!order.telegram_chat_id) return;

  const itemsText = order.items
    .map((i) => `• ${i.quantity}× ${i.name} — ${formatPrice(i.price * i.quantity)}`)
    .join('\n');

  const siteUrl = (process.env.SITE_URL || 'https://molino.loannvnrr.fr').replace(/\/$/, '');
  const text =
    `🍕 <b>Commande confirmée — ${order.order_code}</b>\n\n` +
    `${itemsText}\n\n` +
    `💶 <b>Total : ${formatPrice(order.total)}</b>\n` +
    `⏱️ Créneau : ${order.requested_time}\n\n` +
    `Suivi en direct : ${siteUrl}/suivi/${encodeURIComponent(order.order_code)}\n` +
    `Vous recevrez ici les alertes automatiques dès la mise au four !`;

  await telegramCall('sendMessage', {
    chat_id: order.telegram_chat_id,
    text,
    parse_mode: 'HTML',
  });
}

export async function notifyCustomerOrderTelegram(order: Order) {
  if (!order.telegram_chat_id) return;

  const messages: Record<string, string> = {
    preparing: `🔥 <b>Votre commande ${order.order_code} est au four !</b>\nLe pizzaiolo vient d'enfourner votre pizza chez Molino Pizza.`,
    ready:
      order.order_type === 'delivery'
        ? `✅ <b>Votre commande ${order.order_code} est prête !</b>\nElle part en livraison vers votre adresse.`
        : `✅ <b>Votre commande ${order.order_code} est prête !</b>\nElle vous attend bien chaude au 5 Rue Sauffroy, Paris 17e.`,
    completed: `🍕 Merci pour votre visite chez Molino Pizza ! Buon appetito !`,
    cancelled: `❌ Votre commande ${order.order_code} a été annulée. Appelez le 09 53 64 87 54 pour toute question.`,
  };

  const text = messages[order.status];
  if (!text) return;

  await telegramCall('sendMessage', {
    chat_id: order.telegram_chat_id,
    text,
    parse_mode: 'HTML',
  });
}
