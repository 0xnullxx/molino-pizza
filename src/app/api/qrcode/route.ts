import { NextResponse } from 'next/server';
import QRCode from 'qrcode';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const target =
    searchParams.get('url') ||
    `${(process.env.SITE_URL || 'https://molino.loannvnrr.fr').replace(/\/$/, '')}/?promo=DIRECT10#carte`;

  const svg = await QRCode.toString(target, {
    type: 'svg',
    margin: 2,
    width: 260,
    color: { dark: '#1a1412', light: '#ffffff' },
  });

  return new NextResponse(svg, {
    headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' },
  });
}
