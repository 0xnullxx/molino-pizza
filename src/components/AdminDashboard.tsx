'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ChefHat,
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
} from 'lucide-react';
import type {
  MenuCategory,
  MenuItem,
  Order,
  OrderStatus,
  Reservation,
  ReservationStatus,
  StoreSettings,
} from '@/lib/types';

interface AdminDashboardProps {
  initialAuthenticated: boolean;
  initialOrders: Order[];
  initialReservations: Reservation[];
  initialMenu: MenuItem[];
  initialSettings: StoreSettings;
}

type TabKey = 'orders' | 'reservations' | 'menu' | 'settings';

const ORDER_STATUS_META: Record<OrderStatus, { label: string; badge: string }> = {
  pending: { label: 'Nouvelle', badge: 'bg-[#b93824]/15 text-[#942919] border-[#b93824]/30' },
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

export function AdminDashboard({
  initialAuthenticated,
  initialOrders,
  initialReservations,
  initialMenu,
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
  const [settings, setSettings] = useState<StoreSettings>(initialSettings);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState('');

  // New menu item form
  const [newItem, setNewItem] = useState({
    name: '',
    category: 'signatures' as MenuCategory,
    description: '',
    price: '',
    badge: '',
    vegetarian: false,
  });

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  const fetchAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const [ordRes, resRes, menuRes, setRes] = await Promise.all([
        fetch('/api/orders'),
        fetch('/api/reservations'),
        fetch('/api/menu?all=1'),
        fetch('/api/settings'),
      ]);
      if (ordRes.status === 401) {
        setAuthenticated(false);
        return;
      }
      const [ordData, resData, menuData, setData] = await Promise.all([
        ordRes.json(),
        resRes.json(),
        menuRes.json(),
        setRes.json(),
      ]);
      setOrders(ordData.orders || []);
      setReservations(resData.reservations || []);
      setMenu(menuData.items || []);
      if (setData.settings) setSettings(setData.settings);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!authenticated) return;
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
      <div className="flex min-h-dvh items-center justify-center bg-[#1a1412] px-4">
        <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#faf6f0] p-7 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1a1412] text-[#e5a862]">
              <ChefHat className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-editorial text-2xl font-bold text-[#1a1412]">
                Espace Pizzaiolo
              </h1>
              <p className="text-xs text-[#665850]">Molino Pizza · Paris 17e</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-pass" className="mb-1.5 block text-xs font-semibold text-[#5c4f47]">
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
                  className="min-h-[46px] w-full rounded-xl border border-[#dfd1c0] bg-white pr-3.5 pl-10 text-sm outline-none focus:border-[#b93824]"
                />
              </div>
            </div>

            {loginError && (
              <p className="text-xs font-medium text-[#b93824]" role="alert">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="min-h-[46px] w-full cursor-pointer rounded-full bg-[#b93824] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#942919] disabled:opacity-50"
            >
              {loginLoading ? 'Connexion…' : 'Accéder au tableau de bord'}
            </button>
          </form>

          <div className="mt-5 text-center">
            <Link href="/" className="text-xs font-medium text-[#665850] hover:text-[#1a1412]">
              ← Retour au site vitrine
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#f5efe7] text-[#1f1714]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#e5d8c8] bg-[#1a1412] text-[#faf6f0]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#b93824] text-white">
              <ChefHat className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-editorial text-xl font-bold leading-none">
                Molino Pizza · Cuisine & Salle
              </h1>
              <p className="mt-0.5 text-[11px] text-[#c7b9ac]">
                Synchro automatique toutes les 10s
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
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

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-4 z-50 rounded-xl bg-[#1a1412] px-4 py-3 text-sm font-medium text-white shadow-xl"
        >
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* KPIs */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#e5d8c8] bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-[#665850]">
              <span>Nouvelles commandes</span>
              <Flame className="h-4 w-4 text-[#b93824]" />
            </div>
            <p className="mt-1.5 text-3xl font-bold tabular-nums text-[#b93824]">
              {kpis.pendingOrders}
            </p>
          </div>
          <div className="rounded-2xl border border-[#e5d8c8] bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-[#665850]">
              <span>Commandes actives</span>
              <ShoppingBag className="h-4 w-4 text-[#1a1412]" />
            </div>
            <p className="mt-1.5 text-3xl font-bold tabular-nums text-[#1a1412]">
              {kpis.activeOrders}
            </p>
          </div>
          <div className="rounded-2xl border border-[#e5d8c8] bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-[#665850]">
              <span>Réservations actives</span>
              <Calendar className="h-4 w-4 text-[#35543b]" />
            </div>
            <p className="mt-1.5 text-3xl font-bold tabular-nums text-[#35543b]">
              {kpis.activeRes}
            </p>
          </div>
          <div className="rounded-2xl border border-[#e5d8c8] bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-[#665850]">
              <span>Total commandes</span>
              <Euro className="h-4 w-4 text-[#b8863b]" />
            </div>
            <p className="mt-1.5 text-3xl font-bold tabular-nums text-[#1a1412]">
              {formatPrice(kpis.revenue)}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-b border-[#e5d8c8] pb-3">
          {[
            { key: 'orders' as TabKey, label: 'Commandes', icon: ShoppingBag, count: kpis.activeOrders },
            { key: 'reservations' as TabKey, label: 'Réservations', icon: Calendar, count: kpis.activeRes },
            { key: 'menu' as TabKey, label: 'La Carte', icon: UtensilsCrossed, count: menu.length },
            { key: 'settings' as TabKey, label: 'Service & Horaires', icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-[#1a1412] text-white'
                    : 'border border-[#dfd1c0] bg-white text-[#4a3e37] hover:border-[#1a1412]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
                {item.count !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-[#f4ece1] text-[#1a1412]'
                    }`}
                  >
                    {item.count}
                  </span>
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
                    ? 'bg-[#b93824] text-white'
                    : 'border border-[#dfd1c0] bg-white text-[#5c4f47]'
                }`}
              >
                En cours ({kpis.activeOrders})
              </button>
              <button
                type="button"
                onClick={() => setOrderFilter('all')}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  orderFilter === 'all'
                    ? 'bg-[#b93824] text-white'
                    : 'border border-[#dfd1c0] bg-white text-[#5c4f47]'
                }`}
              >
                Historique complet ({orders.length})
              </button>
            </div>

            {visibleOrders.length === 0 ? (
              <div className="rounded-2xl border border-[#e5d8c8] bg-white p-12 text-center text-sm text-[#665850]">
                Aucune commande à afficher pour le moment.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {visibleOrders.map((order) => {
                  const meta = ORDER_STATUS_META[order.status];
                  return (
                    <article
                      key={order.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#e5d8c8] bg-white p-5 shadow-xs"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-base font-bold text-[#1a1412]">
                              {order.order_code}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badge}`}
                            >
                              {meta.label}
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#faf6f0] px-2.5 py-1 text-xs font-semibold text-[#4a3e37]">
                            {order.order_type === 'delivery' ? (
                              <>
                                <Truck className="h-3.5 w-3.5 text-[#b93824]" /> Livraison
                              </>
                            ) : (
                              <>
                                <Store className="h-3.5 w-3.5 text-[#35543b]" /> À emporter
                              </>
                            )}
                          </span>
                        </div>

                        <div className="mt-3 space-y-1 text-xs text-[#5c4f47]">
                          <p className="text-sm font-semibold text-[#1a1412]">
                            {order.customer_name} ·{' '}
                            <a href={`tel:${order.customer_phone}`} className="text-[#b93824] underline">
                              {order.customer_phone}
                            </a>
                          </p>
                          <p className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" /> Créneau :{' '}
                            <strong>{order.requested_time}</strong>
                          </p>
                          {order.delivery_address && (
                            <p className="flex items-start gap-1.5">
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b93824]" />
                              <span>{order.delivery_address}</span>
                            </p>
                          )}
                        </div>

                        <ul className="mt-3 space-y-1.5 rounded-xl bg-[#faf6f0] p-3 text-sm">
                          {order.items.map((it, idx) => (
                            <li key={idx} className="flex justify-between gap-2">
                              <span>
                                <strong className="tabular-nums">{it.quantity}×</strong> {it.name}
                              </span>
                              <span className="tabular-nums text-[#665850]">
                                {formatPrice(it.price * it.quantity)}
                              </span>
                            </li>
                          ))}
                        </ul>

                        {order.notes && (
                          <p className="mt-2.5 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-950">
                            Note client : {order.notes}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e7dc] pt-3.5">
                        <span className="text-base font-bold tabular-nums text-[#1a1412]">
                          Total : {formatPrice(order.total)}
                        </span>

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
                              className="cursor-pointer rounded-full bg-[#35543b] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#27402c]"
                            >
                              Marquer prête
                            </button>
                          )}
                          {order.status === 'ready' && (
                            <button
                              type="button"
                              onClick={() => void setOrderStatus(order.id, 'completed')}
                              className="cursor-pointer rounded-full bg-[#1a1412] px-3.5 py-2 text-xs font-semibold text-white"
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

        {/* TAB 2: RESERVATIONS */}
        {tab === 'reservations' && (
          <section className="mt-6 space-y-3">
            {reservations.length === 0 ? (
              <div className="rounded-2xl border border-[#e5d8c8] bg-white p-12 text-center text-sm text-[#665850]">
                Aucune réservation enregistrée pour le moment.
              </div>
            ) : (
              reservations.map((res) => {
                const meta = RES_STATUS_META[res.status];
                return (
                  <article
                    key={res.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e5d8c8] bg-white p-5 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold">{res.reservation_code}</span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badge}`}
                        >
                          {meta.label}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#faf6f0] px-2.5 py-0.5 text-xs font-semibold">
                          <Users className="h-3.5 w-3.5 text-[#b93824]" /> {res.guests} pers.
                        </span>
                      </div>
                      <p className="text-base font-semibold text-[#1a1412]">
                        {res.date} à {res.time} — {res.customer_name}
                      </p>
                      <p className="flex items-center gap-2 text-xs text-[#665850]">
                        <Phone className="h-3.5 w-3.5" />
                        <a href={`tel:${res.customer_phone}`} className="font-semibold text-[#b93824] underline">
                          {res.customer_phone}
                        </a>
                        {res.notes && <span>· Note : {res.notes}</span>}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {res.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => void setReservationStatus(res.id, 'confirmed')}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#35543b] px-4 py-2 text-xs font-semibold text-white"
                        >
                          <Check className="h-3.5 w-3.5" /> Confirmer
                        </button>
                      )}
                      {res.status === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => void setReservationStatus(res.id, 'seated')}
                          className="cursor-pointer rounded-full bg-[#1a1412] px-4 py-2 text-xs font-semibold text-white"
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

        {/* TAB 3: MENU MANAGEMENT */}
        {tab === 'menu' && (
          <section className="mt-6 space-y-6">
            {/* Add new dish */}
            <form
              onSubmit={handleCreateMenuItem}
              className="rounded-2xl border border-[#e5d8c8] bg-white p-5"
            >
              <h2 className="font-editorial text-2xl font-semibold text-[#1a1412]">
                Ajouter un plat à la carte
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  type="text"
                  required
                  placeholder="Nom (ex. Truffe & Burrata)"
                  value={newItem.name}
                  onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                  className="min-h-[42px] rounded-xl border border-[#dfd1c0] px-3 text-sm"
                />
                <select
                  value={newItem.category}
                  onChange={(e) =>
                    setNewItem({ ...newItem, category: e.target.value as MenuCategory })
                  }
                  className="min-h-[42px] rounded-xl border border-[#dfd1c0] px-3 text-sm"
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
                  className="min-h-[42px] rounded-xl border border-[#dfd1c0] px-3 text-sm"
                />
                <input
                  type="text"
                  placeholder="Badge (ex. Nouveau)"
                  value={newItem.badge}
                  onChange={(e) => setNewItem({ ...newItem, badge: e.target.value })}
                  className="min-h-[42px] rounded-xl border border-[#dfd1c0] px-3 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Ingrédients / description"
                  value={newItem.description}
                  onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                  className="min-h-[42px] rounded-xl border border-[#dfd1c0] px-3 text-sm sm:col-span-2 lg:col-span-3"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#b93824] px-4 text-sm font-semibold text-white hover:bg-[#942919]"
                >
                  <Plus className="h-4 w-4" /> Ajouter
                </button>
              </div>
            </form>

            {/* Menu list */}
            <div className="overflow-hidden rounded-2xl border border-[#e5d8c8] bg-white">
              <div className="divide-y divide-[#efe6db]">
                {menu.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#1a1412]">
                        {item.name}{' '}
                        <span className="ml-1.5 text-xs font-normal uppercase text-[#8c7b6f]">
                          ({item.category})
                        </span>
                      </p>
                      <p className="truncate text-xs text-[#665850]">{item.description}</p>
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
                        className="w-22 rounded-lg border border-[#dfd1c0] px-2.5 py-1.5 text-right text-sm font-semibold tabular-nums"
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
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#8c7b6f] hover:bg-rose-50 hover:text-rose-700"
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

        {/* TAB 4: SETTINGS */}
        {tab === 'settings' && (
          <section className="mt-6">
            <form
              onSubmit={saveSettings}
              className="max-w-2xl space-y-5 rounded-2xl border border-[#e5d8c8] bg-white p-6"
            >
              <h2 className="font-editorial text-2xl font-semibold text-[#1a1412]">
                Contrôle rapide du service
              </h2>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#e5d8c8] p-4">
                <div>
                  <p className="text-sm font-semibold text-[#1a1412]">Commandes en ligne</p>
                  <p className="text-xs text-[#665850]">
                    Désactivez en 1 clic lors d’un coup de feu trop intense.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.orders_enabled}
                  onChange={(e) =>
                    setSettings({ ...settings, orders_enabled: e.target.checked })
                  }
                  className="h-5 w-5 accent-[#b93824]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#e5d8c8] p-4">
                <div>
                  <p className="text-sm font-semibold text-[#1a1412]">Réservations de table</p>
                  <p className="text-xs text-[#665850]">
                    Autoriser les clients à réserver une table depuis le site.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.reservations_enabled}
                  onChange={(e) =>
                    setSettings({ ...settings, reservations_enabled: e.target.checked })
                  }
                  className="h-5 w-5 accent-[#b93824]"
                />
              </label>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#5c4f47]">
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
                  className="min-h-[44px] w-36 rounded-xl border border-[#dfd1c0] px-3.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#5c4f47]">
                  Bandeau d’annonce en haut du site (laisser vide pour masquer)
                </label>
                <input
                  type="text"
                  placeholder="Ex. Offre du soir : 1 tiramisu offert dès 40 € de commande"
                  value={settings.banner_message}
                  onChange={(e) => setSettings({ ...settings, banner_message: e.target.value })}
                  className="min-h-[44px] w-full rounded-xl border border-[#dfd1c0] px-3.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#5c4f47]">
                  Résumé des horaires affiché sur le site
                </label>
                <input
                  type="text"
                  value={settings.hours_summary}
                  onChange={(e) => setSettings({ ...settings, hours_summary: e.target.value })}
                  className="min-h-[44px] w-full rounded-xl border border-[#dfd1c0] px-3.5 text-sm"
                />
              </div>

              <button
                type="submit"
                className="min-h-[46px] cursor-pointer rounded-full bg-[#1a1412] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#b93824]"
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
