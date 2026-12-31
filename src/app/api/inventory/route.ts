import { NextResponse } from 'next/server';
import { createInventoryItem, listInventory } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }
    return NextResponse.json({ items: listInventory() });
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
    if (!body.name) {
      return NextResponse.json({ error: 'Nom requis' }, { status: 400 });
    }
    const item = createInventoryItem({
      name: String(body.name),
      quantity: Number(body.quantity) || 0,
      unit: String(body.unit || 'unités'),
      min_threshold: Number(body.min_threshold) || 5,
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erreur ajout stock' },
      { status: 400 }
    );
  }
}
