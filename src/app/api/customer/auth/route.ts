import { NextResponse } from 'next/server';
import {
  createCustomer,
  getCustomerByEmail,
  getCustomerById,
  getLoyaltyByPhone,
  listOrdersForCustomer,
} from '@/lib/db';
import {
  createCustomerToken,
  getAuthenticatedCustomerId,
  getCustomerCookieName,
  hashPassword,
  verifyPassword,
} from '@/lib/customerAuth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const cid = await getAuthenticatedCustomerId();
  if (!cid) return NextResponse.json({ customer: null });
  const customer = getCustomerById(cid);
  if (!customer) return NextResponse.json({ customer: null });

  const loyalty = getLoyaltyByPhone(customer.phone);
  const orders = listOrdersForCustomer(customer.email, customer.phone);
  return NextResponse.json({ customer, loyalty, orders });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const mode = body.mode === 'register' ? 'register' : 'login';
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !email.includes('@') || password.length < 6) {
      return NextResponse.json(
        { error: 'Email valide et mot de passe (6 caractères min.) requis.' },
        { status: 400 }
      );
    }

    let customerId: number;

    if (mode === 'register') {
      const name = String(body.name || '').trim();
      const phone = String(body.phone || '').trim();
      const default_address = String(body.default_address || '').trim();
      if (!name || !phone) {
        return NextResponse.json(
          { error: 'Veuillez renseigner votre nom et numéro de téléphone.' },
          { status: 400 }
        );
      }
      if (getCustomerByEmail(email)) {
        return NextResponse.json(
          { error: 'Un compte existe déjà avec cet email. Connectez-vous.' },
          { status: 409 }
        );
      }
      const created = createCustomer({
        email,
        password_hash: hashPassword(password),
        name,
        phone,
        default_address,
      });
      customerId = created.id;
    } else {
      const found = getCustomerByEmail(email);
      if (!found || !verifyPassword(password, found.password_hash)) {
        return NextResponse.json(
          { error: 'Email ou mot de passe incorrect.' },
          { status: 401 }
        );
      }
      customerId = found.id;
    }

    const customer = getCustomerById(customerId)!;
    const loyalty = getLoyaltyByPhone(customer.phone);
    const orders = listOrdersForCustomer(customer.email, customer.phone);
    const token = createCustomerToken(customerId);

    const res = NextResponse.json({ customer, loyalty, orders });
    res.cookies.set(getCustomerCookieName(), token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erreur authentification' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ loggedOut: true });
  res.cookies.set(getCustomerCookieName(), '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return res;
}
