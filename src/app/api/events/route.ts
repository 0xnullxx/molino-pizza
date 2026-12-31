import { NextResponse } from 'next/server';
import { getSettings } from '@/lib/db';
import { sendNtfyNotification } from '@/lib/notify';
import { telegramCall } from '@/lib/telegram';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();
    const date = String(body.date || '').trim();
    const pizzas = Number(body.pizzas) || 15;
    const details = String(body.details || '').trim();

    if (!name || !phone || !date) {
      return NextResponse.json(
        { error: 'Veuillez renseigner votre nom, téléphone et date souhaitée.' },
        { status: 400 }
      );
    }

    const settings = getSettings();
    const summary =
      `🎉 Demande Événement / Grande commande (${pizzas} pizzas)\n` +
      `👤 ${name} · ${phone}${email ? ` · ${email}` : ''}\n` +
      `📅 Date : ${date}\n` +
      (details ? `📝 ${details}` : '');

    if (settings.ntfy_topic) {
      void sendNtfyNotification({
        topic: settings.ntfy_topic,
        title: `Demande Événement (${pizzas} pizzas) — ${name}`,
        message: summary,
        priority: 'high',
        tags: 'tada,pizza',
      });
    }

    const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID || settings.telegram_admin_chat_id || '';
    if (adminChatId) {
      void telegramCall('sendMessage', {
        chat_id: adminChatId,
        text: `<b>${summary}</b>`,
        parse_mode: 'HTML',
      });
    }

    return NextResponse.json({ received: true }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erreur serveur' },
      { status: 500 }
    );
  }
}
