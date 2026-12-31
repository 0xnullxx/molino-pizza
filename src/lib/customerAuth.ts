import crypto from 'crypto';
import { cookies } from 'next/headers';

const CUSTOMER_COOKIE = 'molino_customer_session';

function getSecret(): string {
  return process.env.ADMIN_SECRET || 'molino-pizza-paris17-dev-secret-change-in-prod';
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function createCustomerToken(customerId: number): string {
  const payload = `cust:${customerId}:${Date.now()}`;
  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
  return Buffer.from(`${payload}.${sig}`).toString('base64url');
}

export function verifyCustomerToken(token: string | undefined): number | null {
  if (!token) return null;
  try {
    const decoded = Buffer.from(token, 'base64url').toString('utf8');
    const lastDot = decoded.lastIndexOf('.');
    if (lastDot === -1) return null;
    const payload = decoded.slice(0, lastDot);
    const sig = decoded.slice(lastDot + 1);
    const expected = crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const parts = payload.split(':');
    if (parts[0] !== 'cust') return null;
    const id = Number(parts[1]);
    return Number.isFinite(id) ? id : null;
  } catch {
    return null;
  }
}

export async function getAuthenticatedCustomerId(): Promise<number | null> {
  const store = await cookies();
  return verifyCustomerToken(store.get(CUSTOMER_COOKIE)?.value);
}

export function getCustomerCookieName(): string {
  return CUSTOMER_COOKIE;
}
