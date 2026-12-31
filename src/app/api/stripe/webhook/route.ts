import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getSettings, markOrderPaid } from '@/lib/db';
import { telegramCall } from '@/lib/telegram';

export const dynamic = 'force-dynamic';

function verifyStripeSignature(payload: string, header: string, secret: string): boolean {
  try {
    const parts = Object.fromEntries(
      header.split(',').map((kv) => {
        const [k, v] = kv.split('=');
        return [k.trim(), v?.trim() || ''];
      })
    );
    const timestamp = parts.t;
    const signature = parts.v1;
    if (!timestamp || !signature) return false;
    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${timestamp}.${payload}`)
      .digest('hex');
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';
  const sigHeader = request.headers.get('stripe-signature') || '';

  if (webhookSecret && !verifyStripeSignature(rawBody, sigHeader, webhookSecret)) {
    return NextResponse.json({ error: 'Signature Stripe invalide' }, { status: 400 });
  }

  try {
    const event = JSON.parse(rawBody);
    if (event.type === 'checkout.session.completed') {
      const orderCode = event.data?.object?.metadata?.order_code;
      if (orderCode) {
        const updated = markOrderPaid(String(orderCode));
        if (updated) {
          const settings = getSettings();
          const adminChatId =
            process.env.TELEGRAM_ADMIN_CHAT_ID || settings.telegram_admin_chat_id || '';
          if (adminChatId) {
            void telegramCall('sendMessage', {
              chat_id: adminChatId,
              parse_mode: 'HTML',
              text: `💳 <b>Paiement CB confirmé</b> pour la commande <b>${updated.order_code}</b> (${updated.total
                .toFixed(2)
                .replace('.', ',')} €).`,
            });
          }
        }
      }
    }
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: 'Payload invalide' }, { status: 400 });
  }
}
