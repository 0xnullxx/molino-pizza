import { getAuthenticatedCustomerId } from '@/lib/customerAuth';
import { getCustomerById, getLoyaltyByPhone, listOrdersForCustomer } from '@/lib/db';
import { CustomerAccountClient } from '@/components/CustomerAccountClient';

export const dynamic = 'force-dynamic';

export default async function CustomerAccountPage() {
  const cid = await getAuthenticatedCustomerId();
  const customer = cid ? getCustomerById(cid) : null;
  const loyalty = customer ? getLoyaltyByPhone(customer.phone) : null;
  const orders = customer ? listOrdersForCustomer(customer.email, customer.phone) : [];

  return (
    <CustomerAccountClient
      initialCustomer={customer}
      initialLoyalty={loyalty}
      initialOrders={orders}
    />
  );
}
