import { NextResponse } from 'next/server';
import { deletePromoCode, togglePromoCode } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }
  const { id } = await context.params;
  const body = await request.json();
  const promo = togglePromoCode(Number(id), Boolean(body.active));
  if (!promo) return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
  return NextResponse.json({ promo });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }
  const { id } = await context.params;
  const ok = deletePromoCode(Number(id));
  if (!ok) return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
