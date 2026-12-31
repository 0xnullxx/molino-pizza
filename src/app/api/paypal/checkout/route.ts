import { NextResponse } from 'next/server';
import { getOrderByCode } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const clientId = process.env.PAYPAL_CLIENT_ID || '';
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET || '';
  if (!clientId || !clientSecret) {
    return NextResponse.json(
      { error: 'PayPal non configuré (ajoutez PAYPAL_CLIENT_ID et PAYPAL_CLIENT_SECRET dans Coolify).' },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const order = getOrderByCode(String(body.order_code || ''));
    if (!order) {
      return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 });
    }

    const baseUrl =
      process.env.PAYPAL_MODE === 'sandbox'
        ? 'https://api-m.sandbox.paypal.com'
        : 'https://api-m.paypal.com';

    const authRes = await fetch(`${baseUrl}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });
    const authData = await authRes.json();
    if (!authRes.ok || !authData.access_token) {
      return NextResponse.json({ error: 'Erreur authentification PayPal' }, { status: 502 });
    }

    const siteUrl = (process.env.SITE_URL || 'https://molino.loannvnrr.fr').replace(/\/$/, '');
    const orderRes = await fetch(`${baseUrl}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authData.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [
          {
            reference_id: order.order_code,
            description: `Molino Pizza — Commande ${order.order_code}`,
            amount: {
              currency_code: 'EUR',
              value: order.total.toFixed(2),
            },
          },
        ],
        application_context: {
          brand_name: 'Molino Pizza',
          return_url: `${siteUrl}/suivi/${encodeURIComponent(order.order_code)}?paid=1`,
          cancel_url: `${siteUrl}/suivi/${encodeURIComponent(order.order_code)}?paid=0`,
        },
      }),
    });
    const ppOrder = await orderRes.json();
    const approveLink = (ppOrder.links || []).find(
      (l: { rel: string; href: string }) => l.rel === 'approve'
    )?.href;

    if (!orderRes.ok || !approveLink) {
      return NextResponse.json({ error: 'Erreur création commande PayPal' }, { status: 400 });
    }

    return NextResponse.json({ url: approveLink });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erreur PayPal' },
      { status: 500 }
    );
  }
}
