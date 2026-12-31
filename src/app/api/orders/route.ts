import { NextResponse } from 'next/server';
import { createOrder, getSettings, listOrders } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }
    return NextResponse.json({ orders: listOrders() });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erreur serveur' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const settings = getSettings();
    if (!settings.orders_enabled) {
      return NextResponse.json(
        { error: 'Les commandes en ligne sont momentanément suspendues.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    if (!body.customer_name || !body.customer_phone || !Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { error: 'Veuillez renseigner votre nom, téléphone et au moins un article.' },
        { status: 400 }
      );
    }
    if (body.order_type === 'delivery' && !String(body.delivery_address || '').trim()) {
      return NextResponse.json(
        { error: "Veuillez indiquer votre adresse de livraison." },
        { status: 400 }
      );
    }

    const order = createOrder({
      customer_name: String(body.customer_name),
      customer_phone: String(body.customer_phone),
      customer_email: body.customer_email ? String(body.customer_email) : '',
      order_type: body.order_type === 'delivery' ? 'delivery' : 'pickup',
      delivery_address: body.delivery_address ? String(body.delivery_address) : '',
      requested_time: body.requested_time ? String(body.requested_time) : 'Dès que possible',
      items: body.items,
      notes: body.notes ? String(body.notes) : '',
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Impossible de créer la commande' },
      { status: 400 }
    );
  }
}
