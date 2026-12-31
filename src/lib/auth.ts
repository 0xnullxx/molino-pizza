import crypto from 'crypto';
import { cookies } from 'next/headers';

const COOKIE_NAME = 'molino_admin_session';

function getSecret(): string {
  return process.env.ADMIN_SECRET || 'molino-pizza-paris17-dev-secret-change-in-prod';
}

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || 'molino2026';
}

export function createSessionToken(): string {
  const payload = `admin:${Date.now()}`;
  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
  return Buffer.from(`${payload}.${sig}`).toString('base64url');
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  try {
    const decoded = Buffer.from(token, 'base64url').toString('utf8');
    const lastDot = decoded.lastIndexOf('.');
    if (lastDot === -1) return false;
    const payload = decoded.slice(0, lastDot);
    const sig = decoded.slice(lastDot + 1);
    const expected = crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function getAdminCookieName(): string {
  return COOKIE_NAME;
}
