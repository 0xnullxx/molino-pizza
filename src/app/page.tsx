import { getMenuItems, getSettings, getToppings, getCustomerById } from '@/lib/db';
import { getAuthenticatedCustomerId } from '@/lib/customerAuth';
import { StorefrontClient } from '@/components/StorefrontClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const menuItems = getMenuItems(true);
  const toppings = getToppings(true);
  const settings = getSettings();
  const stripeEnabled = Boolean(process.env.STRIPE_SECRET_KEY);
  const telegramBotUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || 'MolinoPizzaBOT';
  const cid = await getAuthenticatedCustomerId();
  const customer = cid ? getCustomerById(cid) : null;

  return (
    <StorefrontClient
      initialMenu={menuItems}
      toppings={toppings}
      settings={settings}
      stripeEnabled={stripeEnabled}
      telegramBotUsername={telegramBotUsername}
      initialCustomer={customer}
    />
  );
}
