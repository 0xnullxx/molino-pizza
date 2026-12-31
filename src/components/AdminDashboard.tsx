'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  LogOut,
  RefreshCw,
  ShoppingBag,
  Calendar,
  UtensilsCrossed,
  Settings,
  Phone,
  Clock,
  MapPin,
  Check,
  X,
  Flame,
  Plus,
  Trash2,
  ExternalLink,
  Lock,
  Users,
  Euro,
  Truck,
  Store,
  Package,
  AlertTriangle,
  Mail,
  Bell,
  Receipt,
  Tag,
  QrCode,
  Monitor,
  Send,
  Award,
  Printer,
  BarChart3,
  Download,
} from 'lucide-react';
import type {
  InventoryItem,
  LoyaltyAccount,
  MenuCategory,
  MenuItem,
  Order,
  OrderStatus,
  PromoCode,
  Reservation,
  ReservationStatus,
  StoreSettings,
} from '@/lib/types';
import { MolinoLogo } from './MolinoLogo';

interface AdminDashboardProps {
  initialAuthenticated: boolean;
  initialOrders: Order[];
  initialReservations: Reservation[];
  initialMenu: MenuItem[];
  initialInventory: InventoryItem[];
  initialPromos: PromoCode[];
  initialLoyalty: LoyaltyAccount[];
  telegramSubscribersCount: number;
  telegramConfigured: boolean;
  initialSettings: StoreSettings;
}

type TabKey = 'orders' | 'reservations' | 'inventory' | 'marketing' | 'accounting' | 'menu' | 'settings';

interface AccountingStats {
  ordersCount: number;
  cancelledCount: number;
  revToday: number;
  rev7d: number;
  rev30d: number;
  revTotal: number;
  htTotal: number;
  tvaTotal: number;
  costTotal?: number;
  grossMargin?: number;
  marginPercent?: number;
  avgBasket: number;
  totalDiscount: number;
  pickupCount: number;
  deliveryCount: number;
  topItems: Array<{ name: string; qty: number; revenue: number }>;
}

const ORDER_STATUS_META: Record<OrderStatus, { label: string; badge: string }> = {
  pending: { label: 'Nouvelle', badge: 'bg-[#9a743b]/15 text-[#7d5c2b] border-[#9a743b]/30' },
  preparing: { label: 'Au four', badge: 'bg-amber-100 text-amber-900 border-amber-300' },
  ready: { label: 'Prête', badge: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  completed: { label: 'Terminée', badge: 'bg-stone-200 text-stone-700 border-stone-300' },
  cancelled: { label: 'Annulée', badge: 'bg-rose-100 text-rose-800 border-rose-200' },
};

const RES_STATUS_META: Record<ReservationStatus, { label: string; badge: string }> = {
  pending: { label: 'À confirmer', badge: 'bg-amber-100 text-amber-900 border-amber-300' },
  confirmed: { label: 'Confirmée', badge: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  seated: { label: 'Installés', badge: 'bg-sky-100 text-sky-900 border-sky-300' },
  completed: { label: 'Terminée', badge: 'bg-stone-200 text-stone-700 border-stone-300' },
  cancelled: { label: 'Annulée', badge: 'bg-rose-100 text-rose-800 border-rose-200' },
};

function formatPrice(v: number) {
  return v.toFixed(2).replace('.', ',') + ' €';
}

function formatWaPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 10) return `33${digits.slice(1)}`;
  return digits;
}

function playKitchenChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.46);
  } catch {
    // autoplay might be blocked before interaction
  }
}

export function AdminDashboard({
  initialAuthenticated,
  initialOrders,
  initialReservations,
  initialMenu,
  initialInventory,
  initialPromos,
  initialLoyalty,
  telegramSubscribersCount,
  telegramConfigured,
  initialSettings,
}: AdminDashboardProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [tab, setTab] = useState<TabKey>('orders');
  const [orderFilter, setOrderFilter] = useState<'active' | 'all'>('active');
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [reservations, setReservations] = useState<Reservation[]>(initialReservations);
  const [menu, setMenu] = useState<MenuItem[]>(initialMenu);
  const [inventory, setInventory] = useState<InventoryItem[]>(initialInventory);
  const [promos, setPromos] = useState<PromoCode[]>(initialPromos);
  const [loyalty, setLoyalty] = useState<LoyaltyAccount[]>(initialLoyalty);
  const [tgSubsCount, setTgSubsCount] = useState<number>(telegramSubscribersCount);
  const [tgBroadcastMsg, setTgBroadcastMsg] = useState('');
  const [newPromo, setNewPromo] = useState({ code: '', discount_percent: '10', min_order: '15' });
  const [accounting, setAccounting] = useState<AccountingStats | null>(null);
  const [settings, setSettings] = useState<StoreSettings>(initialSettings);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState('');
  const lastOrderCountRef = useRef<number>(initialOrders.length);

  // New menu item form
  const [newItem, setNewItem] = useState({
    name: '',
    category: 'signatures' as MenuCategory,
    description: '',
    price: '',
    badge: '',
    vegetarian: false,
  });

  // New inventory item form
  const [newStock, setNewStock] = useState({
    name: '',
    quantity: '10',
    unit: 'kg',
    min_threshold: '2',
  });

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  }

  const fetchAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const [ordRes, resRes, menuRes, invRes, promoRes, loyRes, accRes, setRes] = await Promise.all([
        fetch('/api/orders'),
        fetch('/api/reservations'),
        fetch('/api/menu?all=1'),
        fetch('/api/inventory'),
        fetch('/api/promos'),
        fetch('/api/loyalty'),
        fetch('/api/admin/accounting'),
        fetch('/api/settings'),
      ]);
      if (ordRes.status === 401) {
        setAuthenticated(false);
        return;
      }
      const [ordData, resData, menuData, invData, promoData, loyData, accData, setData] = await Promise.all([
        ordRes.json(),
        resRes.json(),
        menuRes.json(),
        invRes.json(),
        promoRes.json(),
        loyRes.json(),
        accRes.json(),
        setRes.json(),
      ]);
      const nextOrders: Order[] = ordData.orders || [];
      if (nextOrders.length > lastOrderCountRef.current) {
        playKitchenChime();
        showToast('Nouvelle commande reçue en cuisine !');
      }
      lastOrderCountRef.current = nextOrders.length;

      setOrders(nextOrders);
      setReservations(resData.reservations || []);
      setMenu(menuData.items || []);
      setInventory(invData.items || []);
      setPromos(promoData.promos || []);
      setLoyalty(loyData.accounts || []);
      setAccounting(accData || null);
      if (setData.settings) setSettings(setData.settings);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    void fetch('/api/admin/accounting')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setAccounting(d);
      })
      .catch(() => {});
    const interval = setInterval(() => {
      void fetchAll();
    }, 10000);
    return () => clearInterval(interval);
  }, [authenticated, fetchAll]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || 'Mot de passe incorrect');
      } else {
        setAuthenticated(true);
        setPassword('');
        await fetchAll();
      }
    } catch {
      setLoginError('Erreur réseau');
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/admin/login', { method: 'DELETE' });
    setAuthenticated(false);
  }

  async function setOrderStatus(id: number, status: OrderStatus) {
    const res = await fetch(`/api/orders/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const { order } = await res.json();
      setOrders((prev) => prev.map((o) => (o.id === id ? order : o)));
      showToast(`Commande ${order.order_code} → ${ORDER_STATUS_META[status].label}`);
    }
  }

  async function setReservationStatus(id: number, status: ReservationStatus) {
    const res = await fetch(`/api/reservations/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const { reservation } = await res.json();
      setReservations((prev) => prev.map((r) => (r.id === id ? reservation : r)));
      showToast(`Réservation ${reservation.reservation_code} → ${RES_STATUS_META[status].label}`);
    }
  }

  async function setReservationTable(id: number, tableNumber: number | null) {
    const res = await fetch(`/api/reservations/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ table_number: tableNumber }),
    });
    if (res.ok) {
      const { reservation } = await res.json();
      setReservations((prev) => prev.map((r) => (r.id === id ? reservation : r)));
      showToast(tableNumber ? `Assignée à la Table ${tableNumber}` : 'Table libérée');
    }
  }

  async function adjustInventory(id: number, patch: { delta?: number; quantity?: number; min_threshold?: number }) {
    const res = await fetch(`/api/inventory/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const { item } = await res.json();
      setInventory((prev) => prev.map((i) => (i.id === id ? item : i)));
    }
  }

  async function handleCreateStock(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/inventory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newStock.name,
        quantity: Number(newStock.quantity),
        unit: newStock.unit,
        min_threshold: Number(newStock.min_threshold),
      }),
    });
    if (res.ok) {
      const { item } = await res.json();
      setInventory((prev) => [...prev, item]);
      setNewStock({ name: '', quantity: '10', unit: 'kg', min_threshold: '2' });
      showToast(`${item.name} ajouté aux stocks`);
    }
  }

  async function handleDeleteStock(item: InventoryItem) {
    if (!confirm(`Supprimer "${item.name}" des stocks ?`)) return;
    const res = await fetch(`/api/inventory/${item.id}`, { method: 'DELETE' });
    if (res.ok) {
      setInventory((prev) => prev.filter((i) => i.id !== item.id));
      showToast(`${item.name} supprimé`);
    }
  }

  async function toggleMenuItemAvailable(item: MenuItem) {
    const next = item.available ? 0 : 1;
    const res = await fetch(`/api/menu/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ available: next }),
    });
    if (res.ok) {
      const { item: updated } = await res.json();
      setMenu((prev) => prev.map((m) => (m.id === item.id ? updated : m)));
      showToast(`${item.name} : ${next ? 'Disponible' : 'Rupture'}`);
    }
  }

  async function updateMenuItemPrice(item: MenuItem, newPrice: number) {
    if (Number.isNaN(newPrice) || newPrice <= 0) return;
    const res = await fetch(`/api/menu/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: newPrice }),
    });
    if (res.ok) {
      const { item: updated } = await res.json();
      setMenu((prev) => prev.map((m) => (m.id === item.id ? updated : m)));
      showToast(`Prix mis à jour pour ${item.name}`);
    }
  }

  async function handleCreateMenuItem(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/menu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...newItem,
        price: Number(newItem.price),
      }),
    });
    if (res.ok) {
      const { item } = await res.json();
      setMenu((prev) => [...prev, item]);
      setNewItem({
        name: '',
        category: 'signatures',
        description: '',
        price: '',
        badge: '',
        vegetarian: false,
      });
      showToast(`${item.name} ajouté à la carte`);
    }
  }

  async function handleDeleteMenuItem(item: MenuItem) {
    if (!confirm(`Supprimer "${item.name}" de la carte ?`)) return;
    const res = await fetch(`/api/menu/${item.id}`, { method: 'DELETE' });
    if (res.ok) {
      setMenu((prev) => prev.filter((m) => m.id !== item.id));
      showToast(`${item.name} supprimé`);
    }
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      const data = await res.json();
      setSettings(data.settings);
      showToast('Paramètres enregistrés');
    }
  }

  async function handleCreatePromo(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/promos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: newPromo.code,
        discount_percent: Number(newPromo.discount_percent),
        min_order: Number(newPromo.min_order),
      }),
    });
    if (res.ok) {
      const { promo } = await res.json();
      setPromos((prev) => [promo, ...prev]);
      setNewPromo({ code: '', discount_percent: '10', min_order: '15' });
      showToast(`Code promo ${promo.code} créé`);
    }
  }

  async function handleTogglePromo(promo: PromoCode) {
    const res = await fetch(`/api/promos/${promo.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !promo.active }),
    });
    if (res.ok) {
      const { promo: updated } = await res.json();
      setPromos((prev) => prev.map((p) => (p.id === promo.id ? updated : p)));
    }
  }

  async function handleDeletePromo(promo: PromoCode) {
    const res = await fetch(`/api/promos/${promo.id}`, { method: 'DELETE' });
    if (res.ok) {
      setPromos((prev) => prev.filter((p) => p.id !== promo.id));
      showToast(`Code ${promo.code} supprimé`);
    }
  }

  async function handleTelegramBroadcast(e: React.FormEvent) {
    e.preventDefault();
    if (!tgBroadcastMsg.trim()) return;
    const res = await fetch('/api/telegram/broadcast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: tgBroadcastMsg }),
    });
    const data = await res.json();
    if (res.ok) {
      setTgBroadcastMsg('');
      setTgSubsCount(data.total ?? tgSubsCount);
      showToast(`Actu envoyée à ${data.sent}/${data.total} abonné(s) Telegram !`);
    } else {
      showToast(data.error || 'Erreur diffusion Telegram');
    }
  }

  async function testNtfy() {
    if (!settings.ntfy_topic.trim()) {
      showToast('Renseignez d’abord un nom de topic ntfy.');
      return;
    }
    const res = await fetch('/api/admin/test-ntfy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: settings.ntfy_topic }),
    });
    if (res.ok) {
      showToast('Notification test envoyée sur ntfy.sh !');
    } else {
      showToast('Erreur envoi ntfy.sh');
    }
  }

  const lowStockItems = useMemo(
    () => inventory.filter((i) => i.quantity <= i.min_threshold),
    [inventory]
  );

  const kpis = useMemo(() => {
    const pendingOrders = orders.filter((o) => o.status === 'pending').length;
    const activeOrders = orders.filter((o) => ['pending', 'preparing', 'ready'].includes(o.status)).length;
    const activeRes = reservations.filter((r) => ['pending', 'confirmed', 'seated'].includes(r.status)).length;
    const revenue = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.total, 0);
    return { pendingOrders, activeOrders, activeRes, revenue };
  }, [orders, reservations]);

  const visibleOrders = useMemo(() => {
    if (orderFilter === 'all') return orders;
    return orders.filter((o) => ['pending', 'preparing', 'ready'].includes(o.status));
  }, [orders, orderFilter]);

  if (!authenticated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#141210] px-4">
        <div className="w-full max-w-sm rounded-none border border-white/10 bg-[#fbf9f6] p-7 shadow-2xl">
          <div className="flex items-center gap-3">
            <MolinoLogo size={46} />
            <div>
              <h1 className="font-editorial text-2xl font-bold text-[#141210]">
                Espace Pizzaiolo
              </h1>
              <p className="text-xs text-[#665e57]">Molino Pizza · Paris 17e</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-pass" className="mb-1.5 block text-xs font-semibold text-[#5a514a]">
                Mot de passe cuisine
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8d7d72]" />
                <input
                  id="admin-pass"
                  type="password"
                  required
                  autoFocus
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="min-h-[46px] w-full rounded-none border border-[#e3dcd2] bg-white pr-3.5 pl-10 text-sm outline-none focus:border-[#9a743b]"
                />
              </div>
            </div>

            {loginError && (
              <p className="text-xs font-medium text-[#9a743b]" role="alert">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="min-h-[46px] w-full cursor-pointer rounded-full bg-[#9a743b] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7d5c2b] disabled:opacity-50"
            >
              {loginLoading ? 'Connexion…' : 'Accéder au tableau de bord'}
            </button>
          </form>

          <div className="mt-5 text-center">
            <Link href="/" className="text-xs font-medium text-[#665e57] hover:text-[#141210]">
              ← Retour au site vitrine
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#fbf9f6] text-[#171412]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#e7e1d8] bg-[#141210] text-[#fbf9f6]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <MolinoLogo size={38} />
            <div>
              <h1 className="font-editorial text-xl font-bold leading-none">
                Molino Pizza · Cuisine & Salle
              </h1>
              <p className="mt-0.5 text-[11px] text-[#a79c91]">
                Synchro auto 10s · Alerte sonore active
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/admin/kds"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#9a743b] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#b0884a]"
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>Écran Cuisine</span>
            </Link>
            <button
              type="button"
              onClick={() => void fetchAll()}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium hover:bg-white/10"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Actualiser</span>
            </button>
            <Link
              href="/"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs font-medium hover:bg-white/10"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Voir le site</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-900/50"
              aria-label="Déconnexion"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-4 z-50 rounded-none bg-[#141210] px-4 py-3 text-sm font-medium text-white shadow-xl"
        >
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* KPIs */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-none border border-[#e7e1d8] bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-[#665e57]">
              <span>Nouvelles commandes</span>
              <Flame className="h-4 w-4 text-[#9a743b]" />
            </div>
            <p className="mt-1.5 text-3xl font-bold tabular-nums text-[#9a743b]">
              {kpis.pendingOrders}
            </p>
          </div>
          <div className="rounded-none border border-[#e7e1d8] bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-[#665e57]">
              <span>Alertes stock bas</span>
              <AlertTriangle
                className={`h-4 w-4 ${lowStockItems.length > 0 ? 'text-[#9a743b]' : 'text-[#2f4838]'}`}
              />
            </div>
            <p
              className={`mt-1.5 text-3xl font-bold tabular-nums ${
                lowStockItems.length > 0 ? 'text-[#9a743b]' : 'text-[#2f4838]'
              }`}
            >
              {lowStockItems.length}
            </p>
          </div>
          <div className="rounded-none border border-[#e7e1d8] bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-[#665e57]">
              <span>Réservations actives</span>
              <Calendar className="h-4 w-4 text-[#2f4838]" />
            </div>
            <p className="mt-1.5 text-3xl font-bold tabular-nums text-[#2f4838]">
              {kpis.activeRes}
            </p>
          </div>
          <div className="rounded-none border border-[#e7e1d8] bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-[#665e57]">
              <span>Total commandes</span>
              <Euro className="h-4 w-4 text-[#9a743b]" />
            </div>
            <p className="mt-1.5 text-3xl font-bold tabular-nums text-[#141210]">
              {formatPrice(kpis.revenue)}
            </p>
          </div>
        </div>

        {/* Architectural Navigation Tabs */}
        <div className="mt-8 flex items-center gap-6 overflow-x-auto border-b border-[#e7e1d8]">
          {[
            { key: 'orders' as TabKey, label: 'Commandes', icon: ShoppingBag, count: kpis.activeOrders },
            { key: 'reservations' as TabKey, label: 'Réservations', icon: Calendar, count: kpis.activeRes },
            {
              key: 'inventory' as TabKey,
              label: 'Stocks',
              icon: Package,
              count: lowStockItems.length > 0 ? lowStockItems.length : undefined,
              alert: lowStockItems.length > 0,
            },
            { key: 'marketing' as TabKey, label: 'Promos & Fidélité', icon: Tag },
            { key: 'accounting' as TabKey, label: 'Compta & Stats', icon: BarChart3 },
            { key: 'menu' as TabKey, label: 'La Carte', icon: UtensilsCrossed, count: menu.length },
            { key: 'settings' as TabKey, label: 'Service & Notifs', icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`relative inline-flex min-h-[48px] shrink-0 cursor-pointer items-center gap-2 py-3 text-xs font-medium uppercase tracking-[0.16em] transition-colors ${
                  active ? 'text-[#141210]' : 'text-[#837970] hover:text-[#141210]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
                {item.count !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                      item.alert
                        ? 'bg-rose-700 text-white'
                        : active
                          ? 'bg-[#141210] text-[#fbf9f6]'
                          : 'bg-[#f3efe8] text-[#141210]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#9a743b]" />
                )}
              </button>
            );
          })}
        </div>

        {/* TAB 1: ORDERS */}
        {tab === 'orders' && (
          <section className="mt-6">
            <div className="mb-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setOrderFilter('active')}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  orderFilter === 'active'
                    ? 'bg-[#9a743b] text-white'
                    : 'border border-[#e3dcd2] bg-white text-[#5a514a]'
                }`}
              >
                En cours ({kpis.activeOrders})
              </button>
              <button
                type="button"
                onClick={() => setOrderFilter('all')}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  orderFilter === 'all'
                    ? 'bg-[#9a743b] text-white'
                    : 'border border-[#e3dcd2] bg-white text-[#5a514a]'
                }`}
              >
                Historique complet ({orders.length})
              </button>
            </div>

            {visibleOrders.length === 0 ? (
              <div className="rounded-none border border-[#e7e1d8] bg-white p-12 text-center text-sm text-[#665e57]">
                Aucune commande à afficher pour le moment.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {visibleOrders.map((order) => {
                  const meta = ORDER_STATUS_META[order.status];

                  return (
                    <article
                      key={order.id}
                      className="flex flex-col justify-between rounded-none border border-[#e7e1d8] bg-white p-5 shadow-xs"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-base font-bold text-[#141210]">
                              {order.order_code}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badge}`}
                            >
                              {meta.label}
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#fbf9f6] px-2.5 py-1 text-xs font-semibold text-[#4a3e37]">
                            {order.order_type === 'delivery' ? (
                              <>
                                <Truck className="h-3.5 w-3.5 text-[#9a743b]" /> Livraison
                              </>
                            ) : (
                              <>
                                <Store className="h-3.5 w-3.5 text-[#2f4838]" /> À emporter
                              </>
                            )}
                          </span>
                        </div>

                        <div className="mt-3 space-y-1 text-xs text-[#5a514a]">
                          <p className="text-sm font-semibold text-[#141210]">
                            {order.customer_name} ·{' '}
                            <a href={`tel:${order.customer_phone}`} className="text-[#9a743b] underline">
                              {order.customer_phone}
                            </a>
                          </p>
                          <p className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" /> Créneau :{' '}
                            <strong>{order.requested_time}</strong>
                          </p>
                          {order.delivery_address && (
                            <p className="flex items-start gap-1.5">
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9a743b]" />
                              <span>{order.delivery_address}</span>
                            </p>
                          )}
                        </div>

                        <ul className="mt-3 space-y-2 rounded-none bg-[#fbf9f6] p-3 text-sm">
                          {order.items.map((it, idx) => (
                            <li key={idx}>
                              <div className="flex justify-between gap-2">
                                <span>
                                  <strong className="tabular-nums">{it.quantity}×</strong> {it.name}
                                </span>
                                <span className="tabular-nums text-[#665e57]">
                                  {formatPrice(it.price * it.quantity)}
                                </span>
                              </div>
                              {it.extras && it.extras.length > 0 && (
                                <p className="mt-0.5 text-xs font-semibold text-[#2f4838]">
                                  + {it.extras.map((e) => e.name).join(', ')}
                                </p>
                              )}
                              {it.removed && it.removed.length > 0 && (
                                <p className="mt-0.5 text-xs font-semibold text-[#9a743b]">
                                  SANS : {it.removed.join(', ')}
                                </p>
                              )}
                              {it.cooking && it.cooking !== 'Normale' && (
                                <p className="mt-0.5 text-xs font-medium text-amber-800">
                                  Cuisson : {it.cooking}
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>

                        {order.notes && (
                          <p className="mt-2.5 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-950">
                            Note client : {order.notes}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 space-y-3 border-t border-[#f0ebe3] pt-3.5">
                        <div className="flex items-center justify-between">
                          <span className="text-base font-bold tabular-nums text-[#141210]">
                            Total : {formatPrice(order.total)}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {order.customer_email && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#ebf3ec] px-2.5 py-1 text-[11px] font-semibold text-[#2f4838]">
                                <Mail className="h-3 w-3" /> Mail auto
                              </span>
                            )}
                            <Link
                              href={`/suivi/${order.order_code}`}
                              target="_blank"
                              className="inline-flex items-center gap-1 rounded-full border border-[#e3dcd2] px-2.5 py-1 text-[11px] font-semibold text-[#4a3e37] hover:bg-[#fbf9f6]"
                            >
                              <Receipt className="h-3 w-3" /> Reçu
                            </Link>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {order.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => void setOrderStatus(order.id, 'preparing')}
                              className="cursor-pointer rounded-full bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                            >
                              Mettre au four
                            </button>
                          )}
                          {order.status === 'preparing' && (
                            <button
                              type="button"
                              onClick={() => void setOrderStatus(order.id, 'ready')}
                              className="cursor-pointer rounded-full bg-[#2f4838] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#223629]"
                            >
                              Marquer prête
                            </button>
                          )}
                          {order.status === 'ready' && (
                            <button
                              type="button"
                              onClick={() => void setOrderStatus(order.id, 'completed')}
                              className="cursor-pointer rounded-full bg-[#141210] px-3.5 py-2 text-xs font-semibold text-white"
                            >
                              Remise / Terminée
                            </button>
                          )}
                          {['pending', 'preparing'].includes(order.status) && (
                            <button
                              type="button"
                              onClick={() => void setOrderStatus(order.id, 'cancelled')}
                              className="cursor-pointer rounded-full border border-rose-300 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                            >
                              Annuler
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: RESERVATIONS + FLOOR PLAN (12 TABLES) */}
        {tab === 'reservations' && (
          <section className="mt-6 space-y-5">
            {/* Floor Plan Overview */}
            <div className="rounded-none border border-[#e7e1d8] bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-2xl font-semibold text-[#141210]">
                  Plan de salle (12 tables)
                </h2>
                <span className="text-xs text-[#665e57]">
                  Vert = libre · Ambre = réservée · Bleu = installés
                </span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
                {Array.from({ length: 12 }, (_, i) => i + 1).map((tNum) => {
                  const assigned = reservations.find(
                    (r) =>
                      r.table_number === tNum &&
                      ['pending', 'confirmed', 'seated'].includes(r.status)
                  );
                  const cls = !assigned
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                    : assigned.status === 'seated'
                      ? 'border-sky-300 bg-sky-100 text-sky-950'
                      : 'border-amber-300 bg-amber-100 text-amber-950';
                  return (
                    <div key={tNum} className={`rounded-none border p-2.5 text-center ${cls}`}>
                      <p className="text-xs font-bold">Table {tNum}</p>
                      <p className="mt-0.5 truncate text-[11px]">
                        {assigned ? `${assigned.customer_name} (${assigned.time})` : 'Libre'}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {reservations.length === 0 ? (
              <div className="rounded-none border border-[#e7e1d8] bg-white p-12 text-center text-sm text-[#665e57]">
                Aucune réservation enregistrée pour le moment.
              </div>
            ) : (
              reservations.map((res) => {
                const meta = RES_STATUS_META[res.status];
                return (
                  <article
                    key={res.id}
                    className="flex flex-col justify-between gap-4 rounded-none border border-[#e7e1d8] bg-white p-5 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold">{res.reservation_code}</span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badge}`}
                        >
                          {meta.label}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#fbf9f6] px-2.5 py-0.5 text-xs font-semibold">
                          <Users className="h-3.5 w-3.5 text-[#9a743b]" /> {res.guests} pers.
                        </span>
                      </div>
                      <p className="text-base font-semibold text-[#141210]">
                        {res.date} à {res.time} — {res.customer_name}
                      </p>
                      <p className="flex flex-wrap items-center gap-2 text-xs text-[#665e57]">
                        <Phone className="h-3.5 w-3.5" />
                        <a href={`tel:${res.customer_phone}`} className="font-semibold text-[#9a743b] underline">
                          {res.customer_phone}
                        </a>
                        {res.notes && <span>· Note : {res.notes}</span>}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={res.table_number ?? ''}
                        onChange={(e) =>
                          void setReservationTable(
                            res.id,
                            e.target.value ? Number(e.target.value) : null
                          )
                        }
                        aria-label={`Assigner table pour ${res.customer_name}`}
                        className="min-h-[36px] rounded-full border border-[#e3dcd2] bg-[#fbf9f6] px-3 text-xs font-semibold text-[#141210]"
                      >
                        <option value="">Table…</option>
                        {Array.from({ length: 12 }, (_, i) => i + 1).map((t) => (
                          <option key={t} value={t}>
                            Table {t}
                          </option>
                        ))}
                      </select>
                      {res.customer_email && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#ebf3ec] px-2.5 py-1 text-[11px] font-semibold text-[#2f4838]">
                          <Mail className="h-3 w-3" /> Mail auto
                        </span>
                      )}
                      {res.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => void setReservationStatus(res.id, 'confirmed')}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#2f4838] px-4 py-2 text-xs font-semibold text-white"
                        >
                          <Check className="h-3.5 w-3.5" /> Confirmer
                        </button>
                      )}
                      {res.status === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => void setReservationStatus(res.id, 'seated')}
                          className="cursor-pointer rounded-full bg-[#141210] px-4 py-2 text-xs font-semibold text-white"
                        >
                          Clients installés
                        </button>
                      )}
                      {res.status === 'seated' && (
                        <button
                          type="button"
                          onClick={() => void setReservationStatus(res.id, 'completed')}
                          className="cursor-pointer rounded-full bg-stone-700 px-4 py-2 text-xs font-semibold text-white"
                        >
                          Table libérée
                        </button>
                      )}
                      {['pending', 'confirmed'].includes(res.status) && (
                        <button
                          type="button"
                          onClick={() => void setReservationStatus(res.id, 'cancelled')}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-rose-300 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          <X className="h-3.5 w-3.5" /> Refuser
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </section>
        )}

        {/* TAB 3: INVENTORY / STOCKS */}
        {tab === 'inventory' && (
          <section className="mt-6 space-y-6">
            {lowStockItems.length > 0 && (
              <div className="flex items-start gap-3 rounded-none border border-[#9a743b]/30 bg-[#9a743b]/10 p-4 text-sm text-[#8a2617]">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-bold">
                    {lowStockItems.length} ingrédient{lowStockItems.length > 1 ? 's' : ''} sous le
                    seuil d’alerte :
                  </p>
                  <p className="mt-0.5 text-xs">
                    {lowStockItems
                      .map((i) => `${i.name} (${i.quantity} ${i.unit})`)
                      .join(' · ')}
                  </p>
                </div>
              </div>
            )}

            <form
              onSubmit={handleCreateStock}
              className="rounded-none border border-[#e7e1d8] bg-white p-5"
            >
              <h2 className="font-editorial text-2xl font-semibold text-[#141210]">
                Ajouter un ingrédient au stock
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <input
                  type="text"
                  required
                  placeholder="Nom (ex. Farine Caputo 00)"
                  value={newStock.name}
                  onChange={(e) => setNewStock({ ...newStock, name: e.target.value })}
                  className="min-h-[42px] rounded-none border border-[#e3dcd2] px-3 text-sm lg:col-span-2"
                />
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  required
                  placeholder="Quantité"
                  value={newStock.quantity}
                  onChange={(e) => setNewStock({ ...newStock, quantity: e.target.value })}
                  className="min-h-[42px] rounded-none border border-[#e3dcd2] px-3 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Unité (kg, pièces…)"
                  value={newStock.unit}
                  onChange={(e) => setNewStock({ ...newStock, unit: e.target.value })}
                  className="min-h-[42px] rounded-none border border-[#e3dcd2] px-3 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[#9a743b] px-4 text-sm font-semibold text-white hover:bg-[#7d5c2b]"
                >
                  <Plus className="h-4 w-4" /> Ajouter
                </button>
              </div>
            </form>

            <div className="grid gap-3 md:grid-cols-2">
              {inventory.map((item) => {
                const isLow = item.quantity <= item.min_threshold;
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between gap-3 rounded-none border bg-white p-4 ${
                      isLow ? 'border-[#9a743b]/50 ring-1 ring-[#9a743b]/20' : 'border-[#e7e1d8]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-[#141210]">{item.name}</p>
                        <p className="text-xs text-[#665e57]">
                          Seuil d’alerte : {item.min_threshold} {item.unit}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-3 py-1 text-sm font-bold tabular-nums ${
                            isLow
                              ? 'bg-rose-100 text-[#7d5c2b]'
                              : 'bg-emerald-50 text-[#2f4838]'
                          }`}
                        >
                          {item.quantity} {item.unit}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleDeleteStock(item)}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#837970] hover:bg-rose-50 hover:text-rose-700"
                          aria-label={`Supprimer ${item.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {[-5, -1, 1, 5, 10].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => void adjustInventory(item.id, { delta: d })}
                          className={`min-h-[36px] min-w-[44px] cursor-pointer rounded-lg border px-2.5 text-xs font-bold tabular-nums transition-colors ${
                            d < 0
                              ? 'border-[#e7e1d8] bg-[#fbf9f6] text-[#4a3e37] hover:bg-rose-50 hover:text-[#9a743b]'
                              : 'border-[#d5e3d7] bg-[#ebf3ec] text-[#2f4838] hover:bg-[#2f4838] hover:text-white'
                          }`}
                        >
                          {d > 0 ? `+${d}` : d}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB: PROMOS, QR CODE, LOYALTY & TELEGRAM */}
        {tab === 'marketing' && (
          <section className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Printable Box QR Code Flyer */}
            <div className="rounded-none border border-[#e7e1d8] bg-white p-6 lg:col-span-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <QrCode className="h-5 w-5 text-[#9a743b]" />
                  <h2 className="font-editorial text-2xl font-semibold">QR Code Boîtes à Pizza</h2>
                </div>
                <Link
                  href="/admin/qr-flyer"
                  target="_blank"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#141210] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#9a743b]"
                >
                  <Printer className="h-3.5 w-3.5" /> Planche A4 (×4)
                </Link>
              </div>
              <p className="mt-2 text-xs text-[#665e57]">
                À coller sur les boîtes Uber Eats / Deliveroo pour convertir les clients en
                commandes directes sans commission.
              </p>

              <div className="mt-4 rounded-none border-2 border-dashed border-[#d8c8b6] bg-[#fbf9f6] p-5 text-center">
                <p className="font-editorial text-2xl font-bold text-[#141210]">Molino Pizza</p>
                <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-[#9a743b]">
                  -10 % sur votre prochaine commande directe
                </p>
                <div className="mx-auto my-4 inline-block rounded-none bg-white p-3 shadow-xs">
                  <img
                    src="/api/qrcode"
                    alt="QR Code Molino Pizza -10%"
                    className="h-44 w-44"
                  />
                </div>
                <p className="text-xs font-bold text-[#141210]">
                  Code : <span className="rounded bg-[#141210] px-2 py-0.5 font-mono text-[#c9ab78]">DIRECT10</span>
                </p>
                <p className="mt-1 text-[11px] text-[#665e57]">
                  molino.loannvnrr.fr · 5 Rue Sauffroy, Paris 17e
                </p>
              </div>
            </div>

            {/* Promo Codes + Loyalty + Telegram Broadcast */}
            <div className="space-y-6 lg:col-span-7">
              <div className="rounded-none border border-[#e7e1d8] bg-white p-5">
                <h2 className="font-editorial text-2xl font-semibold">Codes Promo</h2>
                <form onSubmit={handleCreatePromo} className="mt-3 grid gap-2.5 sm:grid-cols-4">
                  <input
                    type="text"
                    required
                    placeholder="CODE (ex. PIZZA15)"
                    value={newPromo.code}
                    onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value.toUpperCase() })}
                    className="min-h-[40px] rounded-none border border-[#e3dcd2] px-3 text-sm font-mono uppercase"
                  />
                  <input
                    type="number"
                    min="1"
                    max="80"
                    required
                    placeholder="% remise"
                    value={newPromo.discount_percent}
                    onChange={(e) => setNewPromo({ ...newPromo, discount_percent: e.target.value })}
                    className="min-h-[40px] rounded-none border border-[#e3dcd2] px-3 text-sm"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Min (€)"
                    value={newPromo.min_order}
                    onChange={(e) => setNewPromo({ ...newPromo, min_order: e.target.value })}
                    className="min-h-[40px] rounded-none border border-[#e3dcd2] px-3 text-sm"
                  />
                  <button
                    type="submit"
                    className="min-h-[40px] cursor-pointer rounded-none bg-[#9a743b] px-4 text-xs font-semibold text-white hover:bg-[#7d5c2b]"
                  >
                    + Créer
                  </button>
                </form>

                <div className="mt-4 divide-y divide-[#f0ebe3]">
                  {promos.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                      <div>
                        <span className="font-mono font-bold text-[#141210]">{p.code}</span>
                        <span className="ml-2 text-xs text-[#665e57]">
                          -{p.discount_percent}% (min {p.min_order} €) · {p.uses_count} utilisation(s)
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleTogglePromo(p)}
                          className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold ${
                            p.active ? 'bg-emerald-100 text-emerald-900' : 'bg-stone-200 text-stone-700'
                          }`}
                        >
                          {p.active ? 'Actif' : 'Pause'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeletePromo(p)}
                          className="cursor-pointer text-[#837970] hover:text-rose-700"
                          aria-label={`Supprimer ${p.code}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Loyalty Clients */}
              <div className="rounded-none border border-[#e7e1d8] bg-white p-5">
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-[#9a743b]" />
                  <h2 className="font-editorial text-2xl font-semibold">
                    Fidélité clients (10ᵉ pizza offerte)
                  </h2>
                </div>
                {loyalty.length === 0 ? (
                  <p className="mt-3 text-xs text-[#665e57]">
                    Les clients apparaîtront ici automatiquement dès leur première commande en ligne.
                  </p>
                ) : (
                  <div className="mt-3 divide-y divide-[#f0ebe3]">
                    {loyalty.map((acc) => (
                      <div key={acc.phone} className="flex items-center justify-between py-2.5 text-sm">
                        <div>
                          <p className="font-semibold text-[#141210]">{acc.customer_name || acc.phone}</p>
                          <p className="text-xs text-[#665e57]">{acc.phone}</p>
                        </div>
                        <div className="text-right">
                          <span className="rounded-full bg-[#fbf9f6] px-3 py-1 text-xs font-bold tabular-nums text-[#141210]">
                            {acc.pizzas_count % 10} / 10 pizzas
                          </span>
                          {acc.rewards_earned > 0 && (
                            <p className="mt-1 text-[11px] font-semibold text-[#2f4838]">
                              {acc.rewards_earned} pizza(s) offerte(s) gagnée(s)
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Telegram Actus Broadcast */}
              <div className="rounded-none border border-[#e7e1d8] bg-white p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Send className="h-4 w-4 text-sky-600" />
                    <h2 className="font-editorial text-2xl font-semibold">
                      Actus & Promos Telegram ({tgSubsCount} abonné{tgSubsCount > 1 ? 's' : ''})
                    </h2>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      telegramConfigured
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {telegramConfigured ? 'Bot actif' : 'Token à ajouter dans Coolify'}
                  </span>
                </div>
                <form onSubmit={handleTelegramBroadcast} className="mt-3 space-y-2.5">
                  <textarea
                    rows={2}
                    placeholder="Ex. Ce vendredi soir chez Molino : -15% avec le code BIENVENUE15 !"
                    value={tgBroadcastMsg}
                    onChange={(e) => setTgBroadcastMsg(e.target.value)}
                    className="w-full rounded-none border border-[#e3dcd2] p-3 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={!telegramConfigured}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full bg-sky-600 px-5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-45"
                  >
                    <Send className="h-3.5 w-3.5" /> Diffuser aux clients Telegram
                  </button>
                </form>
              </div>
            </div>
          </section>
        )}

        {/* TAB: ACCOUNTING & STATS */}
        {tab === 'accounting' && (
          <section className="mt-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-none border border-[#e7e1d8] bg-white p-5">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#141210]">
                  Comptabilité & Chiffre d’affaires
                </h2>
                <p className="text-xs text-[#665e57]">
                  Ventilation automatique HT / TVA 10 % (restauration) et export Excel France (.csv).
                </p>
              </div>
              <a
                href="/api/admin/accounting?format=csv"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#2f4838] px-5 text-xs font-semibold text-white hover:bg-[#223629]"
              >
                <Download className="h-4 w-4" /> Exporter CSV Comptable (Excel)
              </a>
            </div>

            {accounting && (
              <>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <div className="rounded-none border border-[#e7e1d8] bg-white p-4">
                    <p className="text-xs text-[#665e57]">CA Aujourd’hui (TTC)</p>
                    <p className="mt-1 text-2xl font-bold tabular-nums text-[#9a743b]">
                      {formatPrice(accounting.revToday)}
                    </p>
                  </div>
                  <div className="rounded-none border border-[#e7e1d8] bg-white p-4">
                    <p className="text-xs text-[#665e57]">CA 7 derniers jours</p>
                    <p className="mt-1 text-2xl font-bold tabular-nums text-[#141210]">
                      {formatPrice(accounting.rev7d)}
                    </p>
                  </div>
                  <div className="rounded-none border border-[#e7e1d8] bg-white p-4">
                    <p className="text-xs text-[#665e57]">CA 30 derniers jours</p>
                    <p className="mt-1 text-2xl font-bold tabular-nums text-[#141210]">
                      {formatPrice(accounting.rev30d)}
                    </p>
                  </div>
                  <div className="rounded-none border border-[#e7e1d8] bg-white p-4">
                    <p className="text-xs text-[#665e57]">Panier moyen</p>
                    <p className="mt-1 text-2xl font-bold tabular-nums text-[#2f4838]">
                      {formatPrice(accounting.avgBasket)}
                    </p>
                  </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-12">
                  {/* Fiscal Summary */}
                  <div className="rounded-none border border-[#e7e1d8] bg-white p-5 lg:col-span-5">
                    <h3 className="font-editorial text-2xl font-semibold text-[#141210]">
                      Récapitulatif fiscal (Cumul)
                    </h3>
                    <dl className="mt-4 space-y-2.5 text-sm">
                      <div className="flex justify-between border-b border-[#f0ebe3] pb-2">
                        <dt className="text-[#665e57]">Commandes validées</dt>
                        <dd className="font-bold tabular-nums">{accounting.ordersCount}</dd>
                      </div>
                      <div className="flex justify-between border-b border-[#f0ebe3] pb-2">
                        <dt className="text-[#665e57]">À emporter / Livraison</dt>
                        <dd className="font-semibold tabular-nums">
                          {accounting.pickupCount} / {accounting.deliveryCount}
                        </dd>
                      </div>
                      <div className="flex justify-between border-b border-[#f0ebe3] pb-2">
                        <dt className="text-[#665e57]">Total remises promos</dt>
                        <dd className="font-semibold tabular-nums text-[#9a743b]">
                          -{formatPrice(accounting.totalDiscount)}
                        </dd>
                      </div>
                      <div className="flex justify-between border-b border-[#f0ebe3] pb-2">
                        <dt className="text-[#665e57]">Total HT estimé</dt>
                        <dd className="font-bold tabular-nums">{formatPrice(accounting.htTotal)}</dd>
                      </div>
                      <div className="flex justify-between border-b border-[#f0ebe3] pb-2">
                        <dt className="text-[#665e57]">TVA collectée (10 %)</dt>
                        <dd className="font-bold tabular-nums">{formatPrice(accounting.tvaTotal)}</dd>
                      </div>
                      <div className="flex justify-between border-b border-[#f0ebe3] pb-2">
                        <dt className="text-[#665e57]">Coût matière estimé</dt>
                        <dd className="font-semibold tabular-nums text-[#665e57]">
                          -{formatPrice(accounting.costTotal || 0)}
                        </dd>
                      </div>
                      <div className="flex justify-between border-b border-[#f0ebe3] pb-2">
                        <dt className="font-semibold text-[#2f4838]">
                          Marge brute estimée ({accounting.marginPercent ?? 0} %)
                        </dt>
                        <dd className="font-bold tabular-nums text-[#2f4838]">
                          {formatPrice(accounting.grossMargin || 0)}
                        </dd>
                      </div>
                      <div className="flex justify-between pt-1 text-base font-bold">
                        <dt>Total TTC</dt>
                        <dd className="tabular-nums text-[#9a743b]">
                          {formatPrice(accounting.revTotal)}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {/* Top Selling Dishes */}
                  <div className="rounded-none border border-[#e7e1d8] bg-white p-5 lg:col-span-7">
                    <h3 className="font-editorial text-2xl font-semibold text-[#141210]">
                      Top plats les plus vendus
                    </h3>
                    {accounting.topItems.length === 0 ? (
                      <p className="mt-4 text-xs text-[#665e57]">
                        Les statistiques apparaîtront dès les premières commandes.
                      </p>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {accounting.topItems.map((item) => {
                          const maxQty = accounting.topItems[0]?.qty || 1;
                          const pct = Math.max(8, Math.round((item.qty / maxQty) * 100));
                          return (
                            <div key={item.name}>
                              <div className="flex justify-between text-sm">
                                <span className="font-semibold text-[#141210]">{item.name}</span>
                                <span className="text-xs font-bold tabular-nums text-[#5a514a]">
                                  {item.qty} vendus · {formatPrice(item.revenue)}
                                </span>
                              </div>
                              <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-[#f3efe8]">
                                <div
                                  className="h-full rounded-full bg-[#9a743b]"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        {/* TAB 4: MENU MANAGEMENT */}
        {tab === 'menu' && (
          <section className="mt-6 space-y-6">
            <form
              onSubmit={handleCreateMenuItem}
              className="rounded-none border border-[#e7e1d8] bg-white p-5"
            >
              <h2 className="font-editorial text-2xl font-semibold text-[#141210]">
                Ajouter un plat à la carte
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  type="text"
                  required
                  placeholder="Nom (ex. Truffe & Burrata)"
                  value={newItem.name}
                  onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                  className="min-h-[42px] rounded-none border border-[#e3dcd2] px-3 text-sm"
                />
                <select
                  value={newItem.category}
                  onChange={(e) =>
                    setNewItem({ ...newItem, category: e.target.value as MenuCategory })
                  }
                  className="min-h-[42px] rounded-none border border-[#e3dcd2] px-3 text-sm"
                >
                  <option value="signatures">Signatures Molino</option>
                  <option value="classiques">Classiques Italiennes</option>
                  <option value="desserts">Desserts Maison</option>
                  <option value="boissons">Boissons</option>
                </select>
                <input
                  type="number"
                  step="0.10"
                  min="1"
                  required
                  placeholder="Prix (€)"
                  value={newItem.price}
                  onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                  className="min-h-[42px] rounded-none border border-[#e3dcd2] px-3 text-sm"
                />
                <input
                  type="text"
                  placeholder="Badge (ex. Nouveau)"
                  value={newItem.badge}
                  onChange={(e) => setNewItem({ ...newItem, badge: e.target.value })}
                  className="min-h-[42px] rounded-none border border-[#e3dcd2] px-3 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Ingrédients / description"
                  value={newItem.description}
                  onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                  className="min-h-[42px] rounded-none border border-[#e3dcd2] px-3 text-sm sm:col-span-2 lg:col-span-3"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[#9a743b] px-4 text-sm font-semibold text-white hover:bg-[#7d5c2b]"
                >
                  <Plus className="h-4 w-4" /> Ajouter
                </button>
              </div>
            </form>

            <div className="overflow-hidden rounded-none border border-[#e7e1d8] bg-white">
              <div className="divide-y divide-[#f0ebe3]">
                {menu.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#141210]">
                        {item.name}{' '}
                        <span className="ml-1.5 text-xs font-normal uppercase text-[#837970]">
                          ({item.category})
                        </span>
                      </p>
                      <p className="truncate text-xs text-[#665e57]">{item.description}</p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <input
                        type="number"
                        step="0.10"
                        defaultValue={item.price.toFixed(2)}
                        onBlur={(e) => {
                          const val = Number(e.target.value);
                          if (val !== item.price) void updateMenuItemPrice(item, val);
                        }}
                        aria-label={`Prix de ${item.name}`}
                        className="w-22 rounded-lg border border-[#e3dcd2] px-2.5 py-1.5 text-right text-sm font-semibold tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => void toggleMenuItemAvailable(item)}
                        className={`min-w-[100px] cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold ${
                          item.available
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {item.available ? 'Disponible' : 'Rupture'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteMenuItem(item)}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#837970] hover:bg-rose-50 hover:text-rose-700"
                        aria-label={`Supprimer ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* TAB 5: SETTINGS & FREE NOTIFICATIONS */}
        {tab === 'settings' && (
          <section className="mt-6">
            <form
              onSubmit={saveSettings}
              className="max-w-2xl space-y-5 rounded-none border border-[#e7e1d8] bg-white p-6"
            >
              <h2 className="font-editorial text-2xl font-semibold text-[#141210]">
                Contrôle du service & Alertes gratuites
              </h2>

              <label className="flex cursor-pointer items-center justify-between rounded-none border border-[#e7e1d8] p-4">
                <div>
                  <p className="text-sm font-semibold text-[#141210]">Commandes en ligne</p>
                  <p className="text-xs text-[#665e57]">
                    Désactivez en 1 clic lors d’un coup de feu trop intense.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.orders_enabled}
                  onChange={(e) =>
                    setSettings({ ...settings, orders_enabled: e.target.checked })
                  }
                  className="h-5 w-5 accent-[#9a743b]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-none border border-[#e7e1d8] p-4">
                <div>
                  <p className="text-sm font-semibold text-[#141210]">Réservations de table</p>
                  <p className="text-xs text-[#665e57]">
                    Autoriser les clients à réserver une table depuis le site.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.reservations_enabled}
                  onChange={(e) =>
                    setSettings({ ...settings, reservations_enabled: e.target.checked })
                  }
                  className="h-5 w-5 accent-[#9a743b]"
                />
              </label>

              {/* Free Push Notifications via ntfy.sh */}
              <div className="rounded-none border border-[#e7e1d8] bg-[#fbf9f6] p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-[#141210]">
                  <Bell className="h-4 w-4 text-[#9a743b]" />
                  <span>Alertes push gratuites sur téléphone (ntfy.sh)</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#665e57]">
                  Installez l’app gratuite <strong>ntfy</strong> sur iPhone/Android, abonnez-vous à
                  un nom de topic secret (ex. <code>molino-cuisine-75017</code>) et renseignez-le
                  ici pour recevoir une notification instantanée à chaque commande ou réservation.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <input
                    type="text"
                    placeholder="ex. molino-cuisine-75017"
                    value={settings.ntfy_topic}
                    onChange={(e) => setSettings({ ...settings, ntfy_topic: e.target.value })}
                    className="min-h-[42px] flex-1 rounded-none border border-[#e3dcd2] bg-white px-3.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => void testNtfy()}
                    className="min-h-[42px] cursor-pointer rounded-none border border-[#141210] bg-white px-4 text-xs font-semibold text-[#141210] hover:bg-[#141210] hover:text-white"
                  >
                    Tester la notif
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#5a514a]">
                  Numéro WhatsApp du restaurant (pour les reçus clients)
                </label>
                <input
                  type="tel"
                  placeholder="06 12 34 56 78 ou 09 53 64 87 54"
                  value={settings.whatsapp_phone}
                  onChange={(e) => setSettings({ ...settings, whatsapp_phone: e.target.value })}
                  className="min-h-[44px] w-full rounded-none border border-[#e3dcd2] px-3.5 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#5a514a]">
                    Temps moyen de préparation (minutes)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={settings.prep_time_minutes}
                    onChange={(e) =>
                      setSettings({ ...settings, prep_time_minutes: Number(e.target.value) })
                    }
                    className="min-h-[44px] w-full rounded-none border border-[#e3dcd2] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#5a514a]">
                    Anti-rush : articles max par créneau horaire
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={settings.max_pizzas_per_slot || 8}
                    onChange={(e) =>
                      setSettings({ ...settings, max_pizzas_per_slot: Number(e.target.value) })
                    }
                    className="min-h-[44px] w-full rounded-none border border-[#e3dcd2] px-3.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#5a514a]">
                  Bandeau d’annonce en haut du site (laisser vide pour masquer)
                </label>
                <input
                  type="text"
                  placeholder="Ex. Offre du soir : 1 tiramisu offert dès 40 € de commande"
                  value={settings.banner_message}
                  onChange={(e) => setSettings({ ...settings, banner_message: e.target.value })}
                  className="min-h-[44px] w-full rounded-none border border-[#e3dcd2] px-3.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#5a514a]">
                  Résumé des horaires affiché sur le site
                </label>
                <input
                  type="text"
                  value={settings.hours_summary}
                  onChange={(e) => setSettings({ ...settings, hours_summary: e.target.value })}
                  className="min-h-[44px] w-full rounded-none border border-[#e3dcd2] px-3.5 text-sm"
                />
              </div>

              <button
                type="submit"
                className="min-h-[46px] cursor-pointer rounded-full bg-[#141210] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#9a743b]"
              >
                Enregistrer les paramètres
              </button>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}
