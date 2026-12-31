'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  SlidersHorizontal,
  Mail,
  Receipt,
  Tag,
  Award,
  CreditCard,
  Send,
  Quote,
  User,
  PartyPopper,
  UtensilsCrossed,
  Info,
} from 'lucide-react';
import type {
  CustomerAccount,
  LoyaltyAccount,
  MenuCategory,
  MenuItem,
  Order,
  Reservation,
  StoreSettings,
  Topping,
} from '@/lib/types';
import { MolinoLogo } from './MolinoLogo';

interface StorefrontClientProps {
  initialMenu: MenuItem[];
  toppings: Topping[];
  settings: StoreSettings;
  stripeEnabled?: boolean;
  telegramBotUsername?: string;
  initialCustomer?: CustomerAccount | null;
}

interface CartLine {
  key: string;
  item: MenuItem;
  quantity: number;
  extras: Topping[];
  removed: string[];
  cooking: string;
}

type ClientTab = 'carte' | 'reserver' | 'evenements' | 'maison';

const CLIENT_TABS: Array<{ key: ClientTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'carte', label: 'La Carte', icon: UtensilsCrossed },
  { key: 'reserver', label: 'Réserver', icon: Calendar },
  { key: 'evenements', label: 'Événements', icon: PartyPopper },
  { key: 'maison', label: 'La Maison & Infos', icon: Info },
];

const CATEGORY_LABELS: Record<'all' | MenuCategory, string> = {
  all: 'Tout',
  formules: 'Formules',
  signatures: 'Signatures',
  classiques: 'Classiques',
  desserts: 'Desserts',
  boissons: 'Boissons',
};

const GOOGLE_REVIEWS = [
  {
    author: 'Camille D.',
    rating: 5,
    text: 'Meilleure pizzeria du quartier La Fourche ! La Bresaola Burrata est incroyable, pâte légère et généreuse, et le tiramisu maison vaut le détour.',
  },
  {
    author: 'Thomas M.',
    rating: 5,
    text: 'Accueil super chaleureux, pizzas prêtes rapidement et ingrédients vraiment frais. La Honey Pepperoni et les cannoli pistache sont devenus notre rituel.',
  },
  {
    author: 'Sofia B.',
    rating: 5,
    text: 'Un vrai goût d’Italie Rue Sauffroy ! Mention spéciale pour la Quatre Fromages DOP et la burrata ultra crémeuse.',
  },
];

const COOKING_OPTIONS = ['Normale', 'Bien cuite', 'Coupée en 8 parts'];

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

const TIME_SLOTS_RES = ['18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00', '22:30'];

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

export function StorefrontClient({
  initialMenu,
  toppings,
  settings,
  stripeEnabled = false,
  telegramBotUsername = '',
  initialCustomer = null,
}: StorefrontClientProps) {
  const [activeTab, setActiveTab] = useState<ClientTab>('carte');
  const [selectedCategory, setSelectedCategory] = useState<'all' | MenuCategory>('all');
  const [vegOnly, setVegOnly] = useState(false);
  const contentRef = useRef<HTMLDivElement | null>(null);

  // Customization modal state
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [selectedExtraIds, setSelectedExtraIds] = useState<number[]>([]);
  const [removedIngredients, setRemovedIngredients] = useState<string[]>([]);
  const [cookingPref, setCookingPref] = useState<string>('Normale');

  // Formula configurator modal state
  const [formulaItem, setFormulaItem] = useState<MenuItem | null>(null);
  const [formulaPizzas, setFormulaPizzas] = useState<string[]>([]);
  const [formulaDrinks, setFormulaDrinks] = useState<string[]>([]);
  const [formulaDessert, setFormulaDessert] = useState<string>('Tiramisu Cacao Maison');

  // Cart state
  const [cartLines, setCartLines] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [orderType, setOrderType] = useState<'pickup' | 'delivery'>('pickup');
  const [orderForm, setOrderForm] = useState({
    customer_name: initialCustomer?.name || '',
    customer_phone: initialCustomer?.phone || '',
    customer_email: initialCustomer?.email || '',
    delivery_address: initialCustomer?.default_address || '',
    requested_time: 'Dès que possible',
    notes: '',
  });
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [confirmedLoyalty, setConfirmedLoyalty] = useState<LoyaltyAccount | null>(null);

  // Promo & Payment state
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discount: number; percent: number } | null>(null);
  const [promoMsg, setPromoMsg] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'onsite' | 'stripe'>('onsite');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search).get('promo');
      if (p) setPromoInput(p.toUpperCase());
    }
  }, []);

  // Reservation state
  const [resForm, setResForm] = useState({
    customer_name: initialCustomer?.name || '',
    customer_phone: initialCustomer?.phone || '',
    customer_email: initialCustomer?.email || '',
    date: getTodayIso(),
    time: '20:00',
    guests: 2,
    notes: '',
  });
  const [resLoading, setResLoading] = useState(false);
  const [resError, setResError] = useState('');
  const [confirmedRes, setConfirmedRes] = useState<Reservation | null>(null);

  // Events form state
  const [eventForm, setEventForm] = useState({
    name: initialCustomer?.name || '',
    phone: initialCustomer?.phone || '',
    email: initialCustomer?.email || '',
    date: getTodayIso(),
    pizzas: 20,
    details: '',
  });
  const [eventSent, setEventSent] = useState(false);
  const [eventLoading, setEventLoading] = useState(false);

  function goToTab(tab: ClientTab) {
    setActiveTab(tab);
    contentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const filteredMenu = useMemo(() => {
    return initialMenu.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (vegOnly && !item.vegetarian) return false;
      return true;
    });
  }, [initialMenu, selectedCategory, vegOnly]);

  const cartCount = useMemo(() => cartLines.reduce((sum, l) => sum + l.quantity, 0), [cartLines]);

  const cartTotal = useMemo(
    () =>
      cartLines.reduce((sum, l) => {
        const extrasPrice = l.extras.reduce((s, e) => s + e.price, 0);
        return sum + (l.item.price + extrasPrice) * l.quantity;
      }, 0),
    [cartLines]
  );

  const finalTotal = Math.max(
    0,
    Number((cartTotal - (appliedPromo ? (cartTotal * appliedPromo.percent) / 100 : 0)).toFixed(2))
  );

  const upsellItems = useMemo(() => {
    const hasDessert = cartLines.some((l) => l.item.category === 'desserts');
    const hasDrink = cartLines.some((l) => l.item.category === 'boissons');
    if (hasDessert && hasDrink) return [];
    const list: MenuItem[] = [];
    if (!hasDessert) {
      const tira = initialMenu.find((m) => m.name.toLowerCase().includes('tiramisu'));
      const can = initialMenu.find((m) => m.name.toLowerCase().includes('cannoli'));
      if (tira) list.push(tira);
      if (can) list.push(can);
    }
    if (!hasDrink) {
      const sp = initialMenu.find((m) => m.name.toLowerCase().includes('san pellegrino'));
      if (sp) list.push(sp);
    }
    return list.slice(0, 3);
  }, [cartLines, initialMenu]);

  function addLineToCart(
    item: MenuItem,
    extras: Topping[] = [],
    removed: string[] = [],
    cooking = 'Normale'
  ) {
    const extraKey = extras
      .map((e) => e.id)
      .sort((a, b) => a - b)
      .join(',');
    const remKey = [...removed].sort().join(',');
    const key = `${item.id}|${extraKey}|${remKey}|${cooking}`;

    setCartLines((prev) => {
      const idx = prev.findIndex((l) => l.key === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, { key, item, quantity: 1, extras, removed, cooking }];
    });
    setConfirmedOrder(null);
  }

  function updateLineQty(key: string, delta: number) {
    setCartLines((prev) =>
      prev
        .map((l) => (l.key === key ? { ...l, quantity: l.quantity + delta } : l))
        .filter((l) => l.quantity > 0)
    );
  }

  function openCustomizeModal(item: MenuItem) {
    setCustomizingItem(item);
    setSelectedExtraIds([]);
    setRemovedIngredients([]);
    setCookingPref('Normale');
  }

  function confirmCustomize() {
    if (!customizingItem) return;
    const chosenExtras = toppings.filter((t) => selectedExtraIds.includes(t.id));
    addLineToCart(customizingItem, chosenExtras, removedIngredients, cookingPref);
    setCustomizingItem(null);
  }

  const availablePizzas = useMemo(
    () => initialMenu.filter((m) => m.category === 'signatures' || m.category === 'classiques'),
    [initialMenu]
  );
  const availableDrinks = useMemo(
    () => initialMenu.filter((m) => m.category === 'boissons'),
    [initialMenu]
  );

  function getFormulaSpec(item: MenuItem) {
    const lower = item.name.toLowerCase();
    if (lower.includes('famille')) {
      return { pizzaCount: 3, drinkCount: 3, hasDessertChoice: false, fixedDessert: 'Pizza au Nutella (26 cm)' };
    }
    if (lower.includes('duo')) {
      return { pizzaCount: 2, drinkCount: 2, hasDessertChoice: true, fixedDessert: '' };
    }
    return { pizzaCount: 1, drinkCount: 1, hasDessertChoice: true, fixedDessert: '' };
  }

  function openFormulaModal(item: MenuItem) {
    const spec = getFormulaSpec(item);
    const defaultPizza = availablePizzas[0]?.name || 'Margherita';
    const defaultDrink = availableDrinks[0]?.name || 'San Pellegrino (50 cl)';
    setFormulaItem(item);
    setFormulaPizzas(Array.from({ length: spec.pizzaCount }, () => defaultPizza));
    setFormulaDrinks(Array.from({ length: spec.drinkCount }, () => defaultDrink));
    setFormulaDessert('Tiramisu Cacao Maison');
  }

  function confirmFormula() {
    if (!formulaItem) return;
    const spec = getFormulaSpec(formulaItem);
    const summaryParts = [
      `Pizzas : ${formulaPizzas.join(', ')}`,
      `Boissons : ${formulaDrinks.join(', ')}`,
      `Dessert : ${spec.hasDessertChoice ? formulaDessert : spec.fixedDessert}`,
    ];
    addLineToCart(formulaItem, [], [], summaryParts.join(' · '));
    setFormulaItem(null);
  }

  const customizingTotal = useMemo(() => {
    if (!customizingItem) return 0;
    const extrasSum = toppings
      .filter((t) => selectedExtraIds.includes(t.id))
      .reduce((s, t) => s + t.price, 0);
    return customizingItem.price + extrasSum;
  }, [customizingItem, toppings, selectedExtraIds]);

  const itemQuantitiesById = useMemo(() => {
    const map = new Map<number, number>();
    for (const line of cartLines) {
      map.set(line.item.id, (map.get(line.item.id) || 0) + line.quantity);
    }
    return map;
  }, [cartLines]);

  async function applyPromoCode() {
    setPromoMsg('');
    if (!promoInput.trim()) return;
    try {
      const res = await fetch(
        `/api/promos?code=${encodeURIComponent(promoInput.trim())}&subtotal=${cartTotal}`
      );
      const data = await res.json();
      if (data.valid && data.promo) {
        setAppliedPromo({
          code: data.promo.code,
          discount: data.discount,
          percent: data.promo.discount_percent,
        });
        setPromoMsg(`Code ${data.promo.code} appliqué (-${data.promo.discount_percent} %)`);
      } else {
        setAppliedPromo(null);
        setPromoMsg(data.error || 'Code promo invalide.');
      }
    } catch {
      setPromoMsg('Erreur vérification code promo.');
    }
  }

  async function submitOrder(e: React.FormEvent) {
    e.preventDefault();
    setOrderError('');
    if (cartLines.length === 0) return;
    setOrderLoading(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...orderForm,
          order_type: orderType,
          promo_code: appliedPromo?.code || '',
          payment_method: paymentMethod,
          items: cartLines.map((line) => ({
            id: line.item.id,
            quantity: line.quantity,
            extraIds: line.extras.map((e) => e.id),
            removed: line.removed,
            cooking: line.cooking,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOrderError(data.error || 'Une erreur est survenue.');
      } else {
        if (paymentMethod === 'stripe' && stripeEnabled && data.order?.order_code) {
          const stRes = await fetch('/api/stripe/checkout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ order_code: data.order.order_code }),
          });
          const stData = await stRes.json();
          if (stRes.ok && stData.url) {
            window.location.href = stData.url;
            return;
          }
        }
        setConfirmedOrder(data.order);
        setConfirmedLoyalty(data.loyalty || null);
        setCartLines([]);
        setAppliedPromo(null);
        setPromoMsg('');
      }
    } catch {
      setOrderError('Impossible de joindre le serveur.');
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
      }
    } catch {
      setResError('Erreur réseau. Appelez le 09 53 64 87 54.');
    } finally {
      setResLoading(false);
    }
  }

  async function submitEventRequest(e: React.FormEvent) {
    e.preventDefault();
    setEventLoading(true);
    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eventForm),
      });
      if (res.ok) setEventSent(true);
    } finally {
      setEventLoading(false);
    }
  }

  return (
    <div className="min-h-dvh bg-[#faf8f5] text-[#1d1714]">
      {/* Subtle announcement strip */}
      {settings.banner_message && (
        <div className="bg-[#1a1412] px-4 py-2 text-center text-xs font-medium tracking-wide text-[#e9d8c0]">
          {settings.banner_message}
        </div>
      )}

      {/* Minimal Sober Header */}
      <header className="sticky top-0 z-40 border-b border-[#e8dfd3] bg-[#faf8f5]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <a href="#" className="flex items-center gap-3">
            <MolinoLogo size={40} />
            <div>
              <span className="font-editorial block text-2xl font-bold leading-none tracking-tight text-[#1a1412]">
                Molino Pizza
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#75675d]">
                Paris 17e · Rue Sauffroy
              </span>
            </div>
          </a>

          <div className="flex items-center gap-2">
            <a
              href="tel:0953648754"
              className="hidden items-center gap-1.5 rounded-full border border-[#e3d9cc] px-3.5 py-2 text-xs font-medium text-[#3b302a] transition-colors hover:border-[#1a1412] md:inline-flex"
            >
              <Phone className="h-3.5 w-3.5" />
              <span className="tabular-nums">09 53 64 87 54</span>
            </a>

            <Link
              href="/compte"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#e3d9cc] bg-white px-3.5 py-2 text-xs font-semibold text-[#1d1714] transition-colors hover:border-[#1a1412]"
            >
              <User className="h-3.5 w-3.5 text-[#b93824]" />
              <span>{initialCustomer ? initialCustomer.name.split(' ')[0] : 'Fidélité'}</span>
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full bg-[#1a1412] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#b93824]"
              aria-label="Ouvrir le panier"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Panier</span>
              {cartCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#b93824] px-1.5 text-[11px] font-bold tabular-nums text-white">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Clean, Sober Editorial Hero */}
      <section className="border-b border-[#e8dfd3] bg-[#161210] text-[#faf8f5]">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 sm:px-6 md:grid-cols-12 md:py-16">
          <div className="md:col-span-6">
            <div className="mb-4 inline-flex items-center gap-2 text-xs font-medium text-[#d8c4a6]">
              <Star className="h-3.5 w-3.5 fill-[#d8a258] text-[#d8a258]" />
              <span>4,8 / 5 Google · 5 Rue Sauffroy, Paris 17e</span>
            </div>

            <h1 className="font-editorial text-4xl font-semibold leading-[1.06] tracking-tight sm:text-5xl lg:text-6xl">
              Pizzeria artisanale,{' '}
              <span className="italic text-[#dfad6d]">simple & authentique.</span>
            </h1>

            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#c9beb4] sm:text-base">
              Pâte maturée 48h, mozzarella fior di latte, burrata des Pouilles et desserts maison.
              Commandez en direct sans frais de plateforme ou réservez votre table.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => goToTab('carte')}
                className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-full bg-[#b93824] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#cf422c]"
              >
                <span>Voir la carte</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => goToTab('reserver')}
                className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-full border border-white/20 px-6 text-sm font-semibold text-[#faf8f5] transition-colors hover:border-white/50 hover:bg-white/5"
              >
                <span>Réserver une table</span>
              </button>
            </div>

            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#aba096]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#dfad6d]" /> ~{settings.prep_time_minutes} min
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#dfad6d]" /> Métro La Fourche / Guy Môquet
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5 text-[#dfad6d]" /> 10ᵉ pizza offerte
              </span>
            </div>
          </div>

          <div className="md:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#211a17]">
              <div className="aspect-[16/10] w-full overflow-hidden">
                <img
                  src="/images/hero-pizza.jpg"
                  alt="Pizza artisanale Molino Pizza, mozzarella fior di latte et basilic frais"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Primary Client Tabs Navigation */}
      <div
        ref={contentRef}
        className="sticky top-[65px] z-30 border-b border-[#e8dfd3] bg-[#faf8f5]/95 backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-6xl items-center gap-1.5 overflow-x-auto px-4 py-2.5 sm:px-6">
          {CLIENT_TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className={`inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all ${
                  active
                    ? 'bg-[#1a1412] text-white'
                    : 'text-[#5b4f47] hover:bg-[#efe8de] hover:text-[#1a1412]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Tabbed Content */}
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-14">
        {/* TAB 1: LA CARTE */}
        {activeTab === 'carte' && (
          <section id="carte">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="font-editorial text-3xl font-semibold text-[#1a1412] sm:text-4xl">
                  La Carte
                </h2>
                <p className="mt-1 text-sm text-[#6b5e55]">
                  Composez vos formules ou personnalisez chaque pizza selon vos envies.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVegOnly((v) => !v)}
                className={`inline-flex min-h-[40px] w-fit cursor-pointer items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition-colors ${
                  vegOnly
                    ? 'border-[#35543b] bg-[#35543b] text-white'
                    : 'border-[#e0d6c8] bg-white text-[#3f352f] hover:border-[#35543b]'
                }`}
              >
                <Leaf className="h-3.5 w-3.5" /> Végétarien
              </button>
            </div>

            {/* Category Sub-pills */}
            <div className="mt-6 flex flex-wrap gap-2">
              {(Object.keys(CATEGORY_LABELS) as Array<'all' | MenuCategory>).map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`min-h-[38px] cursor-pointer rounded-full px-4 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#b93824] text-white'
                        : 'border border-[#e3d9cc] bg-white text-[#4f433b] hover:border-[#1a1412]'
                    }`}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                );
              })}
            </div>

            {!settings.orders_enabled && (
              <div className="mt-6 rounded-xl border border-[#b93824]/30 bg-[#b93824]/5 px-4 py-3 text-sm text-[#8a2617]">
                Les commandes en ligne sont momentanément fermées. Appelez le{' '}
                <strong>09 53 64 87 54</strong>.
              </div>
            )}

            <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredMenu.map((item) => {
                const qtyInCart = itemQuantitiesById.get(item.id) || 0;
                const isPizza = item.category === 'signatures' || item.category === 'classiques';
                return (
                  <article
                    key={item.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-[#e8dfd3] bg-white transition-all duration-200 hover:border-[#cbbba8] hover:shadow-sm"
                  >
                    {item.image_url && (
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#211a17]">
                        <img
                          src={item.image_url}
                          alt={item.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                        {qtyInCart > 0 && (
                          <span className="absolute top-3 right-3 rounded-full bg-[#1a1412]/90 px-2.5 py-1 text-[11px] font-bold tabular-nums text-white">
                            {qtyInCart} au panier
                          </span>
                        )}
                      </div>
                    )}

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="font-editorial text-2xl font-semibold leading-snug text-[#1a1412]">
                            {item.name}
                          </h3>
                          <span className="shrink-0 text-sm font-bold tabular-nums text-[#b93824]">
                            {formatPrice(item.price)}
                          </span>
                        </div>

                        {(item.badge || item.vegetarian === 1) && (
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {item.badge && (
                              <span className="rounded-full bg-[#f5efe6] px-2.5 py-0.5 text-[11px] font-medium text-[#7c5529]">
                                {item.badge}
                              </span>
                            )}
                            {item.vegetarian === 1 && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#edf4ee] px-2.5 py-0.5 text-[11px] font-medium text-[#35543b]">
                                <Leaf className="h-3 w-3" /> Végé
                              </span>
                            )}
                          </div>
                        )}

                        <p className="mt-2.5 text-xs leading-relaxed text-[#6b5e55]">
                          {item.description}
                        </p>
                      </div>

                      {settings.orders_enabled && (
                        <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#f2ebe2] pt-3.5">
                          {item.category === 'formules' ? (
                            <button
                              type="button"
                              onClick={() => openFormulaModal(item)}
                              className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#b93824] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#942919]"
                            >
                              <SlidersHorizontal className="h-3.5 w-3.5" />
                              <span>Composer ma formule</span>
                            </button>
                          ) : (
                            <>
                              {isPizza && (
                                <button
                                  type="button"
                                  onClick={() => openCustomizeModal(item)}
                                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-[#e3d9cc] px-3.5 text-xs font-medium text-[#3f352f] transition-colors hover:border-[#1a1412]"
                                >
                                  <SlidersHorizontal className="h-3.5 w-3.5" />
                                  <span>Personnaliser</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => addLineToCart(item)}
                                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-full bg-[#1a1412] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#b93824]"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                <span>Ajouter</span>
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {cartCount > 0 && (
              <div className="mt-10 flex justify-center">
                <button
                  type="button"
                  onClick={() => setCartOpen(true)}
                  className="inline-flex min-h-[48px] cursor-pointer items-center gap-3 rounded-full bg-[#b93824] px-7 text-sm font-semibold text-white shadow-md transition-colors hover:bg-[#942919]"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>
                    Finaliser ma commande ({cartCount} · {formatPrice(cartTotal)})
                  </span>
                </button>
              </div>
            )}
          </section>
        )}

        {/* TAB 2: RÉSERVER UNE TABLE */}
        {activeTab === 'reserver' && (
          <section className="mx-auto max-w-4xl">
            <div className="grid gap-8 rounded-2xl border border-[#e8dfd3] bg-white p-6 sm:p-10 lg:grid-cols-12">
              <div className="flex flex-col justify-between lg:col-span-5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#b93824]">
                    Réservation
                  </p>
                  <h2 className="font-editorial mt-1.5 text-4xl font-semibold text-[#1a1412]">
                    Votre table chez Molino.
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#6b5e55]">
                    Confirmation rapide par email dès validation par notre équipe.
                  </p>
                </div>

                <div className="mt-8 space-y-2.5 rounded-xl bg-[#faf8f5] p-4 text-xs text-[#4f433b]">
                  <p className="flex items-start gap-2">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#b93824]" />
                    <span>{settings.hours_summary}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 shrink-0 text-[#b93824]" />
                    <a href="tel:0953648754" className="font-semibold text-[#1a1412]">
                      09 53 64 87 54 (groupes &gt; 8 pers.)
                    </a>
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7">
                {confirmedRes ? (
                  <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-[#35543b]/25 bg-[#edf4ee]/60 p-8 text-center">
                    <CheckCircle2 className="h-11 w-11 text-[#35543b]" />
                    <h3 className="font-editorial mt-3 text-3xl font-semibold text-[#1a1412]">
                      Demande enregistrée
                    </h3>
                    <p className="mt-2 text-sm text-[#4a3e37]">
                      Réf. <strong className="font-mono">{confirmedRes.reservation_code}</strong> ·{' '}
                      <strong>{confirmedRes.guests} pers.</strong> le{' '}
                      <strong>{confirmedRes.date}</strong> à <strong>{confirmedRes.time}</strong>.
                    </p>
                    {confirmedRes.customer_email && (
                      <p className="mt-2 text-xs text-[#35543b]">
                        Un email a été envoyé à {confirmedRes.customer_email}.
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => setConfirmedRes(null)}
                      className="mt-6 cursor-pointer rounded-full border border-[#1a1412] px-5 py-2 text-xs font-semibold hover:bg-[#1a1412] hover:text-white"
                    >
                      Nouvelle réservation
                    </button>
                  </div>
                ) : !settings.reservations_enabled ? (
                  <div className="flex h-full items-center justify-center rounded-2xl bg-[#faf8f5] p-8 text-center text-sm text-[#6b5e55]">
                    Réservations en ligne temporairement fermées. Appelez le{' '}
                    <strong className="ml-1 text-[#1a1412]">09 53 64 87 54</strong>.
                  </div>
                ) : (
                  <form onSubmit={submitReservation} className="grid gap-3.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#5c4f47]">Date *</label>
                      <input
                        type="date"
                        required
                        min={getTodayIso()}
                        value={resForm.date}
                        onChange={(e) => setResForm({ ...resForm, date: e.target.value })}
                        className="min-h-[44px] w-full rounded-xl border border-[#e3d9cc] bg-[#faf8f5]/70 px-3.5 text-sm outline-none focus:border-[#1a1412] focus:bg-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#5c4f47]">Heure *</label>
                        <select
                          value={resForm.time}
                          onChange={(e) => setResForm({ ...resForm, time: e.target.value })}
                          className="min-h-[44px] w-full rounded-xl border border-[#e3d9cc] bg-[#faf8f5]/70 px-3 text-sm outline-none focus:border-[#1a1412] focus:bg-white"
                        >
                          {TIME_SLOTS_RES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#5c4f47]">Couverts *</label>
                        <select
                          value={resForm.guests}
                          onChange={(e) => setResForm({ ...resForm, guests: Number(e.target.value) })}
                          className="min-h-[44px] w-full rounded-xl border border-[#e3d9cc] bg-[#faf8f5]/70 px-3 text-sm outline-none focus:border-[#1a1412] focus:bg-white"
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12].map((n) => (
                            <option key={n} value={n}>
                              {n} pers.
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#5c4f47]">Nom complet *</label>
                      <input
                        type="text"
                        required
                        placeholder="Votre nom"
                        value={resForm.customer_name}
                        onChange={(e) => setResForm({ ...resForm, customer_name: e.target.value })}
                        className="min-h-[44px] w-full rounded-xl border border-[#e3d9cc] bg-[#faf8f5]/70 px-3.5 text-sm outline-none focus:border-[#1a1412] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#5c4f47]">Téléphone *</label>
                      <input
                        type="tel"
                        required
                        placeholder="06 12 34 56 78"
                        value={resForm.customer_phone}
                        onChange={(e) => setResForm({ ...resForm, customer_phone: e.target.value })}
                        className="min-h-[44px] w-full rounded-xl border border-[#e3d9cc] bg-[#faf8f5]/70 px-3.5 text-sm outline-none focus:border-[#1a1412] focus:bg-white"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-[#5c4f47]">
                        Email (confirmation automatique)
                      </label>
                      <input
                        type="email"
                        placeholder="vous@exemple.fr"
                        value={resForm.customer_email}
                        onChange={(e) => setResForm({ ...resForm, customer_email: e.target.value })}
                        className="min-h-[44px] w-full rounded-xl border border-[#e3d9cc] bg-[#faf8f5]/70 px-3.5 text-sm outline-none focus:border-[#1a1412] focus:bg-white"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-[#5c4f47]">
                        Remarque (allergie, anniversaire…)
                      </label>
                      <input
                        type="text"
                        placeholder="Optionnel"
                        value={resForm.notes}
                        onChange={(e) => setResForm({ ...resForm, notes: e.target.value })}
                        className="min-h-[44px] w-full rounded-xl border border-[#e3d9cc] bg-[#faf8f5]/70 px-3.5 text-sm outline-none focus:border-[#1a1412] focus:bg-white"
                      />
                    </div>

                    {resError && (
                      <p className="text-xs font-semibold text-[#b93824] sm:col-span-2">{resError}</p>
                    )}

                    <div className="sm:col-span-2">
                      <button
                        type="submit"
                        disabled={resLoading}
                        className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1a1412] px-6 text-sm font-semibold text-white hover:bg-[#b93824] disabled:opacity-50"
                      >
                        <Users className="h-4 w-4" />
                        <span>{resLoading ? 'Envoi…' : 'Confirmer ma demande de table'}</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: ÉVÉNEMENTS & GRANDES COMMANDES */}
        {activeTab === 'evenements' && (
          <section className="mx-auto max-w-4xl">
            <div className="grid items-center gap-8 rounded-2xl border border-[#e8dfd3] bg-white p-6 sm:p-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#b93824]">
                  Événements & Bureaux
                </p>
                <h2 className="font-editorial mt-1.5 text-4xl font-semibold text-[#1a1412]">
                  De 10 à 50 pizzas, sur-mesure.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#6b5e55]">
                  Soirée d’entreprise, anniversaire ou événement dans le 17e : demandez un devis
                  rapide avec tarif dégressif. Le pizzaiolo reçoit votre demande instantanément.
                </p>
              </div>
              <div className="lg:col-span-7">
                {eventSent ? (
                  <div className="rounded-2xl border border-[#35543b]/25 bg-[#edf4ee]/60 p-8 text-center">
                    <CheckCircle2 className="mx-auto h-11 w-11 text-[#35543b]" />
                    <p className="font-editorial mt-3 text-3xl font-semibold text-[#1a1412]">
                      Demande envoyée !
                    </p>
                    <p className="mt-1.5 text-sm text-[#4a3e37]">
                      Nous vous rappelons rapidement pour finaliser le menu et le tarif.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={submitEventRequest} className="grid gap-3.5 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      placeholder="Nom / Entreprise *"
                      value={eventForm.name}
                      onChange={(e) => setEventForm({ ...eventForm, name: e.target.value })}
                      className="min-h-[44px] rounded-xl border border-[#e3d9cc] bg-[#faf8f5]/70 px-3.5 text-sm outline-none focus:border-[#1a1412] focus:bg-white"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="Téléphone *"
                      value={eventForm.phone}
                      onChange={(e) => setEventForm({ ...eventForm, phone: e.target.value })}
                      className="min-h-[44px] rounded-xl border border-[#e3d9cc] bg-[#faf8f5]/70 px-3.5 text-sm outline-none focus:border-[#1a1412] focus:bg-white"
                    />
                    <input
                      type="date"
                      required
                      min={getTodayIso()}
                      value={eventForm.date}
                      onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
                      className="min-h-[44px] rounded-xl border border-[#e3d9cc] bg-[#faf8f5]/70 px-3.5 text-sm outline-none focus:border-[#1a1412] focus:bg-white"
                    />
                    <input
                      type="number"
                      min={10}
                      max={100}
                      required
                      placeholder="Nombre de pizzas (ex. 20)"
                      value={eventForm.pizzas}
                      onChange={(e) => setEventForm({ ...eventForm, pizzas: Number(e.target.value) })}
                      className="min-h-[44px] rounded-xl border border-[#e3d9cc] bg-[#faf8f5]/70 px-3.5 text-sm outline-none focus:border-[#1a1412] focus:bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Précisions (horaire, préférences végétariennes, livraison…)"
                      value={eventForm.details}
                      onChange={(e) => setEventForm({ ...eventForm, details: e.target.value })}
                      className="min-h-[44px] rounded-xl border border-[#e3d9cc] bg-[#faf8f5]/70 px-3.5 text-sm outline-none focus:border-[#1a1412] focus:bg-white sm:col-span-2"
                    />
                    <button
                      type="submit"
                      disabled={eventLoading}
                      className="min-h-[46px] cursor-pointer rounded-full bg-[#b93824] px-6 text-sm font-semibold text-white hover:bg-[#942919] sm:col-span-2"
                    >
                      {eventLoading ? 'Envoi…' : 'Envoyer ma demande de devis'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </section>
        )}

        {/* TAB 4: LA MAISON, AVIS & INFOS PRATIQUES */}
        {activeTab === 'maison' && (
          <section className="space-y-12">
            {/* Craft & Photos */}
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#b93824]">
                  La Maison Molino
                </p>
                <h2 className="font-editorial mt-1.5 text-4xl font-semibold text-[#1a1412]">
                  Produits d’Italie & savoir-faire de quartier.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#6b5e55]">
                  Rue Sauffroy, à deux pas de La Fourche, Molino Pizza célèbre la cuisine italienne
                  généreuse : pâte maturée 48h, mozzarella fior di latte, gorgonzola DOP, burrata
                  fraîche des Pouilles et desserts maison.
                </p>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#e8dfd3] bg-white p-4">
                    <Flame className="h-4 w-4 text-[#b93824]" />
                    <p className="mt-2 text-xs font-bold">Pâte maturée 48h</p>
                    <p className="mt-1 text-[11px] text-[#6b5e55]">Légère, digeste et alvéolée.</p>
                  </div>
                  <div className="rounded-xl border border-[#e8dfd3] bg-white p-4">
                    <Sparkles className="h-4 w-4 text-[#35543b]" />
                    <p className="mt-2 text-xs font-bold">Ingrédients DOP</p>
                    <p className="mt-1 text-[11px] text-[#6b5e55]">Burrata, gorgonzola, olives Taggiasca.</p>
                  </div>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
                <div className="overflow-hidden rounded-2xl border border-[#e8dfd3] bg-white">
                  <img
                    src="/images/signature-burrata.jpg"
                    alt="Pizza Bresaola Burrata Molino Pizza"
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <div className="p-4">
                    <p className="font-editorial text-xl font-semibold">Bresaola & Burrata</p>
                    <p className="text-xs text-[#6b5e55]">Notre signature la plus demandée.</p>
                  </div>
                </div>
                <div className="overflow-hidden rounded-2xl border border-[#e8dfd3] bg-white">
                  <img
                    src="/images/desserts-molino.jpg"
                    alt="Tiramisu maison et Cannoli siciliens"
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <div className="p-4">
                    <p className="font-editorial text-xl font-semibold">Tiramisu & Cannoli</p>
                    <p className="text-xs text-[#6b5e55]">Desserts italiens préparés maison.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Google Reviews */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-editorial text-3xl font-semibold text-[#1a1412]">
                  Avis Clients · 4,8 / 5 sur Google
                </h3>
                <a
                  href="https://share.google/yWuRNohwdvT7Nj1nX"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#e3d9cc] bg-white px-4 py-2 text-xs font-semibold hover:border-[#1a1412]"
                >
                  <Star className="h-3.5 w-3.5 fill-[#d8a258] text-[#d8a258]" /> Laisser un avis
                </a>
              </div>
              <div className="mt-5 grid gap-4 md:grid-cols-3">
                {GOOGLE_REVIEWS.map((rev, idx) => (
                  <article
                    key={idx}
                    className="flex flex-col justify-between rounded-2xl border border-[#e8dfd3] bg-white p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex gap-0.5">
                          {Array.from({ length: rev.rating }).map((_, s) => (
                            <Star key={s} className="h-3.5 w-3.5 fill-[#d8a258] text-[#d8a258]" />
                          ))}
                        </div>
                        <Quote className="h-4 w-4 text-[#e3d9cc]" />
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-[#4f433b]">« {rev.text} »</p>
                    </div>
                    <p className="mt-4 border-t border-[#f2ebe2] pt-2.5 text-xs font-bold text-[#1a1412]">
                      {rev.author}
                    </p>
                  </article>
                ))}
              </div>
            </div>

            {/* Map & Hours */}
            <div className="grid gap-6 rounded-2xl border border-[#e8dfd3] bg-white p-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <h3 className="font-editorial text-3xl font-semibold text-[#1a1412]">
                  5 Rue Sauffroy, Paris 17e
                </h3>
                <div className="space-y-2.5 text-sm text-[#4f433b]">
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#b93824]" />
                    <span>Métro La Fourche (3 min) · Guy Môquet (5 min) — Ligne 13</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#b93824]" />
                    <span>{settings.hours_summary}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 shrink-0 text-[#b93824]" />
                    <a href="tel:0953648754" className="font-semibold text-[#1a1412]">
                      09 53 64 87 54
                    </a>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <a
                    href="https://share.google/yWuRNohwdvT7Nj1nX"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-[#e3d9cc] px-3.5 py-1.5 text-xs font-semibold hover:border-[#1a1412]"
                  >
                    Google Maps <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href="https://www.ubereats.com/fr/store/molino-pizza-paris-17/OwSXkcTXVMKSIXm7zh0RdQ"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-[#e3d9cc] px-3.5 py-1.5 text-xs font-semibold hover:border-[#1a1412]"
                  >
                    Uber Eats <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href="https://deliveroo.fr/fr/menu/paris/guy-moquet/pizza-saveur"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-[#e3d9cc] px-3.5 py-1.5 text-xs font-semibold hover:border-[#1a1412]"
                  >
                    Deliveroo <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
              <div className="overflow-hidden rounded-xl border border-[#e8dfd3] lg:col-span-7">
                <iframe
                  title="Carte Molino Pizza — 5 Rue Sauffroy, 75017 Paris"
                  src="https://www.google.com/maps?q=5+Rue+Sauffroy,+75017+Paris&output=embed"
                  className="h-[290px] w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Sober Legal Footer */}
      <footer className="border-t border-[#e8dfd3] bg-[#161210] py-10 text-[#b8aca1]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs sm:flex-row sm:px-6">
          <div className="flex items-center gap-3">
            <MolinoLogo size={32} />
            <span>
              <strong className="text-[#faf8f5]">Molino Pizza</strong> · 5 Rue Sauffroy, 75017 Paris
              · 09 53 64 87 54
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/mentions-legales" className="hover:text-white">
              Mentions légales · CGV · RGPD & Allergènes
            </Link>
            <Link href="/compte" className="hover:text-white">
              Club Fidélité
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1 text-[#e5d8c8] hover:border-white/40 hover:text-white"
            >
              <ChefHat className="h-3.5 w-3.5 text-[#dfad6d]" /> Espace Pizzaiolo
            </Link>
          </div>
        </div>
      </footer>

      {/* Formula Configurator Modal */}
      {formulaItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Composer ${formulaItem.name}`}
            className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-[#faf8f5] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#e8dfd3] px-5 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#b93824]">
                  Composez votre formule
                </p>
                <h2 className="font-editorial text-2xl font-semibold text-[#1a1412]">
                  {formulaItem.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setFormulaItem(null)}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#e3d9cc] hover:bg-white"
                aria-label="Fermer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5c4f47]">
                  Choisissez vos pizzas ({formulaPizzas.length})
                </h3>
                {formulaPizzas.map((selected, idx) => (
                  <div key={idx}>
                    <label className="mb-1 block text-xs font-medium text-[#6b5e55]">
                      Pizza #{idx + 1}
                    </label>
                    <select
                      value={selected}
                      onChange={(e) => {
                        const next = [...formulaPizzas];
                        next[idx] = e.target.value;
                        setFormulaPizzas(next);
                      }}
                      className="min-h-[44px] w-full rounded-xl border border-[#e3d9cc] bg-white px-3.5 text-sm outline-none focus:border-[#1a1412]"
                    >
                      {availablePizzas.map((p) => (
                        <option key={p.id} value={p.name}>
                          {p.name} ({p.category === 'signatures' ? 'Signature' : 'Classique'})
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5c4f47]">
                  Choisissez vos boissons ({formulaDrinks.length})
                </h3>
                {formulaDrinks.map((selected, idx) => (
                  <div key={idx}>
                    <label className="mb-1 block text-xs font-medium text-[#6b5e55]">
                      Boisson #{idx + 1}
                    </label>
                    <select
                      value={selected}
                      onChange={(e) => {
                        const next = [...formulaDrinks];
                        next[idx] = e.target.value;
                        setFormulaDrinks(next);
                      }}
                      className="min-h-[44px] w-full rounded-xl border border-[#e3d9cc] bg-white px-3.5 text-sm outline-none focus:border-[#1a1412]"
                    >
                      {availableDrinks.map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5c4f47]">
                  Dessert inclus
                </h3>
                {getFormulaSpec(formulaItem).hasDessertChoice ? (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {['Tiramisu Cacao Maison', 'Cannoli Siciliens (×3)'].map((des) => (
                      <button
                        key={des}
                        type="button"
                        onClick={() => setFormulaDessert(des)}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-semibold transition-colors ${
                          formulaDessert === des
                            ? 'border-[#35543b] bg-[#35543b] text-white'
                            : 'border-[#e3d9cc] bg-white text-[#3b2f2a]'
                        }`}
                      >
                        {des}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 rounded-xl border border-[#e8dfd3] bg-white px-3.5 py-3 text-sm font-semibold">
                    Pizza au Nutella (26 cm) incluse
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-[#e8dfd3] bg-white px-5 py-4">
              <button
                type="button"
                onClick={confirmFormula}
                className="flex min-h-[46px] w-full cursor-pointer items-center justify-between rounded-full bg-[#b93824] px-6 text-sm font-semibold text-white hover:bg-[#942919]"
              >
                <span>Ajouter la formule au panier</span>
                <span className="tabular-nums">{formatPrice(formulaItem.price)}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pizza Customization Modal */}
      {customizingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Personnaliser ${customizingItem.name}`}
            className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-[#faf8f5] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#e8dfd3] px-5 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#b93824]">
                  Personnalisation
                </p>
                <h2 className="font-editorial text-2xl font-semibold text-[#1a1412]">
                  {customizingItem.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCustomizingItem(null)}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#e3d9cc] hover:bg-white"
                aria-label="Fermer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
              {customizingItem.ingredients && customizingItem.ingredients.trim().length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#5c4f47]">
                    Retirer des ingrédients (gratuit)
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {customizingItem.ingredients
                      .split(',')
                      .map((ing) => ing.trim())
                      .filter(Boolean)
                      .map((ing) => {
                        const checked = removedIngredients.includes(ing);
                        return (
                          <button
                            key={ing}
                            type="button"
                            onClick={() =>
                              setRemovedIngredients((prev) =>
                                checked ? prev.filter((x) => x !== ing) : [...prev, ing]
                              )
                            }
                            className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                              checked
                                ? 'border-[#b93824] bg-[#b93824] text-white line-through'
                                : 'border-[#e3d9cc] bg-white text-[#3b2f2a] hover:border-[#b93824]'
                            }`}
                          >
                            Sans {ing}
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5c4f47]">
                  Ajouter des suppléments
                </h3>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {toppings.map((t) => {
                    const checked = selectedExtraIds.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() =>
                          setSelectedExtraIds((prev) =>
                            checked ? prev.filter((x) => x !== t.id) : [...prev, t.id]
                          )
                        }
                        className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                          checked
                            ? 'border-[#35543b] bg-[#edf4ee] text-[#1a1412]'
                            : 'border-[#e8dfd3] bg-white text-[#3b2f2a] hover:border-[#cbbba8]'
                        }`}
                      >
                        <span>{t.name}</span>
                        <span className="ml-2 shrink-0 font-bold tabular-nums text-[#35543b]">
                          +{formatPrice(t.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5c4f47]">
                  Cuisson / Découpe
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {COOKING_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setCookingPref(opt)}
                      className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        cookingPref === opt
                          ? 'border-[#1a1412] bg-[#1a1412] text-white'
                          : 'border-[#e3d9cc] bg-white text-[#4a3e37]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-[#e8dfd3] bg-white px-5 py-4">
              <button
                type="button"
                onClick={confirmCustomize}
                className="flex min-h-[46px] w-full cursor-pointer items-center justify-between rounded-full bg-[#b93824] px-6 text-sm font-semibold text-white hover:bg-[#942919]"
              >
                <span>Ajouter au panier</span>
                <span className="tabular-nums">{formatPrice(customizingTotal)}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cart & Checkout Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs">
          <div
            className="flex h-full w-full max-w-md flex-col bg-[#faf8f5] shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Panier de commande"
          >
            <div className="flex items-center justify-between border-b border-[#e8dfd3] px-5 py-4">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#1a1412]">
                  Votre commande
                </h2>
                <p className="text-xs text-[#6b5e55]">
                  Préparation estimée : ~{settings.prep_time_minutes} min
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#e3d9cc] hover:bg-white"
                aria-label="Fermer le panier"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              {confirmedOrder ? (
                <div className="rounded-2xl border border-[#35543b]/30 bg-[#edf4ee] p-6 text-center">
                  <CheckCircle2 className="mx-auto h-11 w-11 text-[#35543b]" />
                  <h3 className="font-editorial mt-3 text-3xl font-semibold text-[#1a1412]">
                    Commande envoyée !
                  </h3>
                  <p className="mt-2 text-sm text-[#3f342e]">
                    Reçu n° <strong className="font-mono">{confirmedOrder.order_code}</strong> ·{' '}
                    <strong className="text-[#b93824]">{formatPrice(confirmedOrder.total)}</strong>
                  </p>

                  <div className="mt-5 flex flex-col gap-2.5">
                    {confirmedLoyalty && (
                      <div className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/80 px-3 py-2 text-xs font-semibold text-[#1a1412]">
                        <Award className="h-4 w-4 text-[#b8863b]" />
                        <span>
                          Fidélité : {confirmedLoyalty.pizzas_count % 10} / 10 pizzas vers votre
                          pizza offerte !
                        </span>
                      </div>
                    )}
                    {confirmedOrder.customer_email && (
                      <p className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#35543b]">
                        <Mail className="h-3.5 w-3.5" /> Reçu envoyé à {confirmedOrder.customer_email}
                      </p>
                    )}
                    <Link
                      href={`/suivi/${confirmedOrder.order_code}`}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#1a1412] px-5 text-xs font-semibold text-white hover:bg-[#b93824]"
                    >
                      <Receipt className="h-4 w-4" /> Voir mon reçu & suivi en direct
                    </Link>
                    {telegramBotUsername && (
                      <a
                        href={`https://t.me/${telegramBotUsername}?start=${encodeURIComponent(
                          confirmedOrder.order_code
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-sky-600 px-5 text-xs font-semibold text-white hover:bg-sky-700"
                      >
                        <Send className="h-4 w-4" /> Recevoir le suivi sur Telegram
                      </a>
                    )}
                  </div>
                </div>
              ) : cartLines.length === 0 ? (
                <div className="py-16 text-center">
                  <ShoppingBag className="mx-auto h-10 w-10 text-[#c9bcb0]" />
                  <p className="mt-3 text-sm text-[#6b5e55]">Votre panier est encore vide.</p>
                  <button
                    type="button"
                    onClick={() => setCartOpen(false)}
                    className="mt-4 cursor-pointer rounded-full bg-[#1a1412] px-5 py-2.5 text-xs font-semibold text-white"
                  >
                    Découvrir la carte
                  </button>
                </div>
              ) : (
                <form id="checkout-form" onSubmit={submitOrder} className="space-y-4">
                  <ul className="divide-y divide-[#efe7dd] rounded-2xl border border-[#e8dfd3] bg-white px-4">
                    {cartLines.map((line) => {
                      const unit =
                        line.item.price + line.extras.reduce((s, e) => s + e.price, 0);
                      return (
                        <li key={line.key} className="flex items-start justify-between gap-3 py-3.5">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#1a1412]">{line.item.name}</p>
                            {line.extras.length > 0 && (
                              <p className="mt-0.5 text-[11px] text-[#35543b]">
                                + {line.extras.map((e) => e.name).join(', ')}
                              </p>
                            )}
                            {line.removed.length > 0 && (
                              <p className="mt-0.5 text-[11px] text-[#b93824]">
                                Sans : {line.removed.join(', ')}
                              </p>
                            )}
                            {line.cooking !== 'Normale' && (
                              <p className="mt-0.5 text-[11px] text-[#6b5e55]">{line.cooking}</p>
                            )}
                            <p className="mt-1 text-xs tabular-nums text-[#6b5e55]">
                              {formatPrice(unit)} × {line.quantity}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateLineQty(line.key, -1)}
                              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#e3d9cc] hover:bg-[#f4ece1]"
                              aria-label="Moins"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-5 text-center text-sm font-bold tabular-nums">
                              {line.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateLineQty(line.key, 1)}
                              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#1a1412] text-white hover:bg-[#b93824]"
                              aria-label="Plus"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  {upsellItems.length > 0 && (
                    <div className="rounded-2xl border border-[#e8dfd3] bg-[#f4efe7] p-3.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#7c5529]">
                        Complétez votre repas
                      </p>
                      <div className="mt-2 space-y-2">
                        {upsellItems.map((u) => (
                          <div
                            key={u.id}
                            className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs"
                          >
                            <span className="font-semibold text-[#1a1412]">
                              {u.name}{' '}
                              <span className="text-[#b93824]">({formatPrice(u.price)})</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => addLineToCart(u)}
                              className="cursor-pointer rounded-full bg-[#1a1412] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#b93824]"
                            >
                              + Ajouter
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#e8dfd3] bg-white p-1.5">
                    <button
                      type="button"
                      onClick={() => setOrderType('pickup')}
                      className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-xl text-xs font-semibold ${
                        orderType === 'pickup' ? 'bg-[#1a1412] text-white' : 'text-[#5c4f47]'
                      }`}
                    >
                      <Store className="h-3.5 w-3.5" /> À emporter
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrderType('delivery')}
                      className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-xl text-xs font-semibold ${
                        orderType === 'delivery' ? 'bg-[#1a1412] text-white' : 'text-[#5c4f47]'
                      }`}
                    >
                      <Truck className="h-3.5 w-3.5" /> Livraison
                    </button>
                  </div>

                  <div className="space-y-3">
                    <input
                      type="text"
                      required
                      placeholder="Nom complet *"
                      value={orderForm.customer_name}
                      onChange={(e) => setOrderForm({ ...orderForm, customer_name: e.target.value })}
                      className="min-h-[44px] w-full rounded-xl border border-[#e3d9cc] bg-white px-3.5 text-sm outline-none focus:border-[#1a1412]"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="Téléphone *"
                      value={orderForm.customer_phone}
                      onChange={(e) => setOrderForm({ ...orderForm, customer_phone: e.target.value })}
                      className="min-h-[44px] w-full rounded-xl border border-[#e3d9cc] bg-white px-3.5 text-sm outline-none focus:border-[#1a1412]"
                    />
                    <input
                      type="email"
                      placeholder="Email (reçu automatique)"
                      value={orderForm.customer_email}
                      onChange={(e) => setOrderForm({ ...orderForm, customer_email: e.target.value })}
                      className="min-h-[44px] w-full rounded-xl border border-[#e3d9cc] bg-white px-3.5 text-sm outline-none focus:border-[#1a1412]"
                    />
                    {orderType === 'delivery' && (
                      <input
                        type="text"
                        required
                        placeholder="Adresse livraison (Paris 17/18/8, Clichy, Levallois) *"
                        value={orderForm.delivery_address}
                        onChange={(e) =>
                          setOrderForm({ ...orderForm, delivery_address: e.target.value })
                        }
                        className="min-h-[44px] w-full rounded-xl border border-[#e3d9cc] bg-white px-3.5 text-sm outline-none focus:border-[#1a1412]"
                      />
                    )}
                    <select
                      value={orderForm.requested_time}
                      onChange={(e) =>
                        setOrderForm({ ...orderForm, requested_time: e.target.value })
                      }
                      className="min-h-[44px] w-full rounded-xl border border-[#e3d9cc] bg-white px-3.5 text-sm outline-none focus:border-[#1a1412]"
                    >
                      {TIME_SLOTS_ORDER.map((slot) => (
                        <option key={slot} value={slot}>
                          Créneau : {slot}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Instructions cuisine (optionnel)"
                      value={orderForm.notes}
                      onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })}
                      className="min-h-[44px] w-full rounded-xl border border-[#e3d9cc] bg-white px-3.5 text-sm outline-none focus:border-[#1a1412]"
                    />

                    {/* Promo Code */}
                    <div className="rounded-xl border border-[#e8dfd3] bg-white p-3">
                      <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#5c4f47]">
                        <Tag className="h-3.5 w-3.5 text-[#b93824]" /> Code promo (ex. DIRECT10)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="DIRECT10"
                          value={promoInput}
                          onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                          className="min-h-[38px] flex-1 rounded-lg border border-[#e3d9cc] px-3 font-mono text-xs uppercase outline-none focus:border-[#1a1412]"
                        />
                        <button
                          type="button"
                          onClick={() => void applyPromoCode()}
                          className="cursor-pointer rounded-lg bg-[#1a1412] px-3.5 text-xs font-semibold text-white hover:bg-[#b93824]"
                        >
                          Appliquer
                        </button>
                      </div>
                      {promoMsg && (
                        <p
                          className={`mt-1.5 text-xs font-medium ${
                            appliedPromo ? 'text-[#35543b]' : 'text-[#b93824]'
                          }`}
                        >
                          {promoMsg}
                        </p>
                      )}
                    </div>

                    {stripeEnabled && (
                      <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#e8dfd3] bg-white p-1.5">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('onsite')}
                          className={`min-h-[38px] cursor-pointer rounded-lg text-xs font-semibold ${
                            paymentMethod === 'onsite' ? 'bg-[#1a1412] text-white' : 'text-[#5c4f47]'
                          }`}
                        >
                          Sur place
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('stripe')}
                          className={`inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-semibold ${
                            paymentMethod === 'stripe' ? 'bg-[#1a1412] text-white' : 'text-[#5c4f47]'
                          }`}
                        >
                          <CreditCard className="h-3.5 w-3.5" /> CB / Apple Pay
                        </button>
                      </div>
                    )}
                  </div>

                  {orderError && (
                    <p className="text-xs font-semibold text-[#b93824]">{orderError}</p>
                  )}
                </form>
              )}
            </div>

            {cartLines.length > 0 && !confirmedOrder && (
              <div className="border-t border-[#e8dfd3] bg-white px-5 py-4">
                {appliedPromo && (
                  <div className="mb-1 flex items-center justify-between text-xs font-semibold text-[#35543b]">
                    <span>
                      Remise {appliedPromo.code} (-{appliedPromo.percent}%)
                    </span>
                    <span className="tabular-nums">-{formatPrice(cartTotal - finalTotal)}</span>
                  </div>
                )}
                <div className="mb-3 flex items-center justify-between text-base font-bold text-[#1a1412]">
                  <span>Total à régler</span>
                  <span className="tabular-nums text-[#b93824]">{formatPrice(finalTotal)}</span>
                </div>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={orderLoading}
                  className="min-h-[46px] w-full cursor-pointer rounded-full bg-[#b93824] px-6 text-sm font-semibold text-white hover:bg-[#942919] disabled:opacity-50"
                >
                  {orderLoading
                    ? 'Envoi en cuisine…'
                    : paymentMethod === 'stripe' && stripeEnabled
                      ? `Payer ${formatPrice(finalTotal)} par CB`
                      : 'Valider la commande'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
