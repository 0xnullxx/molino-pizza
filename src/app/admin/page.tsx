import { isAdminAuthenticated } from '@/lib/auth';
import { getMenuItems, getSettings, listOrders, listReservations } from '@/lib/db';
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
      initialSettings={getSettings()}
    />
  );
}
