export type MenuCategory = 'formules' | 'signatures' | 'classiques' | 'desserts' | 'boissons';

export interface MenuItem {
  id: number;
  name: string;
  category: MenuCategory;
  description: string;
  price: number;
  cost_price?: number;
  badge: string | null;
  vegetarian: number;
  available: number;
  sort_order: number;
  ingredients?: string;
  image_url?: string | null;
}

export interface Topping {
  id: number;
  name: string;
  price: number;
  available: number;
}

export interface OrderExtra {
  id: number;
  name: string;
  price: number;
}

export interface OrderItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
  extras?: OrderExtra[];
  removed?: string[];
  cooking?: string;
}

export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled';
export type OrderType = 'pickup' | 'delivery';
export type PaymentMethod = 'onsite' | 'stripe' | 'apple_pay' | 'google_pay' | 'paypal';
export type PaymentStatus = 'unpaid' | 'paid';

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
  promo_code: string;
  discount_amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  telegram_chat_id: string;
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
  table_number: number | null;
  notes: string;
  status: ReservationStatus;
  created_at: string;
}

export interface CustomerAccount {
  id: number;
  email: string;
  name: string;
  phone: string;
  default_address: string;
  telegram_chat_id: string;
  created_at: string;
}

export interface InventoryItem {
  id: number;
  name: string;
  quantity: number;
  unit: string;
  min_threshold: number;
  updated_at: string;
}

export interface PromoCode {
  id: number;
  code: string;
  discount_percent: number;
  min_order: number;
  active: number;
  uses_count: number;
  created_at: string;
}

export interface LoyaltyAccount {
  phone: string;
  customer_name: string;
  pizzas_count: number;
  rewards_earned: number;
  rewards_used: number;
  updated_at: string;
}

export interface StoreSettings {
  orders_enabled: boolean;
  reservations_enabled: boolean;
  banner_message: string;
  prep_time_minutes: number;
  max_pizzas_per_slot: number;
  hours_summary: string;
  ntfy_topic: string;
  whatsapp_phone: string;
  telegram_admin_chat_id?: string;
}
