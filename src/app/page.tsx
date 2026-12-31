import { getMenuItems, getSettings, getToppings } from '@/lib/db';
import { StorefrontClient } from '@/components/StorefrontClient';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const menuItems = getMenuItems(true);
  const toppings = getToppings(true);
  const settings = getSettings();
  const stripeEnabled = Boolean(process.env.STRIPE_SECRET_KEY);
  const telegramBotUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || '';

  return (
    <StorefrontClient
      initialMenu={menuItems}
      toppings={toppings}
      settings={settings}
      stripeEnabled={stripeEnabled}
      telegramBotUsername={telegramBotUsername}
    />
  );
}
