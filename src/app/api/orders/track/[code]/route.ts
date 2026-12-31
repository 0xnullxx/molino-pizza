import { NextResponse } from 'next/server';
import { getOrderByCode, getSettings } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const order = getOrderByCode(code);
    if (!order) {
      return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 });
    }
    const settings = getSettings();
    return NextResponse.json({
      order: {
        order_code: order.order_code,
        customer_name: order.customer_name,
        order_type: order.order_type,
        requested_time: order.requested_time,
        items: order.items,
        total: order.total,
        notes: order.notes,
        status: order.status,
        created_at: order.created_at,
      },
      prep_time_minutes: settings.prep_time_minutes,
      whatsapp_phone: settings.whatsapp_phone,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erreur serveur' },
      { status: 500 }
    );
  }
}
