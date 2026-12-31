import { getOrderByCode, getSettings } from '@/lib/db';
import { OrderTrackingClient } from '@/components/OrderTrackingClient';

export const dynamic = 'force-dynamic';

export default async function TrackOrderPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const order = getOrderByCode(code);
  const settings = getSettings();

  return (
    <OrderTrackingClient
      code={code}
      initialOrder={
        order
          ? {
              order_code: order.order_code,
              customer_name: order.customer_name,
              order_type: order.order_type,
              requested_time: order.requested_time,
              items: order.items,
              total: order.total,
              notes: order.notes,
              status: order.status,
              created_at: order.created_at,
            }
          : null
      }
      prepTime={settings.prep_time_minutes}
      whatsappPhone={settings.whatsapp_phone}
    />
  );
}
