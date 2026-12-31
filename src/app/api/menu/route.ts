import { NextResponse } from 'next/server';
import { createMenuItem, getMenuItems } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeAll = searchParams.get('all') === '1';
    if (includeAll) {
      const authed = await isAdminAuthenticated();
      if (!authed) {
        return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
      }
      return NextResponse.json({ items: getMenuItems(false) });
    }
    return NextResponse.json({ items: getMenuItems(true) });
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
    if (!body.name || !body.category || !body.description || body.price === undefined) {
      return NextResponse.json({ error: 'Champs requis manquants' }, { status: 400 });
    }
    const item = createMenuItem({
      name: String(body.name),
      category: String(body.category),
      description: String(body.description),
      price: Number(body.price),
      badge: body.badge ? String(body.badge) : null,
      vegetarian: Boolean(body.vegetarian),
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erreur création article' },
      { status: 500 }
    );
  }
}
