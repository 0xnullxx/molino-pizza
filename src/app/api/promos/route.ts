import { NextResponse } from 'next/server';
import { createPromoCode, listPromoCodes, validatePromoCode } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    if (code !== null) {
      const subtotal = Number(searchParams.get('subtotal') || '0');
      const result = validatePromoCode(code, subtotal);
      return NextResponse.json(result);
    }
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }
    return NextResponse.json({ promos: listPromoCodes() });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erreur serveur' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }
    const body = await request.json();
    if (!body.code) {
      return NextResponse.json({ error: 'Code requis' }, { status: 400 });
    }
    const promo = createPromoCode({
      code: String(body.code),
      discount_percent: Number(body.discount_percent) || 10,
      min_order: Number(body.min_order) || 0,
    });
    return NextResponse.json({ promo }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erreur création code promo' },
      { status: 400 }
    );
  }
}
