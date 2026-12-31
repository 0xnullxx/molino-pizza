import { NextResponse } from 'next/server';
import {
  getOrderByCode,
  getSettings,
  linkCustomerTelegramById,
  linkOrderTelegramChat,
  setTelegramAdminChatId,
  updateOrderStatus,
  updateReservationStatus,
  upsertTelegramSubscriber,
} from '@/lib/db';
import { getAdminPassword } from '@/lib/auth';
import { notifyCustomerOrderTelegram, telegramCall } from '@/lib/telegram';
import { sendOrderStatusEmail, sendReservationStatusEmail } from '@/lib/email';
import type { OrderStatus, ReservationStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

function formatPrice(v: number) {
  return v.toFixed(2).replace('.', ',') + ' €';
}

export async function POST(request: Request) {
  try {
    const update = await request.json();

    // 1. Inline button clicks from pizzaiolo
    if (update.callback_query) {
      const cb = update.callback_query;
      const chatId = String(cb.message?.chat?.id || '');
      const settings = getSettings();
      const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID || settings.telegram_admin_chat_id || '';

      if (adminChatId && chatId !== adminChatId) {
        await telegramCall('answerCallbackQuery', {
          callback_query_id: cb.id,
          text: 'Non autorisé.',
        });
        return NextResponse.json({ ok: true });
      }

      const [kind, idStr, nextStatus] = String(cb.data || '').split(':');
      if (kind === 'ord') {
        const updated = updateOrderStatus(Number(idStr), nextStatus as OrderStatus);
        if (updated) {
          void sendOrderStatusEmail(updated);
          void notifyCustomerOrderTelegram(updated);
          await telegramCall('answerCallbackQuery', {
            callback_query_id: cb.id,
            text: `Commande ${updated.order_code} → ${nextStatus}`,
          });
          await telegramCall('sendMessage', {
            chat_id: chatId,
            text: `✅ <b>${updated.order_code}</b> passée en statut <b>${nextStatus}</b> (client notifié).`,
            parse_mode: 'HTML',
          });
        }
      } else if (kind === 'res') {
        const updated = updateReservationStatus(Number(idStr), nextStatus as ReservationStatus);
        if (updated) {
          void sendReservationStatusEmail(updated);
          await telegramCall('answerCallbackQuery', {
            callback_query_id: cb.id,
            text: `Réservation ${updated.reservation_code} → ${nextStatus}`,
          });
          await telegramCall('sendMessage', {
            chat_id: chatId,
            text: `✅ Réservation <b>${updated.reservation_code}</b> (${updated.customer_name}) → <b>${nextStatus}</b>.`,
            parse_mode: 'HTML',
          });
        }
      }

      return NextResponse.json({ ok: true });
    }

    // 2. Incoming text commands
    if (update.message?.text) {
      const msg = update.message;
      const chatId = String(msg.chat.id);
      const text = String(msg.text).trim();
      const firstName = String(msg.from?.first_name || '');
      const username = String(msg.from?.username || '');

      // Pizzaiolo pairing: /admin <ADMIN_PASSWORD>
      if (text.startsWith('/admin')) {
        const pass = text.replace(/^\/admin\s*/, '').trim();
        if (pass && pass === getAdminPassword()) {
          setTelegramAdminChatId(chatId);
          await telegramCall('sendMessage', {
            chat_id: chatId,
            parse_mode: 'HTML',
            text:
              `👨‍🍳 <b>Compte Pizzaiolo connecté !</b>\n\n` +
              `Vous recevrez désormais ici toutes les nouvelles commandes et réservations Molino Pizza avec les boutons <i>Mettre au four / Prête / Confirmer</i>.`,
          });
        } else {
          await telegramCall('sendMessage', {
            chat_id: chatId,
            text: '❌ Mot de passe incorrect. Utilisez : /admin <mot_de_passe>',
          });
        }
        return NextResponse.json({ ok: true });
      }

      upsertTelegramSubscriber(chatId, username, firstName);

      if (text.startsWith('/start')) {
        const parts = text.split(/\s+/);
        const param = parts[1] || '';

        if (param.toUpperCase().startsWith('CUST-')) {
          const cid = Number(param.slice(5));
          const cust = Number.isFinite(cid) ? linkCustomerTelegramById(cid, chatId) : null;
          if (cust) {
            await telegramCall('sendMessage', {
              chat_id: chatId,
              parse_mode: 'HTML',
              text:
                `✅ <b>Alertes automatiques activées pour ${cust.name} !</b>\n\n` +
                `Désormais, à chaque nouvelle commande chez Molino Pizza, vous recevrez automatiquement ici votre ticket de caisse et les alertes <i>Au four / Prête</i> sans rien avoir à cliquer !`,
            });
            return NextResponse.json({ ok: true });
          }
        }

        if (param.toUpperCase().startsWith('MOL-')) {
          const order = linkOrderTelegramChat(param, chatId) || getOrderByCode(param);
          if (order) {
            const itemsText = order.items
              .map((i) => `• ${i.quantity}× ${i.name} — ${formatPrice(i.price * i.quantity)}`)
              .join('\n');
            await telegramCall('sendMessage', {
              chat_id: chatId,
              parse_mode: 'HTML',
              text:
                `🍕 <b>Ticket Molino Pizza — ${order.order_code}</b>\n\n` +
                `${itemsText}\n\n` +
                `💶 <b>Total : ${formatPrice(order.total)}</b>\n` +
                `⏱️ Créneau : ${order.requested_time}\n\n` +
                `Vous recevrez ici une alerte automatique dès que votre pizza passe au four puis quand elle est prête !`,
            });
            return NextResponse.json({ ok: true });
          }
        }

        const siteUrl = (process.env.SITE_URL || 'https://molino.loannvnrr.fr').replace(/\/$/, '');
        await telegramCall('sendMessage', {
          chat_id: chatId,
          parse_mode: 'HTML',
          text:
            `🍕 <b>Bienvenue chez Molino Pizza (Paris 17e) !</b>\n\n` +
            `Vous êtes désormais abonné(e) aux actus & promos exclusives de la pizzeria.\n` +
            `🎁 Utilisez le code <b>DIRECT10</b> (-10 %) sur votre commande directe :\n${siteUrl}`,
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[Telegram webhook] error:', err);
    return NextResponse.json({ ok: true });
  }
}
