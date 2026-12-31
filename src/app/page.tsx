import { getMenuItems, getSettings } from '@/lib/db';
import { StorefrontClient } from '@/components/StorefrontClient';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const menuItems = getMenuItems(true);
  const settings = getSettings();

  return <StorefrontClient initialMenu={menuItems} settings={settings} />;
}
