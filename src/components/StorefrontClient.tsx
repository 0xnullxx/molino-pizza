'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  Phone,
  MapPin,
  Clock,
  Star,
  Plus,
  Minus,
  X,
  CheckCircle2,
  Calendar,
  Users,
  Leaf,
  Flame,
  Sparkles,
  ChefHat,
  ArrowRight,
  ExternalLink,
  Truck,
  Store,
  Menu as MenuIcon,
} from 'lucide-react';
import type { MenuCategory, MenuItem, Order, Reservation, StoreSettings } from '@/lib/types';
import { TiltCard3D } from './TiltCard3D';

interface StorefrontClientProps {
  initialMenu: MenuItem[];
  settings: StoreSettings;
}

const CATEGORY_LABELS: Record<'all' | MenuCategory, string> = {
  all: 'Toute la carte',
  signatures: 'Signatures Molino',
  classiques: 'Classiques Italiennes',
  desserts: 'Desserts Maison',
  boissons: 'Boissons',
};

const TIME_SLOTS_ORDER = [
  'Dès que possible',
  '18:45',
  '19:00',
  '19:30',
  '20:00',
  '20:30',
  '21:00',
  '21:30',
  '22:00',
  '22:30',
  '23:00',
];

const TIME_SLOTS_RES = [
  '18:30',
  '19:00',
  '19:30',
  '20:00',
  '20:30',
  '21:00',
  '21:30',
  '22:00',
  '22:30',
];

function formatPrice(value: number) {
  return value.toFixed(2).replace('.', ',') + ' €';
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function StorefrontClient({ initialMenu, settings }: StorefrontClientProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | MenuCategory>('all');
  const [vegOnly, setVegOnly] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Cart state
  const [cart, setCart] = useState<Record<number, number>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [orderType, setOrderType] = useState<'pickup' | 'delivery'>('pickup');
  const [orderForm, setOrderForm] = useState({
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    delivery_address: '',
    requested_time: 'Dès que possible',
    notes: '',
  });
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  // Reservation state
  const [resForm, setResForm] = useState({
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    date: getTodayIso(),
    time: '20:00',
    guests: 2,
    notes: '',
  });
  const [resLoading, setResLoading] = useState(false);
  const [resError, setResError] = useState('');
  const [confirmedRes, setConfirmedRes] = useState<Reservation | null>(null);

  const menuById = useMemo(() => new Map(initialMenu.map((m) => [m.id, m])), [initialMenu]);

  const filteredMenu = useMemo(() => {
    return initialMenu.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (vegOnly && !item.vegetarian) return false;
      return true;
    });
  }, [initialMenu, selectedCategory, vegOnly]);

  const cartEntries = useMemo(() => {
    return Object.entries(cart)
      .map(([idStr, qty]) => {
        const item = menuById.get(Number(idStr));
        if (!item || qty <= 0) return null;
        return { item, quantity: qty };
      })
      .filter((e): e is NonNullable<typeof e> => e !== null);
  }, [cart, menuById]);

  const cartCount = useMemo(
    () => cartEntries.reduce((sum, e) => sum + e.quantity, 0),
    [cartEntries]
  );

  const cartTotal = useMemo(
    () => cartEntries.reduce((sum, e) => sum + e.item.price * e.quantity, 0),
    [cartEntries]
  );

  function addToCart(id: number) {
    setCart((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
    setConfirmedOrder(null);
  }

  function decrementCart(id: number) {
    setCart((prev) => {
      const nextQty = (prev[id] || 0) - 1;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: nextQty };
    });
  }

  async function submitOrder(e: React.FormEvent) {
    e.preventDefault();
    setOrderError('');
    if (cartEntries.length === 0) return;

    setOrderLoading(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...orderForm,
          order_type: orderType,
          items: cartEntries.map((entry) => ({
            id: entry.item.id,
            quantity: entry.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOrderError(data.error || 'Une erreur est survenue.');
      } else {
        setConfirmedOrder(data.order);
        setCart({});
        setOrderForm({
          customer_name: '',
          customer_phone: '',
          customer_email: '',
          delivery_address: '',
          requested_time: 'Dès que possible',
          notes: '',
        });
      }
    } catch {
      setOrderError('Impossible de joindre le serveur. Veuillez réessayer.');
    } finally {
      setOrderLoading(false);
    }
  }

  async function submitReservation(e: React.FormEvent) {
    e.preventDefault();
    setResError('');
    setResLoading(true);
    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(resForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setResError(data.error || 'Impossible de valider la réservation.');
      } else {
        setConfirmedRes(data.reservation);
        setResForm({
          customer_name: '',
          customer_phone: '',
          customer_email: '',
          date: getTodayIso(),
          time: '20:00',
          guests: 2,
          notes: '',
        });
      }
    } catch {
      setResError('Erreur réseau. Veuillez appeler le 09 53 64 87 54.');
    } finally {
      setResLoading(false);
    }
  }

  return (
    <div className="min-h-dvh bg-[#faf6f0] text-[#221916]">
      {/* Announcement Banner */}
      {settings.banner_message && (
        <div className="bg-[#b93824] px-4 py-2 text-center text-sm font-medium text-white">
          {settings.banner_message}
        </div>
      )}

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-[#e5d8c8]/80 bg-[#faf6f0]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <a href="#" className="group flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1a1412] text-[#faf6f0] transition-transform duration-200 group-hover:scale-105">
              <Flame className="h-5 w-5 text-[#e2a354]" />
            </div>
            <div>
              <span className="font-editorial block text-2xl font-bold leading-none tracking-tight text-[#1a1412]">
                Molino Pizza
              </span>
              <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#665850]">
                Paris 17e · Artisanale
              </span>
            </div>
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#3b2f2a] md:flex">
            <a href="#maison" className="transition-colors hover:text-[#b93824]">
              La Maison
            </a>
            <a href="#carte" className="transition-colors hover:text-[#b93824]">
              La Carte
            </a>
            <a href="#reserver" className="transition-colors hover:text-[#b93824]">
              Réserver
            </a>
            <a href="#infos" className="transition-colors hover:text-[#b93824]">
              Accès & Horaires
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href="tel:0953648754"
              className="hidden items-center gap-2 rounded-full border border-[#d8c8b6] px-3.5 py-2 text-sm font-medium text-[#221916] transition-colors hover:border-[#b93824] hover:text-[#b93824] sm:inline-flex"
            >
              <Phone className="h-4 w-4" />
              <span className="tabular-nums">09 53 64 87 54</span>
            </a>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#b93824] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#942919]"
              aria-label="Ouvrir le panier"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Panier</span>
              {cartCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#1a1412] px-1.5 text-xs font-bold tabular-nums text-white">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#d8c8b6] text-[#221916] md:hidden"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileMenuOpen && (
          <div className="border-t border-[#e5d8c8] bg-[#faf6f0] px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3 text-base font-medium">
              <a href="#maison" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                La Maison
              </a>
              <a href="#carte" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                La Carte
              </a>
              <a href="#reserver" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Réserver une table
              </a>
              <a href="#infos" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Accès & Horaires
              </a>
              <a
                href="tel:0953648754"
                className="mt-1 inline-flex items-center gap-2 text-[#b93824]"
              >
                <Phone className="h-4 w-4" /> 09 53 64 87 54
              </a>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#1a1412] text-[#faf6f0]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, rgba(185,56,36,0.45), transparent 48%), radial-gradient(circle at 80% 75%, rgba(184,134,59,0.3), transparent 45%)',
          }}
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 md:grid-cols-12 md:py-20 lg:py-24">
          <div className="md:col-span-6 lg:col-span-6">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium tracking-wide text-[#f0d8b6]">
              <Star className="h-3.5 w-3.5 fill-[#e2a354] text-[#e2a354]" />
              <span>4,8 / 5 sur Google · 5 Rue Sauffroy, Paris 17e</span>
            </div>

            <h1 className="font-editorial text-5xl font-semibold leading-[1.04] tracking-tight text-[#faf6f0] sm:text-6xl lg:text-[64px]">
              L’authenticité italienne,{' '}
              <span className="italic text-[#e5a862]">au cœur des Batignolles.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#d7cbc0] sm:text-lg">
              Pâte façonnée dans la tradition, mozzarella fior di latte, burrata crémeuse des
              Pouilles et desserts maison préparés chaque soir. Sur place, à emporter ou en
              livraison.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="#carte"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#b93824] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-black/25 transition-all duration-200 hover:bg-[#cf422c]"
              >
                <span>Commander en ligne</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#reserver"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-white/25 bg-white/5 px-6 py-3 text-sm font-semibold text-[#faf6f0] transition-colors duration-200 hover:border-white/50 hover:bg-white/10"
              >
                <Calendar className="h-4 w-4 text-[#e5a862]" />
                <span>Réserver une table</span>
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-6 text-xs text-[#c7b9ac] sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-[#e5a862]" />
                Prêt en ~{settings.prep_time_minutes} min
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#e5a862]" />
                Métro La Fourche / Guy Môquet
              </span>
            </div>
          </div>

          <div className="md:col-span-6 lg:col-span-6">
            <TiltCard3D className="overflow-hidden rounded-3xl border border-white/15 bg-[#251d1a] shadow-2xl shadow-black/50">
              <div className="relative aspect-[16/11] w-full overflow-hidden">
                <img
                  src="/images/hero-pizza.jpg"
                  alt="Pizza artisanale Molino Pizza sortie du four, mozzarella fior di latte et basilic frais"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-5">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#e5a862]">
                        Fait minute · Chaque soir
                      </p>
                      <p className="font-editorial text-2xl font-semibold text-white">
                        Margherita & Signatures DOP
                      </p>
                    </div>
                    <span className="rounded-full border border-white/20 bg-black/40 px-3 py-1 text-xs font-medium text-[#faf6f0] backdrop-blur-sm">
                      Dès 12,90 €
                    </span>
                  </div>
                </div>
              </div>
            </TiltCard3D>
          </div>
        </div>
      </section>

      {/* La Maison / Savoir-faire */}
      <section id="maison" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#b93824]">
              La Maison Molino
            </p>
            <h2 className="font-editorial mt-2 text-4xl font-semibold leading-tight text-[#1a1412] sm:text-5xl">
              Des produits d’Italie, un savoir-faire de quartier.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#5c4f47]">
              Rue Sauffroy, à deux pas de La Fourche, Molino Pizza célèbre la générosité de la
              cuisine italienne. Chaque pizza est garnie d’ingrédients soigneusement sélectionnés —
              gorgonzola DOP, olives Taggiasca, burrata fraîche, pesto de basilic — et complétée par
              nos desserts maison.
            </p>

            <div className="mt-7 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#e5d8c8] bg-white p-4">
                <Flame className="h-5 w-5 text-[#b93824]" />
                <h3 className="mt-2.5 text-sm font-bold text-[#1a1412]">Cuisson maîtrisée</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#665850]">
                  Pâte légère et bordure dorée, travaillée chaque jour pour un équilibre croustillant
                  et moelleux.
                </p>
              </div>
              <div className="rounded-2xl border border-[#e5d8c8] bg-white p-4">
                <Sparkles className="h-5 w-5 text-[#35543b]" />
                <h3 className="mt-2.5 text-sm font-bold text-[#1a1412]">Ingrédients DOP</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#665850]">
                  Burrata crémeuse, gorgonzola DOP, taleggio, bresaola et tiramisu au mascarpone
                  maison.
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
            <TiltCard3D maxTilt={5} className="overflow-hidden rounded-3xl border border-[#e5d8c8] bg-white shadow-md">
              <div className="aspect-[4/3] overflow-hidden">
                <img
                  src="/images/signature-burrata.jpg"
                  alt="Pizza signature Bresaola Burrata de Molino Pizza"
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#b93824]">
                  Signature de la maison
                </span>
                <p className="font-editorial mt-0.5 text-2xl font-semibold text-[#1a1412]">
                  Bresaola & Burrata
                </p>
                <p className="mt-1 text-xs text-[#665850]">
                  Burrata entière, bresaola, pesto basilic, roquette & parmesan.
                </p>
              </div>
            </TiltCard3D>

            <TiltCard3D maxTilt={5} className="overflow-hidden rounded-3xl border border-[#e5d8c8] bg-white shadow-md sm:mt-8">
              <div className="aspect-[4/3] overflow-hidden">
                <img
                  src="/images/desserts-molino.jpg"
                  alt="Tiramisu cacao maison et cannoli siciliens ricotta pistache"
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#35543b]">
                  Dolci faits maison
                </span>
                <p className="font-editorial mt-0.5 text-2xl font-semibold text-[#1a1412]">
                  Tiramisu & Cannoli
                </p>
                <p className="mt-1 text-xs text-[#665850]">
                  Tiramisu au cacao maison et cannoli siciliens ricotta & pistache.
                </p>
              </div>
            </TiltCard3D>
          </div>
        </div>
      </section>

      {/* La Carte */}
      <section id="carte" className="border-y border-[#e5d8c8] bg-[#f4ece1]/60 py-16 md:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#b93824]">
                La Carte Molino
              </p>
              <h2 className="font-editorial mt-2 text-4xl font-semibold text-[#1a1412] sm:text-5xl">
                Pizzas & Douceurs Italiennes
              </h2>
              <p className="mt-2 max-w-xl text-sm text-[#665850]">
                Ajoutez vos plats au panier pour commander directement auprès de la pizzeria — sans
                commission de plateforme.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setVegOnly((v) => !v)}
              className={`inline-flex min-h-[44px] w-fit cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                vegOnly
                  ? 'border-[#35543b] bg-[#35543b] text-white'
                  : 'border-[#d8c8b6] bg-white text-[#221916] hover:border-[#35543b]'
              }`}
            >
              <Leaf className="h-4 w-4" />
              <span>Végétarien uniquement</span>
            </button>
          </div>

          {/* Category Filters */}
          <div className="mt-8 flex flex-wrap gap-2">
            {(Object.keys(CATEGORY_LABELS) as Array<'all' | MenuCategory>).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[42px] cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 ${
                    active
                      ? 'bg-[#1a1412] text-[#faf6f0] shadow-sm'
                      : 'border border-[#dfd1c0] bg-white text-[#4b3e37] hover:border-[#1a1412]'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              );
            })}
          </div>

          {!settings.orders_enabled && (
            <div className="mt-6 rounded-2xl border border-[#b93824]/30 bg-[#b93824]/10 px-4 py-3 text-sm text-[#8a2617]">
              Les commandes en ligne sont momentanément fermées. Vous pouvez consulter la carte ou
              appeler le <strong>09 53 64 87 54</strong>.
            </div>
          )}

          {/* Menu Grid */}
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMenu.map((item) => {
              const qty = cart[item.id] || 0;
              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#e5d8c8] bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#cfa982] hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-editorial text-2xl font-semibold leading-snug text-[#1a1412]">
                        {item.name}
                      </h3>
                      <span className="shrink-0 text-base font-bold tabular-nums text-[#b93824]">
                        {formatPrice(item.price)}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {item.badge && (
                        <span className="inline-flex items-center rounded-full bg-[#f4ece1] px-2.5 py-0.5 text-[11px] font-semibold text-[#8c5a23]">
                          {item.badge}
                        </span>
                      )}
                      {item.vegetarian === 1 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#ebf3ec] px-2.5 py-0.5 text-[11px] font-semibold text-[#35543b]">
                          <Leaf className="h-3 w-3" /> Végé
                        </span>
                      )}
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-[#62544c]">{item.description}</p>
                  </div>

                  {settings.orders_enabled && (
                    <div className="mt-5 flex items-center justify-end border-t border-[#f0e7dc] pt-3.5">
                      {qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => addToCart(item.id)}
                          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full bg-[#1a1412] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#b93824]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Ajouter</span>
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-2 rounded-full border border-[#1a1412] bg-[#faf6f0] p-1">
                          <button
                            type="button"
                            onClick={() => decrementCart(item.id)}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white text-[#1a1412] transition-colors hover:bg-[#e5d8c8]"
                            aria-label={`Retirer un ${item.name}`}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-6 text-center text-sm font-bold tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => addToCart(item.id)}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#b93824] text-white transition-colors hover:bg-[#942919]"
                            aria-label={`Ajouter un ${item.name}`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {cartCount > 0 && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="inline-flex min-h-[48px] cursor-pointer items-center gap-3 rounded-full bg-[#b93824] px-7 py-3 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-[#942919]"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>
                  Finaliser ma commande ({cartCount} article{cartCount > 1 ? 's' : ''} ·{' '}
                  {formatPrice(cartTotal)})
                </span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Reservation Section */}
      <section id="reserver" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
        <div className="grid gap-10 rounded-3xl border border-[#e5d8c8] bg-white p-6 shadow-sm sm:p-10 lg:grid-cols-12">
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#b93824]">
                Réservation de table
              </p>
              <h2 className="font-editorial mt-2 text-4xl font-semibold leading-tight text-[#1a1412]">
                Réservez votre soirée chez Molino.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#62544c]">
                En couple, entre amis ou en famille : réservez directement en ligne. Votre demande
                arrive instantanément sur l’écran du pizzaiolo pour confirmation rapide.
              </p>
            </div>

            <div className="mt-8 space-y-3 rounded-2xl bg-[#faf6f0] p-5 text-sm">
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#b93824]" />
                <span className="text-[#4a3e37]">{settings.hours_summary}</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-[#b93824]" />
                <a href="tel:0953648754" className="font-semibold text-[#1a1412] hover:text-[#b93824]">
                  09 53 64 87 54 (groupes de plus de 8 pers.)
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            {confirmedRes ? (
              <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-[#35543b]/30 bg-[#ebf3ec]/60 p-8 text-center">
                <CheckCircle2 className="h-12 w-12 text-[#35543b]" />
                <h3 className="font-editorial mt-3 text-3xl font-semibold text-[#1a1412]">
                  Demande enregistrée !
                </h3>
                <p className="mt-2 text-sm text-[#4a3e37]">
                  Référence{' '}
                  <strong className="font-mono text-[#1a1412]">{confirmedRes.reservation_code}</strong>{' '}
                  pour <strong>{confirmedRes.guests} personne(s)</strong> le{' '}
                  <strong>{confirmedRes.date}</strong> à <strong>{confirmedRes.time}</strong>.
                </p>
                <p className="mt-2 text-xs text-[#665850]">
                  Notre équipe vous confirmera si besoin par téléphone. À très vite Rue Sauffroy !
                </p>
                <button
                  type="button"
                  onClick={() => setConfirmedRes(null)}
                  className="mt-6 cursor-pointer rounded-full border border-[#1a1412] px-5 py-2 text-xs font-semibold text-[#1a1412] hover:bg-[#1a1412] hover:text-white"
                >
                  Faire une autre réservation
                </button>
              </div>
            ) : !settings.reservations_enabled ? (
              <div className="flex h-full items-center justify-center rounded-2xl bg-[#faf6f0] p-8 text-center text-sm text-[#665850]">
                Les réservations en ligne sont momentanément fermées. Merci d’appeler le{' '}
                <strong className="ml-1 text-[#1a1412]">09 53 64 87 54</strong>.
              </div>
            ) : (
              <form onSubmit={submitReservation} className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="res-date" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#5c4f47]">
                    Date *
                  </label>
                  <input
                    id="res-date"
                    type="date"
                    required
                    min={getTodayIso()}
                    value={resForm.date}
                    onChange={(e) => setResForm({ ...resForm, date: e.target.value })}
                    className="min-h-[44px] w-full rounded-xl border border-[#dfd1c0] bg-[#faf6f0]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#b93824] focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="res-time" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#5c4f47]">
                      Heure *
                    </label>
                    <select
                      id="res-time"
                      value={resForm.time}
                      onChange={(e) => setResForm({ ...resForm, time: e.target.value })}
                      className="min-h-[44px] w-full rounded-xl border border-[#dfd1c0] bg-[#faf6f0]/60 px-3 py-2.5 text-sm outline-none focus:border-[#b93824] focus:bg-white"
                    >
                      {TIME_SLOTS_RES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="res-guests" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#5c4f47]">
                      Couverts *
                    </label>
                    <div className="relative">
                      <select
                        id="res-guests"
                        value={resForm.guests}
                        onChange={(e) => setResForm({ ...resForm, guests: Number(e.target.value) })}
                        className="min-h-[44px] w-full rounded-xl border border-[#dfd1c0] bg-[#faf6f0]/60 px-3 py-2.5 text-sm outline-none focus:border-[#b93824] focus:bg-white"
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12].map((n) => (
                          <option key={n} value={n}>
                            {n} pers.
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="res-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#5c4f47]">
                    Nom complet *
                  </label>
                  <input
                    id="res-name"
                    type="text"
                    required
                    placeholder="Ex. Marie Laurent"
                    value={resForm.customer_name}
                    onChange={(e) => setResForm({ ...resForm, customer_name: e.target.value })}
                    className="min-h-[44px] w-full rounded-xl border border-[#dfd1c0] bg-[#faf6f0]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#b93824] focus:bg-white"
                  />
                </div>

                <div>
                  <label htmlFor="res-phone" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#5c4f47]">
                    Téléphone *
                  </label>
                  <input
                    id="res-phone"
                    type="tel"
                    required
                    placeholder="06 12 34 56 78"
                    value={resForm.customer_phone}
                    onChange={(e) => setResForm({ ...resForm, customer_phone: e.target.value })}
                    className="min-h-[44px] w-full rounded-xl border border-[#dfd1c0] bg-[#faf6f0]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#b93824] focus:bg-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="res-notes" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#5c4f47]">
                    Demande particulière (allergie, anniversaire, terrasse…)
                  </label>
                  <input
                    id="res-notes"
                    type="text"
                    placeholder="Optionnel"
                    value={resForm.notes}
                    onChange={(e) => setResForm({ ...resForm, notes: e.target.value })}
                    className="min-h-[44px] w-full rounded-xl border border-[#dfd1c0] bg-[#faf6f0]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#b93824] focus:bg-white"
                  />
                </div>

                {resError && (
                  <p className="text-sm font-medium text-[#b93824] sm:col-span-2" role="alert">
                    {resError}
                  </p>
                )}

                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    disabled={resLoading}
                    className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1a1412] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#b93824] disabled:opacity-50"
                  >
                    <Users className="h-4 w-4" />
                    <span>{resLoading ? 'Envoi en cours…' : 'Confirmer la demande de table'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Infos & Google Maps */}
      <section id="infos" className="border-t border-[#e5d8c8] bg-[#f4ece1]/60 py-16">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#b93824]">
                Nous trouver
              </p>
              <h2 className="font-editorial mt-2 text-4xl font-semibold text-[#1a1412]">
                5 Rue Sauffroy, Paris 17e
              </h2>
            </div>

            <div className="space-y-3 text-sm text-[#4a3e37]">
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#b93824]" />
                <span>
                  Quartier La Fourche / Guy Môquet · Métro Ligne 13 (La Fourche à 3 min, Guy Môquet
                  à 5 min)
                </span>
              </p>
              <p className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#b93824]" />
                <span>{settings.hours_summary}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#b93824]" />
                <a href="tel:0953648754" className="font-semibold text-[#1a1412] hover:text-[#b93824]">
                  09 53 64 87 54
                </a>
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <a
                href="https://share.google/yWuRNohwdvT7Nj1nX"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#d8c8b6] bg-white px-4 py-2 text-xs font-semibold text-[#1a1412] hover:border-[#b93824]"
              >
                <span>Google Maps</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://www.ubereats.com/fr/store/molino-pizza-paris-17/OwSXkcTXVMKSIXm7zh0RdQ"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#d8c8b6] bg-white px-4 py-2 text-xs font-semibold text-[#1a1412] hover:border-[#b93824]"
              >
                <span>Uber Eats</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://deliveroo.fr/fr/menu/paris/guy-moquet/pizza-saveur"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#d8c8b6] bg-white px-4 py-2 text-xs font-semibold text-[#1a1412] hover:border-[#b93824]"
              >
                <span>Deliveroo</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-[#e5d8c8] bg-white shadow-sm lg:col-span-7">
            <iframe
              title="Carte Molino Pizza — 5 Rue Sauffroy, 75017 Paris"
              src="https://www.google.com/maps?q=5+Rue+Sauffroy,+75017+Paris&output=embed"
              className="h-[320px] w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#1a1412] py-10 text-[#c7b9ac]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs sm:flex-row sm:px-6">
          <div>
            <span className="font-editorial text-xl font-semibold text-[#faf6f0]">Molino Pizza</span>
            <span className="ml-2">· 5 Rue Sauffroy, 75017 Paris · 09 53 64 87 54</span>
          </div>
          <div className="flex items-center gap-5">
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-medium text-[#e5d8c8] transition-colors hover:border-[#e5a862] hover:text-white"
            >
              <ChefHat className="h-3.5 w-3.5 text-[#e5a862]" />
              <span>Espace Pizzaiolo</span>
            </Link>
          </div>
        </div>
      </footer>

      {/* Cart & Checkout Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs">
          <div
            className="flex h-full w-full max-w-md flex-col bg-[#faf6f0] shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Panier de commande"
          >
            <div className="flex items-center justify-between border-b border-[#e5d8c8] px-5 py-4">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#1a1412]">
                  Votre commande
                </h2>
                <p className="text-xs text-[#665850]">
                  Préparation estimée : ~{settings.prep_time_minutes} min
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#dfd1c0] text-[#1a1412] hover:bg-white"
                aria-label="Fermer le panier"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              {confirmedOrder ? (
                <div className="rounded-2xl border border-[#35543b]/30 bg-[#ebf3ec] p-6 text-center">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-[#35543b]" />
                  <h3 className="font-editorial mt-3 text-3xl font-semibold text-[#1a1412]">
                    Commande envoyée !
                  </h3>
                  <p className="mt-2 text-sm text-[#3f342e]">
                    Numéro de commande :{' '}
                    <strong className="font-mono text-[#1a1412]">{confirmedOrder.order_code}</strong>
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#b93824]">
                    Total : {formatPrice(confirmedOrder.total)} (règlement sur place ou à la
                    livraison)
                  </p>
                  <p className="mt-3 text-xs text-[#5c4f47]">
                    Votre commande a été transmise en cuisine chez Molino Pizza.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmedOrder(null);
                      setCartOpen(false);
                    }}
                    className="mt-5 cursor-pointer rounded-full bg-[#1a1412] px-5 py-2.5 text-xs font-semibold text-white"
                  >
                    Retour au site
                  </button>
                </div>
              ) : cartEntries.length === 0 ? (
                <div className="py-16 text-center">
                  <ShoppingBag className="mx-auto h-10 w-10 text-[#c5b5a5]" />
                  <p className="mt-3 text-sm font-medium text-[#5c4f47]">
                    Votre panier est encore vide.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCartOpen(false)}
                    className="mt-4 cursor-pointer rounded-full bg-[#1a1412] px-5 py-2.5 text-xs font-semibold text-white"
                  >
                    Découvrir la carte
                  </button>
                </div>
              ) : (
                <form id="checkout-form" onSubmit={submitOrder} className="space-y-5">
                  {/* Items */}
                  <ul className="divide-y divide-[#e5d8c8] rounded-2xl border border-[#e5d8c8] bg-white px-4">
                    {cartEntries.map(({ item, quantity }) => (
                      <li key={item.id} className="flex items-center justify-between gap-3 py-3.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#1a1412]">
                            {item.name}
                          </p>
                          <p className="text-xs tabular-nums text-[#665850]">
                            {formatPrice(item.price)} × {quantity}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => decrementCart(item.id)}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#dfd1c0] hover:bg-[#f4ece1]"
                            aria-label="Moins"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-bold tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => addToCart(item.id)}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#1a1412] text-white hover:bg-[#b93824]"
                            aria-label="Plus"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Pickup vs Delivery */}
                  <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[#e5d8c8] bg-white p-1.5">
                    <button
                      type="button"
                      onClick={() => setOrderType('pickup')}
                      className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl text-xs font-semibold transition-colors ${
                        orderType === 'pickup'
                          ? 'bg-[#1a1412] text-white'
                          : 'text-[#5c4f47] hover:bg-[#faf6f0]'
                      }`}
                    >
                      <Store className="h-4 w-4" /> À emporter
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrderType('delivery')}
                      className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl text-xs font-semibold transition-colors ${
                        orderType === 'delivery'
                          ? 'bg-[#1a1412] text-white'
                          : 'text-[#5c4f47] hover:bg-[#faf6f0]'
                      }`}
                    >
                      <Truck className="h-4 w-4" /> Livraison Paris 17
                    </button>
                  </div>

                  {/* Customer Info */}
                  <div className="space-y-3">
                    <div>
                      <label htmlFor="ord-name" className="mb-1 block text-xs font-semibold text-[#5c4f47]">
                        Nom complet *
                      </label>
                      <input
                        id="ord-name"
                        type="text"
                        required
                        placeholder="Votre nom"
                        value={orderForm.customer_name}
                        onChange={(e) =>
                          setOrderForm({ ...orderForm, customer_name: e.target.value })
                        }
                        className="min-h-[44px] w-full rounded-xl border border-[#dfd1c0] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#b93824]"
                      />
                    </div>

                    <div>
                      <label htmlFor="ord-phone" className="mb-1 block text-xs font-semibold text-[#5c4f47]">
                        Téléphone *
                      </label>
                      <input
                        id="ord-phone"
                        type="tel"
                        required
                        placeholder="06 12 34 56 78"
                        value={orderForm.customer_phone}
                        onChange={(e) =>
                          setOrderForm({ ...orderForm, customer_phone: e.target.value })
                        }
                        className="min-h-[44px] w-full rounded-xl border border-[#dfd1c0] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#b93824]"
                      />
                    </div>

                    {orderType === 'delivery' && (
                      <div>
                        <label htmlFor="ord-addr" className="mb-1 block text-xs font-semibold text-[#5c4f47]">
                          Adresse de livraison (Paris 17e) *
                        </label>
                        <input
                          id="ord-addr"
                          type="text"
                          required
                          placeholder="Numéro, rue, étage / digicode"
                          value={orderForm.delivery_address}
                          onChange={(e) =>
                            setOrderForm({ ...orderForm, delivery_address: e.target.value })
                          }
                          className="min-h-[44px] w-full rounded-xl border border-[#dfd1c0] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#b93824]"
                        />
                      </div>
                    )}

                    <div>
                      <label htmlFor="ord-time" className="mb-1 block text-xs font-semibold text-[#5c4f47]">
                        Créneau souhaité
                      </label>
                      <select
                        id="ord-time"
                        value={orderForm.requested_time}
                        onChange={(e) =>
                          setOrderForm({ ...orderForm, requested_time: e.target.value })
                        }
                        className="min-h-[44px] w-full rounded-xl border border-[#dfd1c0] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#b93824]"
                      >
                        {TIME_SLOTS_ORDER.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="ord-notes" className="mb-1 block text-xs font-semibold text-[#5c4f47]">
                        Instructions cuisine (optionnel)
                      </label>
                      <input
                        id="ord-notes"
                        type="text"
                        placeholder="Ex. Bien cuite, sans olives, couverts…"
                        value={orderForm.notes}
                        onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })}
                        className="min-h-[44px] w-full rounded-xl border border-[#dfd1c0] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#b93824]"
                      />
                    </div>
                  </div>

                  {orderError && (
                    <p className="text-sm font-medium text-[#b93824]" role="alert">
                      {orderError}
                    </p>
                  )}
                </form>
              )}
            </div>

            {cartEntries.length > 0 && !confirmedOrder && (
              <div className="border-t border-[#e5d8c8] bg-white px-5 py-4">
                <div className="mb-3 flex items-center justify-between text-base font-bold text-[#1a1412]">
                  <span>Total à régler</span>
                  <span className="tabular-nums text-[#b93824]">{formatPrice(cartTotal)}</span>
                </div>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={orderLoading}
                  className="min-h-[48px] w-full cursor-pointer rounded-full bg-[#b93824] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#942919] disabled:opacity-50"
                >
                  {orderLoading ? 'Envoi en cuisine…' : 'Valider la commande'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
