import { NextResponse } from 'next/server';
import { updateReservationStatus } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/auth';
import type { ReservationStatus } from '@/lib/types';
import { sendReservationStatusEmail } from '@/lib/email';

export const dynamic = 'force-dynamic';

const VALID_STATUSES: ReservationStatus[] = ['pending', 'confirmed', 'seated', 'completed', 'cancelled'];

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
    const reservation = updateReservationStatus(Number(id), body.status);
    if (!reservation) {
      return NextResponse.json({ error: 'Réservation introuvable' }, { status: 404 });
    }
    if (reservation.customer_email) {
      void sendReservationStatusEmail(reservation);
    }
    return NextResponse.json({ reservation });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erreur mise à jour réservation' },
      { status: 500 }
    );
  }
}
