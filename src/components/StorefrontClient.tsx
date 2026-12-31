'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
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
  SlidersHorizontal,
  Box,
  Image as ImageIcon,
  Mail,
  Receipt,
  Tag,
  Award,
  CreditCard,
  Send,
  Quote,
  User,
  PartyPopper,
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
import { TiltCard3D } from './TiltCard3D';
import { MolinoLogo } from './MolinoLogo';

const Pizza3DScene = dynamic(() => import('./Pizza3DScene').then((m) => m.Pizza3DScene), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center text-xs text-[#d7cbc0]">
      Chargement de la pizza 3D…
    </div>
  ),
});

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

const CATEGORY_LABELS: Record<'all' | MenuCategory, string> = {
  all: 'Toute la carte',
  formules: 'Formules',
  signatures: 'Signatures Molino',
  classiques: 'Classiques Italiennes',
  desserts: 'Desserts Maison',
  boissons: 'Boissons',
};

const GOOGLE_REVIEWS = [
  {
    author: 'Camille D.',
    rating: 5,
    date: 'Avis Google',
    text: 'Meilleure pizzeria du quartier La Fourche ! La Bresaola Burrata est incroyable, pâte légère et généreuse, et le tiramisu maison vaut le détour.',
  },
  {
    author: 'Thomas M.',
    rating: 5,
    date: 'Avis Google',
    text: 'Accueil super chaleureux, pizzas prêtes rapidement et ingrédients vraiment frais. La Honey Pepperoni et les cannoli pistache sont devenus notre rituel du vendredi.',
  },
  {
    author: 'Sofia B.',
    rating: 5,
    date: 'Avis Google',
    text: 'Un vrai goût d’Italie Rue Sauffroy ! Mention spéciale pour la Quatre Fromages DOP et la burrata ultra crémeuse. Je recommande les yeux fermés.',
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

export function StorefrontClient({
  initialMenu,
  toppings,
  settings,
  stripeEnabled = false,
  telegramBotUsername = '',
  initialCustomer = null,
}: StorefrontClientProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | MenuCategory>('all');
  const [vegOnly, setVegOnly] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroView, setHeroView] = useState<'3d' | 'photo'>('photo');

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

  // Cart state (supports customized lines)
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

  // Events / Catering form state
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

  async function submitEventRequest(e: React.FormEvent) {
    e.preventDefault();
    setEventLoading(true);
    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eventForm),
      });
      if (res.ok) {
        setEventSent(true);
      }
    } finally {
      setEventLoading(false);
    }
  }

  // Upsell items (dessert & drink suggestions)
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

  const filteredMenu = useMemo(() => {
    return initialMenu.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (vegOnly && !item.vegetarian) return false;
      return true;
    });
  }, [initialMenu, selectedCategory, vegOnly]);

  const cartCount = useMemo(
    () => cartLines.reduce((sum, l) => sum + l.quantity, 0),
    [cartLines]
  );

  const cartTotal = useMemo(
    () =>
      cartLines.reduce((sum, l) => {
        const extrasPrice = l.extras.reduce((s, e) => s + e.price, 0);
        return sum + (l.item.price + extrasPrice) * l.quantity;
      }, 0),
    [cartLines]
  );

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

  const finalTotal = Math.max(
    0,
    Number((cartTotal - (appliedPromo ? (cartTotal * appliedPromo.percent) / 100 : 0)).toFixed(2))
  );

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
        setPromoMsg(`Code ${data.promo.code} appliqué (-${data.promo.discount_percent} %) !`);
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
      {settings.banner_message && (
        <div className="bg-[#b93824] px-4 py-2 text-center text-sm font-medium text-white">
          {settings.banner_message}
        </div>
      )}

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-[#e5d8c8]/80 bg-[#faf6f0]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <a href="#" className="group flex items-center gap-3">
            <MolinoLogo
              size={44}
              className="transition-transform duration-200 group-hover:scale-105"
            />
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
            <Link
              href="/compte"
              className="hidden items-center gap-1.5 rounded-full border border-[#d8c8b6] bg-white px-3.5 py-2 text-xs font-semibold text-[#221916] transition-colors hover:border-[#b93824] hover:text-[#b93824] sm:inline-flex"
            >
              <User className="h-3.5 w-3.5 text-[#b93824]" />
              <span>{initialCustomer ? initialCustomer.name.split(' ')[0] : 'Fidélité'}</span>
            </Link>

            <a
              href="tel:0953648754"
              className="hidden items-center gap-2 rounded-full border border-[#d8c8b6] px-3.5 py-2 text-sm font-medium text-[#221916] transition-colors hover:border-[#b93824] hover:text-[#b93824] lg:inline-flex"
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
              <Link href="/compte" onClick={() => setMobileMenuOpen(false)} className="py-1.5 font-semibold text-[#35543b]">
                {initialCustomer ? `Mon compte (${initialCustomer.name})` : 'Club Fidélité (10ᵉ offerte)'}
              </Link>
              <a href="tel:0953648754" className="mt-1 inline-flex items-center gap-2 text-[#b93824]">
                <Phone className="h-4 w-4" /> 09 53 64 87 54
              </a>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section with Live Interactive 3D Pizza + Editorial Photo Switch */}
      <section className="relative overflow-hidden bg-[#1a1412] text-[#faf6f0]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, rgba(185,56,36,0.48), transparent 48%), radial-gradient(circle at 80% 75%, rgba(184,134,59,0.34), transparent 45%)',
          }}
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 md:grid-cols-12 md:py-20 lg:py-24">
          <div className="md:col-span-6">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium tracking-wide text-[#f0d8b6]">
              <Star className="h-3.5 w-3.5 fill-[#e2a354] text-[#e2a354]" />
              <span>4,8 / 5 sur Google · 5 Rue Sauffroy, Paris 17e</span>
            </div>

            <h1 className="font-editorial text-5xl font-semibold leading-[1.04] tracking-tight text-[#faf6f0] sm:text-6xl lg:text-[64px]">
              L’authenticité italienne,{' '}
              <span className="italic text-[#e5a862]">au cœur des Batignolles.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#d7cbc0] sm:text-lg">
              Pâte maturée 48h, mozzarella fior di latte, burrata crémeuse des Pouilles et desserts
              maison préparés chaque soir. Personnalisez votre pizza et suivez sa cuisson en direct.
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

          <div className="md:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-b from-[#2a1f1b] to-[#17110f] shadow-2xl shadow-black/50">
              {/* Toggle 3D / Photo */}
              <div className="absolute top-3.5 left-3.5 z-20 inline-flex rounded-full border border-white/15 bg-black/55 p-1 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => setHeroView('3d')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    heroView === '3d'
                      ? 'bg-[#b93824] text-white'
                      : 'text-[#d7cbc0] hover:text-white'
                  }`}
                >
                  <Box className="h-3.5 w-3.5" /> Vue 3D
                </button>
                <button
                  type="button"
                  onClick={() => setHeroView('photo')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    heroView === 'photo'
                      ? 'bg-[#b93824] text-white'
                      : 'text-[#d7cbc0] hover:text-white'
                  }`}
                >
                  <ImageIcon className="h-3.5 w-3.5" /> Photo
                </button>
              </div>

              <div className="relative aspect-[16/11] w-full overflow-hidden">
                {heroView === '3d' ? (
                  <Pizza3DScene />
                ) : (
                  <TiltCard3D className="h-full w-full">
                    <img
                      src="/images/hero-pizza.jpg"
                      alt="Pizza artisanale Molino Pizza sortie du four, mozzarella fior di latte et basilic frais"
                      className="h-full w-full object-cover"
                    />
                  </TiltCard3D>
                )}

                {heroView === 'photo' && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-5">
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
                )}
              </div>
            </div>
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
              cuisine italienne. Chaque pizza est garnie d’ingrédients sélectionnés — gorgonzola
              DOP, olives Taggiasca, burrata fraîche, pesto de basilic — et complétée par nos
              desserts maison.
            </p>

            <div className="mt-7 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#e5d8c8] bg-white p-4">
                <Flame className="h-5 w-5 text-[#b93824]" />
                <h3 className="mt-2.5 text-sm font-bold text-[#1a1412]">Pâte maturée 48h</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#665850]">
                  Légère, digeste et bordure dorée, travaillée chaque jour pour un équilibre
                  croustillant et moelleux.
                </p>
              </div>
              <div className="rounded-2xl border border-[#e5d8c8] bg-white p-4">
                <Sparkles className="h-5 w-5 text-[#35543b]" />
                <h3 className="mt-2.5 text-sm font-bold text-[#1a1412]">100 % sur-mesure</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#665850]">
                  Ajoutez une burrata, retirez un ingrédient ou choisissez votre cuisson en un clic.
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
                Personnalisez vos pizzas (suppléments, retrait d’ingrédients, cuisson) et commandez
                directement sans frais de plateforme.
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
              Les commandes en ligne sont momentanément fermées. Appelez le{' '}
              <strong>09 53 64 87 54</strong>.
            </div>
          )}

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMenu.map((item) => {
              const qtyInCart = itemQuantitiesById.get(item.id) || 0;
              const isPizza = item.category === 'signatures' || item.category === 'classiques';
              return (
                <article
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#e5d8c8] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#cfa982] hover:shadow-md"
                >
                  {item.image_url && (
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#241c18]">
                      <img
                        src={item.image_url}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                      />
                      {qtyInCart > 0 && (
                        <span className="absolute top-3 right-3 rounded-full bg-[#b93824] px-2.5 py-1 text-xs font-bold tabular-nums text-white shadow">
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

                      <p className="mt-3 text-sm leading-relaxed text-[#62544c]">
                        {item.description}
                      </p>
                    </div>

                    {settings.orders_enabled && (
                      <div className="mt-5 flex items-center justify-end gap-2 border-t border-[#f0e7dc] pt-3.5">
                        {item.category === 'formules' ? (
                          <button
                            type="button"
                            onClick={() => openFormulaModal(item)}
                            className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#b93824] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#942919]"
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
                                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-[#d8c8b6] bg-[#faf6f0] px-3.5 py-2 text-xs font-semibold text-[#1a1412] transition-colors hover:border-[#b93824] hover:text-[#b93824]"
                              >
                                <SlidersHorizontal className="h-3.5 w-3.5" />
                                <span>Personnaliser</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => addLineToCart(item)}
                              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full bg-[#1a1412] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#b93824]"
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

      {/* Avis Clients Google */}
      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6 md:pt-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#b93824]">
              Ce qu’en disent nos clients
            </p>
            <h2 className="font-editorial mt-1.5 text-4xl font-semibold text-[#1a1412]">
              Noté 4,8 / 5 dans le 17e
            </h2>
          </div>
          <a
            href="https://share.google/yWuRNohwdvT7Nj1nX"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#d8c8b6] bg-white px-4 py-2 text-xs font-semibold text-[#1a1412] hover:border-[#b93824]"
          >
            <Star className="h-3.5 w-3.5 fill-[#e2a354] text-[#e2a354]" />
            <span>Voir / laisser un avis Google</span>
          </a>
        </div>

        <div className="mt-7 grid gap-4 md:grid-cols-3">
          {GOOGLE_REVIEWS.map((rev, idx) => (
            <article
              key={idx}
              className="flex flex-col justify-between rounded-2xl border border-[#e5d8c8] bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex gap-0.5">
                    {Array.from({ length: rev.rating }).map((_, s) => (
                      <Star key={s} className="h-4 w-4 fill-[#e2a354] text-[#e2a354]" />
                    ))}
                  </div>
                  <Quote className="h-4 w-4 text-[#dfd1c0]" />
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#4a3e37]">« {rev.text} »</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[#f0e7dc] pt-3 text-xs">
                <span className="font-bold text-[#1a1412]">{rev.author}</span>
                <span className="text-[#8c7b6f]">{rev.date}</span>
              </div>
            </article>
          ))}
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
                <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                  {confirmedRes.customer_email && (
                    <p className="w-full text-xs font-medium text-[#35543b]">
                      Un email de confirmation automatique a été envoyé à {confirmedRes.customer_email}.
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => setConfirmedRes(null)}
                    className="cursor-pointer rounded-full border border-[#1a1412] px-4 py-2 text-xs font-semibold text-[#1a1412] hover:bg-[#1a1412] hover:text-white"
                  >
                    Nouvelle réservation
                  </button>
                </div>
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
                      className="min-h-[44px] w-full rounded-xl border border-[#dfd1c0] bg-[#faf6f0]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#b93824] focus:bg-white"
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
                    <select
                      id="res-guests"
                      value={resForm.guests}
                      onChange={(e) => setResForm({ ...resForm, guests: Number(e.target.value) })}
                      className="min-h-[44px] w-full rounded-xl border border-[#dfd1c0] bg-[#faf6f0]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#b93824] focus:bg-white"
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
                  <label htmlFor="res-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#5c4f47]">
                    Email (pour recevoir la confirmation automatique)
                  </label>
                  <input
                    id="res-email"
                    type="email"
                    placeholder="vous@exemple.fr"
                    value={resForm.customer_email}
                    onChange={(e) => setResForm({ ...resForm, customer_email: e.target.value })}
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

      {/* Grandes Commandes & Événements */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="grid items-center gap-8 rounded-3xl bg-[#1a1412] p-6 text-[#faf6f0] sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#e5a862]">
              <PartyPopper className="h-4 w-4" /> Événements & Bureaux · Paris 17e
            </p>
            <h2 className="font-editorial mt-2 text-4xl font-semibold leading-tight">
              Anniversaire, soirée d’équipe ou grande tablée ?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#d7cbc0]">
              De 10 à 50 pizzas préparées sur-mesure à l’heure de votre choix avec tarif dégressif.
              Votre demande arrive instantanément chez le pizzaiolo.
            </p>
          </div>
          <div className="lg:col-span-7">
            {eventSent ? (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/50 p-6 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
                <p className="font-editorial mt-2 text-2xl font-semibold">
                  Demande transmise au pizzaiolo !
                </p>
                <p className="mt-1 text-xs text-[#d7cbc0]">
                  Nous vous rappelons rapidement pour confirmer le menu et le tarif.
                </p>
              </div>
            ) : (
              <form onSubmit={submitEventRequest} className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Nom / Entreprise *"
                  value={eventForm.name}
                  onChange={(e) => setEventForm({ ...eventForm, name: e.target.value })}
                  className="min-h-[44px] rounded-xl border border-white/15 bg-white/10 px-3.5 text-sm text-white placeholder:text-[#b8a99c]"
                />
                <input
                  type="tel"
                  required
                  placeholder="Téléphone *"
                  value={eventForm.phone}
                  onChange={(e) => setEventForm({ ...eventForm, phone: e.target.value })}
                  className="min-h-[44px] rounded-xl border border-white/15 bg-white/10 px-3.5 text-sm text-white placeholder:text-[#b8a99c]"
                />
                <input
                  type="date"
                  required
                  min={getTodayIso()}
                  value={eventForm.date}
                  onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
                  className="min-h-[44px] rounded-xl border border-white/15 bg-white/10 px-3.5 text-sm text-white"
                />
                <input
                  type="number"
                  min={10}
                  max={100}
                  required
                  placeholder="Nb de pizzas (ex. 20)"
                  value={eventForm.pizzas}
                  onChange={(e) => setEventForm({ ...eventForm, pizzas: Number(e.target.value) })}
                  className="min-h-[44px] rounded-xl border border-white/15 bg-white/10 px-3.5 text-sm text-white"
                />
                <input
                  type="text"
                  placeholder="Précisions (horaire, végétariennes, livraison…)"
                  value={eventForm.details}
                  onChange={(e) => setEventForm({ ...eventForm, details: e.target.value })}
                  className="min-h-[44px] rounded-xl border border-white/15 bg-white/10 px-3.5 text-sm text-white placeholder:text-[#b8a99c] sm:col-span-2"
                />
                <button
                  type="submit"
                  disabled={eventLoading}
                  className="min-h-[46px] cursor-pointer rounded-full bg-[#b93824] px-6 text-sm font-semibold text-white hover:bg-[#cf422c] sm:col-span-2"
                >
                  {eventLoading ? 'Envoi…' : 'Demander un devis rapide'}
                </button>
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
          <div className="flex items-center gap-3">
            <MolinoLogo size={34} />
            <div>
              <span className="font-editorial text-xl font-semibold text-[#faf6f0]">Molino Pizza</span>
              <span className="ml-2">· 5 Rue Sauffroy, 75017 Paris · 09 53 64 87 54</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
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

      {/* Formula Configurator Modal */}
      {formulaItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Composer ${formulaItem.name}`}
            className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-[#faf6f0] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#e5d8c8] px-5 py-4">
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
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#dfd1c0] hover:bg-white"
                aria-label="Fermer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
              {/* Pizzas selection */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5c4f47]">
                  Choisissez vos pizzas ({formulaPizzas.length})
                </h3>
                {formulaPizzas.map((selected, idx) => (
                  <div key={idx}>
                    <label className="mb-1 block text-xs font-medium text-[#665850]">
                      Pizza #{idx + 1}
                    </label>
                    <select
                      value={selected}
                      onChange={(e) => {
                        const next = [...formulaPizzas];
                        next[idx] = e.target.value;
                        setFormulaPizzas(next);
                      }}
                      className="min-h-[44px] w-full rounded-xl border border-[#dfd1c0] bg-white px-3.5 text-sm outline-none focus:border-[#b93824]"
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

              {/* Drinks selection */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5c4f47]">
                  Choisissez vos boissons ({formulaDrinks.length})
                </h3>
                {formulaDrinks.map((selected, idx) => (
                  <div key={idx}>
                    <label className="mb-1 block text-xs font-medium text-[#665850]">
                      Boisson #{idx + 1}
                    </label>
                    <select
                      value={selected}
                      onChange={(e) => {
                        const next = [...formulaDrinks];
                        next[idx] = e.target.value;
                        setFormulaDrinks(next);
                      }}
                      className="min-h-[44px] w-full rounded-xl border border-[#dfd1c0] bg-white px-3.5 text-sm outline-none focus:border-[#b93824]"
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

              {/* Dessert selection */}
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
                            : 'border-[#dfd1c0] bg-white text-[#3b2f2a]'
                        }`}
                      >
                        {des}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 rounded-xl border border-[#e5d8c8] bg-white px-3.5 py-3 text-sm font-semibold text-[#1a1412]">
                    Pizza au Nutella (26 cm) incluse
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-[#e5d8c8] bg-white px-5 py-4">
              <button
                type="button"
                onClick={confirmFormula}
                className="flex min-h-[48px] w-full cursor-pointer items-center justify-between rounded-full bg-[#b93824] px-6 py-3 text-sm font-semibold text-white hover:bg-[#942919]"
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
            className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-[#faf6f0] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#e5d8c8] px-5 py-4">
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
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#dfd1c0] hover:bg-white"
                aria-label="Fermer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
              {/* Remove ingredients */}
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
                                : 'border-[#dfd1c0] bg-white text-[#3b2f2a] hover:border-[#b93824]'
                            }`}
                          >
                            Sans {ing}
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Paid Toppings */}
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
                            ? 'border-[#35543b] bg-[#ebf3ec] text-[#1a1412]'
                            : 'border-[#e5d8c8] bg-white text-[#3b2f2a] hover:border-[#cfa982]'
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

              {/* Cooking preference */}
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
                          : 'border-[#dfd1c0] bg-white text-[#4a3e37]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-[#e5d8c8] bg-white px-5 py-4">
              <button
                type="button"
                onClick={confirmCustomize}
                className="flex min-h-[48px] w-full cursor-pointer items-center justify-between rounded-full bg-[#b93824] px-6 py-3 text-sm font-semibold text-white hover:bg-[#942919]"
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
                    Reçu n°{' '}
                    <strong className="font-mono text-[#1a1412]">{confirmedOrder.order_code}</strong>
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#b93824]">
                    Total : {formatPrice(confirmedOrder.total)}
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
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#1a1412] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#b93824]"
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
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-sky-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-sky-700"
                      >
                        <Send className="h-4 w-4" /> Recevoir le suivi sur Telegram
                      </a>
                    )}
                  </div>
                </div>
              ) : cartLines.length === 0 ? (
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
                  <ul className="divide-y divide-[#e5d8c8] rounded-2xl border border-[#e5d8c8] bg-white px-4">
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
                              <p className="mt-0.5 text-[11px] text-[#665850]">{line.cooking}</p>
                            )}
                            <p className="mt-1 text-xs tabular-nums text-[#665850]">
                              {formatPrice(unit)} × {line.quantity}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateLineQty(line.key, -1)}
                              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#dfd1c0] hover:bg-[#f4ece1]"
                              aria-label="Moins"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-6 text-center text-sm font-bold tabular-nums">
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

                  {/* Smart Upsell Suggestions */}
                  {upsellItems.length > 0 && (
                    <div className="rounded-2xl border border-[#e5d8c8] bg-[#f4ece1]/80 p-3.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#8c5a23]">
                        Complétez votre repas en 1 clic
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

                    <div>
                      <label htmlFor="ord-email" className="mb-1 block text-xs font-semibold text-[#5c4f47]">
                        Email (reçu & suivi par mail)
                      </label>
                      <input
                        id="ord-email"
                        type="email"
                        placeholder="vous@exemple.fr"
                        value={orderForm.customer_email}
                        onChange={(e) =>
                          setOrderForm({ ...orderForm, customer_email: e.target.value })
                        }
                        className="min-h-[44px] w-full rounded-xl border border-[#dfd1c0] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#b93824]"
                      />
                    </div>

                    {orderType === 'delivery' && (
                      <div>
                        <label htmlFor="ord-addr" className="mb-1 block text-xs font-semibold text-[#5c4f47]">
                          Adresse de livraison (Paris 17e / 18e / 8e / Clichy / Levallois) *
                        </label>
                        <input
                          id="ord-addr"
                          type="text"
                          required
                          placeholder="Numéro, rue, code postal, étage / digicode"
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
                        placeholder="Ex. Code porte, choix formule, couverts…"
                        value={orderForm.notes}
                        onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })}
                        className="min-h-[44px] w-full rounded-xl border border-[#dfd1c0] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#b93824]"
                      />
                    </div>

                    {/* Promo Code */}
                    <div className="rounded-xl border border-[#e5d8c8] bg-white p-3">
                      <label htmlFor="ord-promo" className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#5c4f47]">
                        <Tag className="h-3.5 w-3.5 text-[#b93824]" /> Code promo (ex. DIRECT10)
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="ord-promo"
                          type="text"
                          placeholder="DIRECT10"
                          value={promoInput}
                          onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                          className="min-h-[40px] flex-1 rounded-lg border border-[#dfd1c0] px-3 font-mono text-xs uppercase outline-none focus:border-[#b93824]"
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

                    {/* Optional Stripe Online Payment */}
                    {stripeEnabled && (
                      <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#e5d8c8] bg-white p-1.5">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('onsite')}
                          className={`min-h-[40px] cursor-pointer rounded-lg text-xs font-semibold ${
                            paymentMethod === 'onsite'
                              ? 'bg-[#1a1412] text-white'
                              : 'text-[#5c4f47]'
                          }`}
                        >
                          Payer sur place
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('stripe')}
                          className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-semibold ${
                            paymentMethod === 'stripe'
                              ? 'bg-[#1a1412] text-white'
                              : 'text-[#5c4f47]'
                          }`}
                        >
                          <CreditCard className="h-3.5 w-3.5" /> CB / Apple Pay
                        </button>
                      </div>
                    )}
                  </div>

                  {orderError && (
                    <p className="text-sm font-medium text-[#b93824]" role="alert">
                      {orderError}
                    </p>
                  )}
                </form>
              )}
            </div>

            {cartLines.length > 0 && !confirmedOrder && (
              <div className="border-t border-[#e5d8c8] bg-white px-5 py-4">
                {appliedPromo && (
                  <div className="mb-1 flex items-center justify-between text-xs font-semibold text-[#35543b]">
                    <span>Remise {appliedPromo.code} (-{appliedPromo.percent}%)</span>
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
                  className="min-h-[48px] w-full cursor-pointer rounded-full bg-[#b93824] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#942919] disabled:opacity-50"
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
