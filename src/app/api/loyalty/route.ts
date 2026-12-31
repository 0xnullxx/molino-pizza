import { NextResponse } from 'next/server';
import { getLoyaltyByPhone, listLoyaltyAccounts } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const phone = searchParams.get('phone');
  if (phone) {
    return NextResponse.json({ account: getLoyaltyByPhone(phone) });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }
  return NextResponse.json({ accounts: listLoyaltyAccounts() });
}
