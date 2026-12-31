import { getMenuItems, getSettings, getToppings, getCustomerById, getLoyaltyByPhone } from '@/lib/db';
import { getAuthenticatedCustomerId } from '@/lib/customerAuth';
import { StorefrontClient } from '@/components/StorefrontClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const menuItems = getMenuItems(true);
  const toppings = getToppings(true);
  const settings = getSettings();
  const stripeEnabled = Boolean(process.env.STRIPE_SECRET_KEY);
  const paypalEnabled = Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
  const telegramBotUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || 'MolinoPizzaBOT';
  const cid = await getAuthenticatedCustomerId();
  const customer = cid ? getCustomerById(cid) : null;
  const loyalty = customer ? getLoyaltyByPhone(customer.phone) : null;
  const availableRewards = loyalty
    ? Math.max(0, loyalty.rewards_earned - (loyalty.rewards_used || 0))
    : 0;

  return (
    <StorefrontClient
      initialMenu={menuItems}
      toppings={toppings}
      settings={settings}
      stripeEnabled={stripeEnabled}
      paypalEnabled={paypalEnabled}
      telegramBotUsername={telegramBotUsername}
      initialCustomer={customer}
      availableRewards={availableRewards}
    />
  );
}
