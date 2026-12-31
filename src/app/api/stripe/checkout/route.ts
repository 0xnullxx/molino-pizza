import { NextResponse } from 'next/server';
import { getOrderByCode } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ enabled: Boolean(process.env.STRIPE_SECRET_KEY) });
}

export async function POST(request: Request) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    return NextResponse.json(
      { error: 'Paiement en ligne Stripe non configuré (ajoutez STRIPE_SECRET_KEY dans Coolify).' },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const order = getOrderByCode(String(body.order_code || ''));
    if (!order) {
      return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 });
    }

    const siteUrl = (process.env.SITE_URL || 'https://molino.loannvnrr.fr').replace(/\/$/, '');
    const params = new URLSearchParams();
    params.set('mode', 'payment');
    params.set('success_url', `${siteUrl}/suivi/${encodeURIComponent(order.order_code)}?paid=1`);
    params.set('cancel_url', `${siteUrl}/suivi/${encodeURIComponent(order.order_code)}?paid=0`);
    params.set('line_items[0][price_data][currency]', 'eur');
    params.set('line_items[0][price_data][unit_amount]', String(Math.round(order.total * 100)));
    params.set(
      'line_items[0][price_data][product_data][name]',
      `Molino Pizza — Commande ${order.order_code}`
    );
    params.set('line_items[0][quantity]', '1');
    if (order.customer_email) {
      params.set('customer_email', order.customer_email);
    }
    params.set('metadata[order_code]', order.order_code);

    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });
    const session = await res.json();
    if (!res.ok || !session.url) {
      return NextResponse.json(
        { error: session.error?.message || 'Erreur création session Stripe' },
        { status: 400 }
      );
    }

    return NextResponse.json({ url: session.url });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erreur Stripe' },
      { status: 500 }
    );
  }
}
