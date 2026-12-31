import { NextResponse } from 'next/server';
import { deleteInventoryItem, updateInventoryItem } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/auth';

export const dynamic = 'force-dynamic';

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
    const updated = updateInventoryItem(Number(id), body);
    if (!updated) {
      return NextResponse.json({ error: 'Ingrédient introuvable' }, { status: 404 });
    }
    return NextResponse.json({ item: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erreur mise à jour stock' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }
    const { id } = await context.params;
    const ok = deleteInventoryItem(Number(id));
    if (!ok) {
      return NextResponse.json({ error: 'Ingrédient introuvable' }, { status: 404 });
    }
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erreur suppression' },
      { status: 500 }
    );
  }
}
