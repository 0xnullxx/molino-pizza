import { isAdminAuthenticated } from '@/lib/auth';
import {
  getMenuItems,
  getSettings,
  listInventory,
  listLoyaltyAccounts,
  listOrders,
  listPromoCodes,
  listReservations,
  listTelegramSubscribers,
} from '@/lib/db';
import { AdminDashboard } from '@/components/AdminDashboard';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();

  if (!authenticated) {
    return (
      <AdminDashboard
        initialAuthenticated={false}
        initialOrders={[]}
        initialReservations={[]}
        initialMenu={[]}
        initialInventory={[]}
        initialPromos={[]}
        initialLoyalty={[]}
        telegramSubscribersCount={0}
        telegramConfigured={Boolean(process.env.TELEGRAM_BOT_TOKEN)}
        initialSettings={getSettings()}
      />
    );
  }

  return (
    <AdminDashboard
      initialAuthenticated={true}
      initialOrders={listOrders()}
      initialReservations={listReservations()}
      initialMenu={getMenuItems(false)}
      initialInventory={listInventory()}
      initialPromos={listPromoCodes()}
      initialLoyalty={listLoyaltyAccounts()}
      telegramSubscribersCount={listTelegramSubscribers().length}
      telegramConfigured={Boolean(process.env.TELEGRAM_BOT_TOKEN)}
      initialSettings={getSettings()}
    />
  );
}
