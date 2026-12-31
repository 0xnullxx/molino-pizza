import { redirect } from 'next/navigation';
import { isAdminAuthenticated } from '@/lib/auth';
import { listOrders } from '@/lib/db';
import { KdsBoard } from '@/components/KdsBoard';

export const dynamic = 'force-dynamic';

export default async function KdsPage() {
  if (!(await isAdminAuthenticated())) {
    redirect('/admin');
  }
  const orders = listOrders(50).filter((o) => ['pending', 'preparing', 'ready'].includes(o.status));
  return <KdsBoard initialOrders={orders} />;
}
