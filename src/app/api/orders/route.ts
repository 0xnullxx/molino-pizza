import { NextResponse } from 'next/server';
import { createOrder, getSettings, getTodaySlotUsage, listOrders } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/auth';
import { sendNtfyNotification } from '@/lib/notify';
import { sendOrderReceiptEmail } from '@/lib/email';
import { notifyAdminOrderTelegram, notifyCustomerOrderCreatedTelegram } from '@/lib/telegram';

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

    const requestedTime = body.requested_time ? String(body.requested_time) : 'Dès que possible';
    if (requestedTime !== 'Dès que possible') {
      const usage = getTodaySlotUsage();
      if ((usage[requestedTime] || 0) >= (settings.max_pizzas_per_slot || 8)) {
        return NextResponse.json(
          { error: `Le créneau ${requestedTime} est complet. Veuillez choisir un autre horaire.` },
          { status: 409 }
        );
      }
    }

    const { order, loyalty } = createOrder({
      customer_name: String(body.customer_name),
      customer_phone: String(body.customer_phone),
      customer_email: body.customer_email ? String(body.customer_email) : '',
      order_type: body.order_type === 'delivery' ? 'delivery' : 'pickup',
      delivery_address: body.delivery_address ? String(body.delivery_address) : '',
      requested_time: requestedTime,
      promo_code: body.promo_code ? String(body.promo_code) : '',
      redeem_loyalty: Boolean(body.redeem_loyalty),
      payment_method: ['onsite', 'stripe', 'apple_pay', 'google_pay', 'paypal'].includes(
        String(body.payment_method)
      )
        ? body.payment_method
        : 'onsite',
      items: body.items,
      notes: body.notes ? String(body.notes) : '',
    });

    if (settings.ntfy_topic) {
      const summary = order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ');
      void sendNtfyNotification({
        topic: settings.ntfy_topic,
        title: `Nouvelle commande ${order.order_code} (${order.total.toFixed(2)} €)`,
        message: `${order.customer_name} (${order.customer_phone}) · ${
          order.order_type === 'delivery' ? 'Livraison' : 'À emporter'
        } ${order.requested_time}\n${summary}`,
        priority: 'urgent',
        tags: 'pizza,bell',
      });
    }

    if (order.customer_email) {
      void sendOrderReceiptEmail(order);
    }
    void notifyAdminOrderTelegram(order);
    if (order.telegram_chat_id) {
      void notifyCustomerOrderCreatedTelegram(order);
    }

    return NextResponse.json({ order, loyalty }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Impossible de créer la commande' },
      { status: 400 }
    );
  }
}
