import { redirect } from 'next/navigation';
import { isAdminAuthenticated } from '@/lib/auth';
import { QrFlyerPrintClient } from '@/components/QrFlyerPrintClient';

export const dynamic = 'force-dynamic';

export default async function QrFlyerPage() {
  if (!(await isAdminAuthenticated())) {
    redirect('/admin');
  }
  return <QrFlyerPrintClient />;
}
