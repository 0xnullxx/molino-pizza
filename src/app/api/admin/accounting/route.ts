import { NextResponse } from 'next/server';
import { listOrders } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/auth';

export const dynamic = 'force-dynamic';

function parseSqliteDate(s: string): Date {
  const normalized = s.includes('T') ? s : s.replace(' ', 'T') + 'Z';
  return new Date(normalized);
}

export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const format = searchParams.get('format');
  const allOrders = listOrders(1000);
  const validOrders = allOrders.filter((o) => o.status !== 'cancelled');

  if (format === 'csv') {
    const header = [
      'Date',
      'Code',
      'Client',
      'Telephone',
      'Mode',
      'Paiement',
      'Statut',
      'CodePromo',
      'RemiseEUR',
      'TotalHT_EUR',
      'TVA10_EUR',
      'TotalTTC_EUR',
    ].join(';');

    const rows = validOrders.map((o) => {
      const ttc = o.total;
      const ht = Number((ttc / 1.1).toFixed(2));
      const tva = Number((ttc - ht).toFixed(2));
      const safe = (v: string) => `"${String(v || '').replace(/"/g, '""')}"`;
      return [
        safe(o.created_at),
        safe(o.order_code),
        safe(o.customer_name),
        safe(o.customer_phone),
        safe(o.order_type === 'delivery' ? 'Livraison' : 'A emporter'),
        safe(o.payment_status === 'paid' ? 'CB Stripe' : 'Sur place'),
        safe(o.status),
        safe(o.promo_code),
        o.discount_amount.toFixed(2).replace('.', ','),
        ht.toFixed(2).replace('.', ','),
        tva.toFixed(2).replace('.', ','),
        ttc.toFixed(2).replace('.', ','),
      ].join(';');
    });

    const csv = '\uFEFF' + [header, ...rows].join('\n');
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="molino-pizza-compta-${new Date()
          .toISOString()
          .slice(0, 10)}.csv"`,
      },
    });
  }

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const sevenDaysAgo = now.getTime() - 7 * 86400 * 1000;
  const thirtyDaysAgo = now.getTime() - 30 * 86400 * 1000;

  let revToday = 0;
  let rev7d = 0;
  let rev30d = 0;
  let revTotal = 0;
  let totalDiscount = 0;
  let pickupCount = 0;
  let deliveryCount = 0;
  const itemCounts = new Map<string, { name: string; qty: number; revenue: number }>();

  for (const o of validOrders) {
    const t = parseSqliteDate(o.created_at).getTime();
    revTotal += o.total;
    totalDiscount += o.discount_amount;
    if (t >= startOfDay) revToday += o.total;
    if (t >= sevenDaysAgo) rev7d += o.total;
    if (t >= thirtyDaysAgo) rev30d += o.total;
    if (o.order_type === 'delivery') deliveryCount++;
    else pickupCount++;

    for (const it of o.items) {
      const prev = itemCounts.get(it.name) || { name: it.name, qty: 0, revenue: 0 };
      prev.qty += it.quantity;
      prev.revenue += it.price * it.quantity;
      itemCounts.set(it.name, prev);
    }
  }

  const topItems = Array.from(itemCounts.values())
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 6);

  const avgBasket = validOrders.length > 0 ? revTotal / validOrders.length : 0;
  const htTotal = revTotal / 1.1;
  const tvaTotal = revTotal - htTotal;

  return NextResponse.json({
    ordersCount: validOrders.length,
    cancelledCount: allOrders.length - validOrders.length,
    revToday: Number(revToday.toFixed(2)),
    rev7d: Number(rev7d.toFixed(2)),
    rev30d: Number(rev30d.toFixed(2)),
    revTotal: Number(revTotal.toFixed(2)),
    htTotal: Number(htTotal.toFixed(2)),
    tvaTotal: Number(tvaTotal.toFixed(2)),
    avgBasket: Number(avgBasket.toFixed(2)),
    totalDiscount: Number(totalDiscount.toFixed(2)),
    pickupCount,
    deliveryCount,
    topItems,
  });
}
