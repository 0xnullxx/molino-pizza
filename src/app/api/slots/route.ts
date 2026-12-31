import { NextResponse } from 'next/server';
import { getSettings, getTodaySlotUsage } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const settings = getSettings();
  const usage = getTodaySlotUsage();
  const max = settings.max_pizzas_per_slot || 8;
  const fullSlots = Object.entries(usage)
    .filter(([slot, count]) => slot !== 'Dès que possible' && count >= max)
    .map(([slot]) => slot);

  return NextResponse.json({
    max_per_slot: max,
    usage,
    fullSlots,
  });
}
