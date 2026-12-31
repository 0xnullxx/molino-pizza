import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { sendNtfyNotification } from '@/lib/notify';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }
  const body = await request.json();
  const topic = String(body.topic || '').trim();
  const res = await sendNtfyNotification({
    topic,
    title: 'Molino Pizza — Test notification',
    message: 'Les alertes commandes et réservations fonctionnent parfaitement sur ce téléphone !',
    priority: 'high',
    tags: 'pizza,white_check_mark',
  });
  if (!res.ok) {
    return NextResponse.json({ error: res.error || 'Échec envoi ntfy' }, { status: 400 });
  }
  return NextResponse.json({ sent: true });
}
