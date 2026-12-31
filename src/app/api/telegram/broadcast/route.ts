import { NextResponse } from 'next/server';
import { listTelegramSubscribers } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/auth';
import { telegramCall } from '@/lib/telegram';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }
  const subscribers = listTelegramSubscribers();
  return NextResponse.json({
    configured: Boolean(process.env.TELEGRAM_BOT_TOKEN),
    subscribers_count: subscribers.length,
  });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }
  if (!process.env.TELEGRAM_BOT_TOKEN) {
    return NextResponse.json(
      { error: 'Ajoutez TELEGRAM_BOT_TOKEN dans Coolify pour activer la diffusion Telegram.' },
      { status: 503 }
    );
  }
  const body = await request.json();
  const message = String(body.message || '').trim();
  if (!message) {
    return NextResponse.json({ error: 'Message vide' }, { status: 400 });
  }

  const subscribers = listTelegramSubscribers();
  let sent = 0;
  for (const sub of subscribers) {
    const res = await telegramCall('sendMessage', {
      chat_id: sub.chat_id,
      text: `🍕 <b>Molino Pizza</b>\n\n${message}`,
      parse_mode: 'HTML',
    });
    if (res?.ok) sent++;
  }

  return NextResponse.json({ sent, total: subscribers.length });
}
