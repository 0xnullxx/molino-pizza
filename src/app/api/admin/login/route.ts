import { NextResponse } from 'next/server';
import {
  createSessionToken,
  getAdminCookieName,
  getAdminPassword,
  isAdminAuthenticated,
} from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({ authenticated });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const password = String(body.password || '');
    if (password !== getAdminPassword()) {
      return NextResponse.json({ error: 'Mot de passe incorrect.' }, { status: 401 });
    }
    const token = createSessionToken();
    const res = NextResponse.json({ authenticated: true });
    res.cookies.set(getAdminCookieName(), token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Requête invalide' }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(getAdminCookieName(), '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return res;
}
