import { getMenuItems, getSettings, getToppings } from '@/lib/db';
import { StorefrontClient } from '@/components/StorefrontClient';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const menuItems = getMenuItems(true);
  const toppings = getToppings(true);
  const settings = getSettings();

  return <StorefrontClient initialMenu={menuItems} toppings={toppings} settings={settings} />;
}
