import { NextResponse } from 'next/server';
import { createReservation, getSettings, listReservations } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }
    return NextResponse.json({ reservations: listReservations() });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erreur serveur' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const settings = getSettings();
    if (!settings.reservations_enabled) {
      return NextResponse.json(
        { error: 'Les réservations en ligne sont momentanément fermées.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    if (!body.customer_name || !body.customer_phone || !body.date || !body.time) {
      return NextResponse.json(
        { error: 'Veuillez renseigner votre nom, téléphone, date et heure.' },
        { status: 400 }
      );
    }

    const reservation = createReservation({
      customer_name: String(body.customer_name),
      customer_phone: String(body.customer_phone),
      customer_email: body.customer_email ? String(body.customer_email) : '',
      date: String(body.date),
      time: String(body.time),
      guests: Number(body.guests) || 2,
      notes: body.notes ? String(body.notes) : '',
    });

    return NextResponse.json({ reservation }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Impossible de créer la réservation' },
      { status: 400 }
    );
  }
}
