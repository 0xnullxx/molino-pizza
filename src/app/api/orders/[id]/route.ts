import { NextResponse } from 'next/server';
import { updateOrderStatus } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/auth';
import type { OrderStatus } from '@/lib/types';
import { sendOrderStatusEmail } from '@/lib/email';
import { notifyCustomerOrderTelegram } from '@/lib/telegram';

export const dynamic = 'force-dynamic';

const VALID_STATUSES: OrderStatus[] = ['pending', 'preparing', 'ready', 'completed', 'cancelled'];

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }
    const { id } = await context.params;
    const body = await request.json();
    if (!VALID_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: 'Statut invalide' }, { status: 400 });
    }
    const order = updateOrderStatus(Number(id), body.status);
    if (!order) {
      return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 });
    }
    if (order.customer_email) {
      void sendOrderStatusEmail(order);
    }
    void notifyCustomerOrderTelegram(order);
    return NextResponse.json({ order });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erreur mise à jour commande' },
      { status: 500 }
    );
  }
}
