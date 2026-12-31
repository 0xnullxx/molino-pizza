export type MenuCategory = 'signatures' | 'classiques' | 'desserts' | 'boissons';

export interface MenuItem {
  id: number;
  name: string;
  category: MenuCategory;
  description: string;
  price: number;
  badge: string | null;
  vegetarian: number;
  available: number;
  sort_order: number;
}

export interface OrderItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
}

export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled';
export type OrderType = 'pickup' | 'delivery';

export interface Order {
  id: number;
  order_code: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  order_type: OrderType;
  delivery_address: string;
  requested_time: string;
  items: OrderItem[];
  total: number;
  notes: string;
  status: OrderStatus;
  created_at: string;
}

export type ReservationStatus = 'pending' | 'confirmed' | 'seated' | 'completed' | 'cancelled';

export interface Reservation {
  id: number;
  reservation_code: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  date: string;
  time: string;
  guests: number;
  notes: string;
  status: ReservationStatus;
  created_at: string;
}

export interface StoreSettings {
  orders_enabled: boolean;
  reservations_enabled: boolean;
  banner_message: string;
  prep_time_minutes: number;
  hours_summary: string;
}
