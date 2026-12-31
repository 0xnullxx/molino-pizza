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
  User,
  Search,
  Gift,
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
import {
  formatCurrency,
  translateAllergen,
  translateBadge,
  translateBanner,
  translateCooking,
  translateHoursSummary,
  translateIngredient,
  translateMenuDesc,
  translateMenuName,
  translateTimeSlot,
  translateTopping,
  useLang,
  type Lang,
} from '@/lib/i18n';

interface StorefrontClientProps {
  initialMenu: MenuItem[];
  toppings: Topping[];
  settings: StoreSettings;
  stripeEnabled?: boolean;
  paypalEnabled?: boolean;
  telegramBotUsername?: string;
  initialCustomer?: CustomerAccount | null;
  availableRewards?: number;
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

const COPY = {
  fr: {
    brandSubtitle: 'Paris XVII · Maison de Pizza',
    switchLangLabel: 'Passer en anglais',
    openCartLabel: 'Ouvrir le panier',
    closeLabel: 'Fermer',
    closeCartLabel: 'Fermer le panier',
    tabs: {
      carte: 'La Carte',
      reserver: 'Réserver',
      evenements: 'Événements',
      maison: 'La Maison & Accès',
    } as Record<ClientTab, string>,
    cats: {
      all: 'Toute la carte',
      formules: 'Formules',
      signatures: 'Signatures',
      classiques: 'Classiques',
      desserts: 'Dolci',
      boissons: 'Boissons',
    } as Record<'all' | MenuCategory, string>,
    heroTitle1: 'L’art de la pizza italienne,',
    heroTitle2: 'tout en retenue.',
    heroDesc:
      'Pâte maturée 48 heures, mozzarella fior di latte, burrata fraîche des Pouilles et dolci préparés chaque soir. Sur place, à emporter ou en livraison.',
    heroAlt: 'Pizza artisanale Molino Pizza, mozzarella fior di latte et basilic frais',
    heroCaption: 'Fait minute · Chaque soir dès 18h30',
    heroRating: '4,8 / 5 Google',
    heroPrep: (min: number) => `Préparation ~${min} min`,
    heroLoyalty: '10ᵉ pizza offerte',
    ctaMenu: 'Découvrir la carte',
    ctaBook: 'Réserver',
    cart: 'Panier',
    menuEyebrow: 'Sélection de la maison',
    searchPlaceholder: 'Rechercher une pizza, un ingrédient…',
    veg: 'Végétarien',
    add: 'Ajouter',
    customize: 'Sur-mesure',
    composeFormula: 'Composer la formule',
    openNow: 'Ouvert ce soir',
    opensAt: 'Ouvre à 18h30',
    ordersClosedPrefix: 'Les commandes en ligne sont momentanément fermées. Appelez le',
    inCartBadge: (n: number) => `${n} au panier`,
    allergensLabel: 'Allergènes :',
    checkoutBtn: (count: number, total: string) => `Finaliser (${count} · ${total})`,
    addedToast: (name: string) => `${name} ajouté`,

    // Reservation tab
    resEyebrow: 'La Table',
    resTitle: 'Réserver votre soirée.',
    resDesc: 'Confirmation rapide par email dès validation par notre équipe en salle.',
    resGroups: '09 53 64 87 54 (groupes > 8 pers.)',
    resConfirmedTitle: 'Demande enregistrée',
    resRef: 'Réf.',
    resSummary: (guests: number, date: string, time: string) =>
      `${guests} pers. le ${date} à ${time}.`,
    resEmailSent: (email: string) => `Confirmation envoyée à ${email}.`,
    resNewBtn: 'Nouvelle réservation',
    resClosed: 'Réservations en ligne momentanément fermées · 09 53 64 87 54.',
    resDate: 'Date *',
    resTime: 'Heure *',
    resGuests: 'Couverts *',
    resGuestUnit: (n: number) => `${n} pers.`,
    resName: 'Nom complet *',
    resNamePh: 'Votre nom',
    resPhone: 'Téléphone *',
    resEmail: 'Email (confirmation automatique)',
    resEmailPh: 'vous@exemple.fr',
    resNotes: 'Remarque (allergie, anniversaire…)',
    resNotesPh: 'Optionnel',
    resSending: 'Envoi…',
    resSubmit: 'Confirmer ma demande',
    resErrDefault: 'Impossible de valider la réservation.',
    resErrNetwork: 'Erreur réseau. Appelez le 09 53 64 87 54.',

    // Events tab
    evEyebrow: 'Sur-Mesure · Paris XVII',
    evTitle: 'Réceptions & grandes tablées.',
    evDesc:
      'De 10 à 50 pizzas préparées minute pour vos soirées d’entreprise, anniversaires ou événements privés. Tarifs préférentiels sur devis.',
    evSentTitle: 'Demande transmise',
    evSentDesc: 'Notre équipe vous recontacte rapidement pour finaliser votre événement.',
    evNamePh: 'Nom / Entreprise *',
    evPhonePh: 'Téléphone *',
    evPizzasPh: 'Nombre de pizzas (ex. 20)',
    evDetailsPh: 'Précisions (horaire, végétariennes, livraison…)',
    evSubmit: 'Demander un devis',

    // House & Access tab
    houseEyebrow: 'Savoir-Faire',
    houseTitle: 'Ingrédients d’origine & simplicité italienne.',
    houseDesc:
      'Au 5 Rue Sauffroy, chaque détail compte : une pâte maturée lentement 48 heures, des fromages DOP (gorgonzola, taleggio, parmesan affiné), une burrata des Pouilles posée fraîche en sortie de four et des desserts préparés maison.',
    houseCard1Title: 'Bresaola & Burrata',
    houseCard1Desc: 'La signature de la maison.',
    houseCard2Title: 'Dolci Maison',
    houseCard2Desc: 'Tiramisu cacao & Cannoli pistache.',
    reviewsEyebrow: 'Témoignages',
    reviewsTitle: 'Noté 4,8 / 5 sur Google',
    reviewsBtn: 'Laisser un avis',
    accessEyebrow: 'Adresse & Horaires',
    accessMetro: 'Métro La Fourche (3 min) · Guy Môquet (5 min) — Ligne 13',
    mapTitle: 'Carte Molino Pizza — 5 Rue Sauffroy, 75017 Paris',

    // Footer
    footerLegal: 'Mentions légales · CGV · RGPD',
    footerClub: 'Club Fidélité',
    footerAdmin: 'Espace Pizzaiolo',

    // Formula modal
    formulaEyebrow: 'Composition',
    formulaPizzas: (n: number) => `Vos pizzas (${n})`,
    formulaDrinks: (n: number) => `Vos boissons (${n})`,
    formulaDrinkLabel: (n: number) => `Boisson #${n}`,
    formulaDessertTitle: 'Dolce inclus',
    formulaNutellaIncluded: 'Pizza au Nutella (26 cm) incluse',
    formulaCatSig: 'Signature',
    formulaCatClassic: 'Classique',
    addToCart: 'Ajouter au panier',

    // Customize modal
    customEyebrow: 'Sur-Mesure',
    customRemove: 'Retirer des ingrédients (offert)',
    customWithout: 'Sans',
    customExtras: 'Suppléments',
    customCooking: 'Cuisson & Découpe',

    // Cart drawer
    cartTitle: 'Votre sélection',
    cartDialogLabel: 'Panier de commande',
    cartEmpty: 'Votre panier est vide.',
    cartBrowse: 'Parcourir la carte',
    cartConfirmedTitle: 'Commande transmise',
    cartReceiptLabel: 'Reçu',
    cartLoyaltyCount: (n: number) => `Fidélité : ${n} / 10 pizzas`,
    cartEmailSent: (email: string) => `Reçu envoyé à ${email}`,
    cartTrackBtn: 'Reçu & suivi en direct',
    cartTelegramBtn: 'Suivi sur Telegram',
    cartWithoutPrefix: 'Sans :',
    cartUpsellTitle: 'Suggestion de la maison',
    cartUpsellAdd: '+ Ajouter',
    orderPickup: 'Emporter',
    orderDelivery: 'Livraison',
    orderNamePh: 'Nom complet *',
    orderPhonePh: 'Téléphone *',
    orderEmailPh: 'Email (reçu automatique)',
    orderAddressPh: 'Adresse livraison (Paris 17/18/8, Clichy, Levallois) *',
    orderSlotPrefix: 'Créneau :',
    orderSlotFull: '(Complet)',
    orderNotesPh: 'Instructions cuisine (optionnel)',
    loyaltyRedeemTitle: 'Utiliser ma pizza offerte (-15,00 €)',
    loyaltyRedeemSub: (n: number) => `${n} récompense(s) fidélité disponible(s)`,
    loyaltyLine: 'Pizza offerte (Fidélité)',
    promoLabel: 'Code privilège (DIRECT10)',
    promoApply: 'Valider',
    promoApplied: (code: string, pct: number) => `Code ${code} appliqué (-${pct} %)`,
    promoInvalid: 'Code promo invalide.',
    promoErr: 'Erreur vérification code promo.',
    promoDiscountLine: (code: string, pct: number) => `Remise ${code} (-${pct}%)`,
    paymentTitle: 'Mode de paiement',
    paymentOnsite: 'Sur place / Livraison (CB ou Espèces)',
    paymentDirectTag: 'Direct',
    paymentStripeCard: 'Stripe CB',
    paymentNotActive: (provider: string) =>
      `Clé ${provider} non encore activée : la commande sera enregistrée avec règlement à réception.`,
    totalInclTax: 'Total TTC',
    sendingOrder: 'Envoi en cuisine…',
    payWithPaypal: (total: string) => `Payer ${total} avec PayPal`,
    payWithApple: (total: string) => `Payer ${total} avec  Apple Pay`,
    payWithGoogle: (total: string) => `Payer ${total} avec Google Pay`,
    payWithStripe: (total: string) => `Payer ${total} par CB (Stripe)`,
    confirmOrder: 'Confirmer la commande',
    orderErrDefault: 'Une erreur est survenue.',
    orderErrNetwork: 'Impossible de joindre le serveur.',
  },
  en: {
    brandSubtitle: 'Paris 17th · Artisan Pizzeria',
    switchLangLabel: 'Switch to French',
    openCartLabel: 'Open order bag',
    closeLabel: 'Close',
    closeCartLabel: 'Close order bag',
    tabs: {
      carte: 'Menu',
      reserver: 'Book a Table',
      evenements: 'Events',
      maison: 'House & Access',
    } as Record<ClientTab, string>,
    cats: {
      all: 'Full Menu',
      formules: 'Set Menus',
      signatures: 'Signatures',
      classiques: 'Classics',
      desserts: 'Dolci',
      boissons: 'Drinks',
    } as Record<'all' | MenuCategory, string>,
    heroTitle1: 'The art of Italian pizza,',
    heroTitle2: 'quietly refined.',
    heroDesc:
      '48-hour slow-fermented dough, fior di latte mozzarella, fresh Puglia burrata and homemade dolci crafted every evening. Dine-in, takeaway or delivery.',
    heroAlt: 'Artisan Molino Pizza with fior di latte mozzarella and fresh basil',
    heroCaption: 'Made to order · Every evening from 6:30 PM',
    heroRating: '4.8 / 5 on Google',
    heroPrep: (min: number) => `Prep time ~${min} min`,
    heroLoyalty: '10th pizza free',
    ctaMenu: 'Explore the menu',
    ctaBook: 'Book a table',
    cart: 'Order',
    menuEyebrow: 'House Selection',
    searchPlaceholder: 'Search a pizza or ingredient…',
    veg: 'Vegetarian',
    add: 'Add',
    customize: 'Customize',
    composeFormula: 'Build set menu',
    openNow: 'Open tonight',
    opensAt: 'Opens at 6:30 PM',
    ordersClosedPrefix: 'Online ordering is temporarily paused. Please call',
    inCartBadge: (n: number) => `${n} in bag`,
    allergensLabel: 'Allergens:',
    checkoutBtn: (count: number, total: string) => `Checkout (${count} · ${total})`,
    addedToast: (name: string) => `${name} added`,

    // Reservation tab
    resEyebrow: 'Dining Room',
    resTitle: 'Reserve your evening.',
    resDesc: 'Prompt email confirmation as soon as our dining room team validates your table.',
    resGroups: '09 53 64 87 54 (groups > 8 guests)',
    resConfirmedTitle: 'Request received',
    resRef: 'Ref.',
    resSummary: (guests: number, date: string, time: string) =>
      `${guests} guest(s) on ${date} at ${time}.`,
    resEmailSent: (email: string) => `Confirmation sent to ${email}.`,
    resNewBtn: 'New reservation',
    resClosed: 'Online reservations are temporarily closed · 09 53 64 87 54.',
    resDate: 'Date *',
    resTime: 'Time *',
    resGuests: 'Guests *',
    resGuestUnit: (n: number) => (n === 1 ? '1 guest' : `${n} guests`),
    resName: 'Full name *',
    resNamePh: 'Your name',
    resPhone: 'Phone *',
    resEmail: 'Email (automatic confirmation)',
    resEmailPh: 'you@example.com',
    resNotes: 'Note (allergy, birthday…)',
    resNotesPh: 'Optional',
    resSending: 'Sending…',
    resSubmit: 'Confirm my request',
    resErrDefault: 'Unable to submit your reservation.',
    resErrNetwork: 'Network error. Please call 09 53 64 87 54.',

    // Events tab
    evEyebrow: 'Bespoke · Paris 17th',
    evTitle: 'Private events & large parties.',
    evDesc:
      'From 10 to 50 freshly baked pizzas for corporate evenings, birthdays or private receptions. Preferential rates on quote.',
    evSentTitle: 'Inquiry sent',
    evSentDesc: 'Our team will contact you shortly to finalize your event.',
    evNamePh: 'Name / Company *',
    evPhonePh: 'Phone *',
    evPizzasPh: 'Number of pizzas (e.g. 20)',
    evDetailsPh: 'Details (time, vegetarian options, delivery…)',
    evSubmit: 'Request a quote',

    // House & Access tab
    houseEyebrow: 'Craftsmanship',
    houseTitle: 'Origin ingredients & Italian simplicity.',
    houseDesc:
      'At 5 Rue Sauffroy, every detail matters: 48-hour slow-matured dough, DOP cheeses (gorgonzola, taleggio, aged parmesan), fresh Puglia burrata placed right out of the oven and homemade Italian desserts.',
    houseCard1Title: 'Bresaola & Burrata',
    houseCard1Desc: 'Our house signature.',
    houseCard2Title: 'Homemade Dolci',
    houseCard2Desc: 'Cocoa tiramisu & pistachio cannoli.',
    reviewsEyebrow: 'Guest Reviews',
    reviewsTitle: 'Rated 4.8 / 5 on Google',
    reviewsBtn: 'Leave a review',
    accessEyebrow: 'Address & Hours',
    accessMetro: 'Metro La Fourche (3 min) · Guy Môquet (5 min) — Line 13',
    mapTitle: 'Molino Pizza Map — 5 Rue Sauffroy, 75017 Paris',

    // Footer
    footerLegal: 'Legal Notice · Terms · GDPR',
    footerClub: 'Loyalty Club',
    footerAdmin: 'Pizzaiolo Portal',

    // Formula modal
    formulaEyebrow: 'Set Menu',
    formulaPizzas: (n: number) => `Your pizzas (${n})`,
    formulaDrinks: (n: number) => `Your drinks (${n})`,
    formulaDrinkLabel: (n: number) => `Drink #${n}`,
    formulaDessertTitle: 'Included Dolce',
    formulaNutellaIncluded: 'Nutella Pizza (26 cm) included',
    formulaCatSig: 'Signature',
    formulaCatClassic: 'Classic',
    addToCart: 'Add to order',

    // Customize modal
    customEyebrow: 'Customize',
    customRemove: 'Remove ingredients (free)',
    customWithout: 'No',
    customExtras: 'Extra toppings',
    customCooking: 'Baking & Slicing',

    // Cart drawer
    cartTitle: 'Your selection',
    cartDialogLabel: 'Order bag',
    cartEmpty: 'Your bag is empty.',
    cartBrowse: 'Browse the menu',
    cartConfirmedTitle: 'Order sent to kitchen',
    cartReceiptLabel: 'Receipt',
    cartLoyaltyCount: (n: number) => `Loyalty: ${n} / 10 pizzas`,
    cartEmailSent: (email: string) => `Receipt sent to ${email}`,
    cartTrackBtn: 'Receipt & live tracking',
    cartTelegramBtn: 'Track on Telegram',
    cartWithoutPrefix: 'Without:',
    cartUpsellTitle: 'House Suggestion',
    cartUpsellAdd: '+ Add',
    orderPickup: 'Takeaway',
    orderDelivery: 'Delivery',
    orderNamePh: 'Full name *',
    orderPhonePh: 'Phone *',
    orderEmailPh: 'Email (automatic receipt)',
    orderAddressPh: 'Delivery address (Paris 17/18/8, Clichy, Levallois) *',
    orderSlotPrefix: 'Time slot:',
    orderSlotFull: '(Full)',
    orderNotesPh: 'Kitchen instructions (optional)',
    loyaltyRedeemTitle: 'Redeem my free pizza (-€15.00)',
    loyaltyRedeemSub: (n: number) => `${n} loyalty reward(s) available`,
    loyaltyLine: 'Free pizza (Loyalty)',
    promoLabel: 'Promo code (DIRECT10)',
    promoApply: 'Apply',
    promoApplied: (code: string, pct: number) => `Code ${code} applied (-${pct}%)`,
    promoInvalid: 'Invalid promo code.',
    promoErr: 'Could not verify promo code.',
    promoDiscountLine: (code: string, pct: number) => `Discount ${code} (-${pct}%)`,
    paymentTitle: 'Payment method',
    paymentOnsite: 'Pay on pickup / delivery (Card or Cash)',
    paymentDirectTag: 'Direct',
    paymentStripeCard: 'Stripe Card',
    paymentNotActive: (provider: string) =>
      `${provider} key not yet activated: your order will be confirmed with payment on receipt.`,
    totalInclTax: 'Total (incl. VAT)',
    sendingOrder: 'Sending to kitchen…',
    payWithPaypal: (total: string) => `Pay ${total} with PayPal`,
    payWithApple: (total: string) => `Pay ${total} with  Apple Pay`,
    payWithGoogle: (total: string) => `Pay ${total} with Google Pay`,
    payWithStripe: (total: string) => `Pay ${total} by Card (Stripe)`,
    confirmOrder: 'Confirm order',
    orderErrDefault: 'Something went wrong.',
    orderErrNetwork: 'Unable to reach the server.',
  },
} as const;

function getItemAllergens(item: MenuItem): string[] {
  if (item.category === 'boissons') {
    return item.name.toLowerCase().includes('birra') ? ['Gluten'] : [];
  }
  const text = `${item.name} ${item.description}`.toLowerCase();
  const list: string[] = [];
  if (item.category !== 'desserts' || text.includes('tiramisu') || text.includes('cannoli') || text.includes('pizza')) {
    list.push('Gluten');
  }
  if (
    text.includes('mozzarella') ||
    text.includes('burrata') ||
    text.includes('crème') ||
    text.includes('fromage') ||
    text.includes('gorgonzola') ||
    text.includes('mascarpone') ||
    text.includes('ricotta') ||
    text.includes('chèvre') ||
    text.includes('nutella')
  ) {
    list.push('Lait');
  }
  if (text.includes('œuf') || text.includes('tiramisu')) list.push('Œuf');
  if (text.includes('noix') || text.includes('pistache') || text.includes('noisette') || text.includes('pesto')) {
    list.push('Fruits à coque');
  }
  return list;
}

function getParisOpenStatus(): { isOpen: boolean; closingLabel: string } {
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Paris',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);
    const weekday = parts.find((p) => p.type === 'weekday')?.value || '';
    const hour = Number(parts.find((p) => p.type === 'hour')?.value || '0');
    const minute = Number(parts.find((p) => p.type === 'minute')?.value || '0');
    const mins = hour * 60 + minute;
    const isLateNight = ['Thu', 'Fri', 'Sat'].includes(weekday);
    const isOpen = mins >= 18 * 60 + 30 || (isLateNight && mins <= 30);
    return { isOpen, closingLabel: isLateNight ? '00h30' : '23h30' };
  } catch {
    return { isOpen: false, closingLabel: '23h30' };
  }
}

const GOOGLE_REVIEWS: Record<Lang, Array<{ author: string; rating: number; text: string }>> = {
  fr: [
    {
      author: 'Camille D.',
      rating: 5,
      text: 'La meilleure pizzeria du quartier La Fourche. Une Bresaola Burrata remarquable, une pâte aérienne et un tiramisu maison d’une grande finesse.',
    },
    {
      author: 'Thomas M.',
      rating: 5,
      text: 'Accueil chaleureux, cuisson maîtrisée et ingrédients d’une fraîcheur exemplaire. La Honey Pepperoni et les cannoli pistache sont incontournables.',
    },
    {
      author: 'Sofia B.',
      rating: 5,
      text: 'Un véritable goût d’Italie Rue Sauffroy. Mention particulière pour la Quatre Fromages DOP et la burrata crémeuse des Pouilles.',
    },
  ],
  en: [
    {
      author: 'Camille D.',
      rating: 5,
      text: 'The best pizzeria in the La Fourche neighborhood. Remarkable Bresaola Burrata, airy crust and an exquisitely delicate homemade tiramisu.',
    },
    {
      author: 'Thomas M.',
      rating: 5,
      text: 'Warm welcome, masterfully baked dough and exceptionally fresh ingredients. The Honey Pepperoni and pistachio cannoli are unmissable.',
    },
    {
      author: 'Sofia B.',
      rating: 5,
      text: 'A true taste of Italy on Rue Sauffroy. Special mention for the Four Cheeses DOP and the creamy Puglia burrata.',
    },
  ],
};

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
  paypalEnabled = false,
  telegramBotUsername = '',
  initialCustomer = null,
  availableRewards = 0,
}: StorefrontClientProps) {
  const [lang, setLang] = useLang();
  const t = COPY[lang];
  const formatPrice = (v: number) => formatCurrency(v, lang);
  const [activeTab, setActiveTab] = useState<ClientTab>('carte');
  const [selectedCategory, setSelectedCategory] = useState<'all' | MenuCategory>('all');
  const [vegOnly, setVegOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cartToast, setCartToast] = useState('');
  const [fullSlots, setFullSlots] = useState<string[]>([]);
  const [redeemLoyalty, setRedeemLoyalty] = useState(false);
  const [openStatus, setOpenStatus] = useState<{ isOpen: boolean; closingLabel: string }>({
    isOpen: false,
    closingLabel: '23h30',
  });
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
  const [paymentMethod, setPaymentMethod] = useState<
    'onsite' | 'stripe' | 'apple_pay' | 'google_pay' | 'paypal'
  >('onsite');

  useEffect(() => {
    setOpenStatus(getParisOpenStatus());
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const p = params.get('promo');
      if (p) setPromoInput(p.toUpperCase());

      if (params.get('reorder') === '1') {
        try {
          const raw = sessionStorage.getItem('molino_reorder_items');
          if (raw) {
            const parsed = JSON.parse(raw) as Array<{ name: string; quantity: number }>;
            sessionStorage.removeItem('molino_reorder_items');
            const restored: CartLine[] = [];
            for (const entry of parsed) {
              const found = initialMenu.find(
                (m) => m.name.toLowerCase() === entry.name.toLowerCase()
              );
              if (found) {
                restored.push({
                  key: `${found.id}|||Normale`,
                  item: found,
                  quantity: Math.max(1, entry.quantity || 1),
                  extras: [],
                  removed: [],
                  cooking: 'Normale',
                });
              }
            }
            if (restored.length > 0) {
              setCartLines(restored);
              setCartOpen(true);
            }
          }
        } catch {
          // ignore
        }
      }
    }
  }, [initialMenu]);

  useEffect(() => {
    if (!cartOpen) return;
    void fetch('/api/slots')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.fullSlots) setFullSlots(d.fullSlots);
      })
      .catch(() => {});
  }, [cartOpen]);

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
    const q = searchQuery.trim().toLowerCase();
    return initialMenu.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (vegOnly && !item.vegetarian) return false;
      if (q) {
        const matchFr =
          item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q);
        const matchEn =
          translateMenuName(item.name, 'en').toLowerCase().includes(q) ||
          translateMenuDesc(item, 'en').toLowerCase().includes(q);
        if (!matchFr && !matchEn) return false;
      }
      return true;
    });
  }, [initialMenu, selectedCategory, vegOnly, searchQuery]);

  const cartCount = useMemo(() => cartLines.reduce((sum, l) => sum + l.quantity, 0), [cartLines]);

  const cartTotal = useMemo(
    () =>
      cartLines.reduce((sum, l) => {
        const extrasPrice = l.extras.reduce((s, e) => s + e.price, 0);
        return sum + (l.item.price + extrasPrice) * l.quantity;
      }, 0),
    [cartLines]
  );

  const loyaltyDiscount = redeemLoyalty && availableRewards > 0 ? Math.min(cartTotal, 15) : 0;
  const promoDiscount = !redeemLoyalty && appliedPromo ? (cartTotal * appliedPromo.percent) / 100 : 0;
  const finalTotal = Math.max(0, Number((cartTotal - loyaltyDiscount - promoDiscount).toFixed(2)));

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
    setCartToast(t.addedToast(translateMenuName(item.name, lang)));
    setTimeout(() => setCartToast(''), 2200);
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
        setPromoMsg(t.promoApplied(data.promo.code, data.promo.discount_percent));
      } else {
        setAppliedPromo(null);
        setPromoMsg(lang === 'en' ? t.promoInvalid : data.error || t.promoInvalid);
      }
    } catch {
      setPromoMsg(t.promoErr);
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
          promo_code: redeemLoyalty ? '' : appliedPromo?.code || '',
          redeem_loyalty: redeemLoyalty,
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
        setOrderError(data.error || t.orderErrDefault);
      } else {
        if (
          ['stripe', 'apple_pay', 'google_pay'].includes(paymentMethod) &&
          stripeEnabled &&
          data.order?.order_code
        ) {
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
        if (paymentMethod === 'paypal' && paypalEnabled && data.order?.order_code) {
          const ppRes = await fetch('/api/paypal/checkout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ order_code: data.order.order_code }),
          });
          const ppData = await ppRes.json();
          if (ppRes.ok && ppData.url) {
            window.location.href = ppData.url;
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
      setOrderError(t.orderErrNetwork);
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
        setResError(data.error || t.resErrDefault);
      } else {
        setConfirmedRes(data.reservation);
      }
    } catch {
      setResError(t.resErrNetwork);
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
    <div className="min-h-dvh bg-[#fbf9f6] text-[#171412]">
      {/* Refined Top Ribbon */}
      {settings.banner_message && (
        <div className="border-b border-white/10 bg-[#110f0d] px-4 py-2 text-center text-[11px] font-medium uppercase tracking-[0.22em] text-[#d5b98b]">
          {translateBanner(settings.banner_message, lang)}
        </div>
      )}

      {/* Luxury Minimalist Header */}
      <header className="sticky top-0 z-40 border-b border-[#e7e1d8] bg-[#fbf9f6]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <a href="#" className="flex items-center gap-3.5">
            <MolinoLogo size={38} />
            <div>
              <span className="font-editorial block text-2xl font-medium leading-none tracking-wide text-[#141210]">
                MOLINO
              </span>
              <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.28em] text-[#7a7066]">
                {t.brandSubtitle}
              </span>
            </div>
          </a>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
              className="min-h-[40px] cursor-pointer border border-[#e7e1d8] bg-white px-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5a514a] hover:border-[#141210] hover:text-[#141210]"
              aria-label={t.switchLangLabel}
            >
              {lang === 'fr' ? 'EN' : 'FR'}
            </button>

            <a
              href="tel:0953648754"
              className="hidden items-center gap-2 border-r border-[#e7e1d8] pr-4 text-xs font-medium tracking-wider text-[#5a514a] transition-colors hover:text-[#141210] md:inline-flex"
            >
              <Phone className="h-3.5 w-3.5 text-[#9a743b]" />
              <span className="tabular-nums">09 53 64 87 54</span>
            </a>

            <Link
              href="/compte"
              className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#dfd8ce] bg-white px-3.5 text-xs font-medium uppercase tracking-[0.14em] text-[#171412] transition-colors hover:border-[#141210]"
            >
              <User className="h-3.5 w-3.5 text-[#9a743b]" />
              <span>{initialCustomer ? initialCustomer.name.split(' ')[0] : 'Club'}</span>
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative inline-flex min-h-[40px] cursor-pointer items-center gap-2 bg-[#141210] px-4 text-xs font-medium uppercase tracking-[0.14em] text-[#fbf9f6] transition-colors hover:bg-[#9a743b]"
              aria-label="Ouvrir le panier"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.cart}</span>
              {cartCount > 0 && (
                <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center bg-[#9a743b] px-1.5 text-[11px] font-semibold tabular-nums text-white">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Haute-Couture Sober Hero */}
      <section className="relative bg-[#110f0d] text-[#fbf9f6]">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-12 md:py-24">
          <div className="md:col-span-6">
            <div className="mb-6 flex flex-wrap items-center gap-3 text-[11px] font-medium uppercase tracking-[0.26em] text-[#c9ab78]">
              <span className="h-px w-8 bg-[#9a743b]" />
              <span>5 Rue Sauffroy · Paris XVII</span>
              <span className="inline-flex items-center gap-1.5 border border-white/15 px-2.5 py-0.5 text-[10px] tracking-[0.16em] text-[#fbf9f6]">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    openStatus.isOpen ? 'bg-emerald-400' : 'bg-[#c9ab78]'
                  }`}
                />
                {openStatus.isOpen ? `${t.openNow} · ${openStatus.closingLabel}` : t.opensAt}
              </span>
            </div>

            <h1 className="font-editorial text-4xl font-normal leading-[1.08] tracking-tight text-[#fbf9f6] sm:text-5xl lg:text-[58px]">
              {t.heroTitle1}{' '}
              <span className="italic text-[#d5b98b]">{t.heroTitle2}</span>
            </h1>

            <p className="mt-6 max-w-md text-sm font-light leading-relaxed tracking-wide text-[#bfb6ad] sm:text-base">
              {t.heroDesc}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => goToTab('carte')}
                className="inline-flex min-h-[48px] cursor-pointer items-center gap-3 bg-[#fbf9f6] px-7 text-xs font-semibold uppercase tracking-[0.18em] text-[#141210] transition-colors duration-200 hover:bg-[#d5b98b]"
              >
                <span>{t.ctaMenu}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => goToTab('reserver')}
                className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 border border-white/25 px-7 text-xs font-medium uppercase tracking-[0.18em] text-[#fbf9f6] transition-colors duration-200 hover:border-[#d5b98b] hover:text-[#d5b98b]"
              >
                <span>{t.ctaBook}</span>
              </button>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-6 text-[11px] uppercase tracking-[0.16em] text-[#9c9288]">
              <span className="inline-flex items-center gap-1.5">
                <Star className="h-3 w-3 fill-[#c9ab78] text-[#c9ab78]" /> {t.heroRating}
              </span>
              <span>{t.heroPrep(settings.prep_time_minutes)}</span>
              <span>{t.heroLoyalty}</span>
            </div>
          </div>

          <div className="md:col-span-6">
            <div className="relative border border-white/10 bg-[#1a1613] p-2.5">
              <div className="aspect-[16/11] w-full overflow-hidden">
                <img
                  src="/images/hero-pizza.jpg"
                  alt={t.heroAlt}
                  className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                />
              </div>
              <div className="mt-2.5 flex items-center justify-between px-1 text-[10px] uppercase tracking-[0.22em] text-[#a79c91]">
                <span>{t.heroCaption}</span>
                <span className="text-[#d5b98b]">La Fourche · Guy Môquet</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Architectural Underline Tabs */}
      <div
        ref={contentRef}
        className="sticky top-[68px] z-30 border-b border-[#e7e1d8] bg-[#fbf9f6]/96 backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-6xl items-center gap-8 overflow-x-auto px-4 sm:px-6">
          {(['carte', 'reserver', 'evenements', 'maison'] as ClientTab[]).map((tabKey) => {
            const active = activeTab === tabKey;
            return (
              <button
                key={tabKey}
                type="button"
                onClick={() => setActiveTab(tabKey)}
                className={`relative min-h-[54px] shrink-0 cursor-pointer py-4 text-xs font-medium uppercase tracking-[0.2em] transition-colors ${
                  active ? 'text-[#141210]' : 'text-[#837970] hover:text-[#141210]'
                }`}
              >
                {t.tabs[tabKey]}
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#9a743b]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
        {/* TAB 1: LA CARTE */}
        {activeTab === 'carte' && (
          <section id="carte" className="anim-fade-up">
            <div className="flex flex-col justify-between gap-6 border-b border-[#e7e1d8] pb-8 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#9a743b]">
                  {t.menuEyebrow}
                </p>
                <h2 className="font-editorial mt-2 text-4xl font-normal text-[#141210] sm:text-5xl">
                  {t.tabs.carte}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#837970]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.searchPlaceholder}
                    className="min-h-[40px] w-56 border border-[#dfd8ce] bg-white pr-3 pl-9 text-xs outline-none focus:border-[#141210]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setVegOnly((v) => !v)}
                  className={`inline-flex min-h-[40px] w-fit cursor-pointer items-center gap-2 border px-4 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${
                    vegOnly
                      ? 'border-[#2f4838] bg-[#2f4838] text-white'
                      : 'border-[#dfd8ce] bg-white text-[#4f4740] hover:border-[#141210]'
                  }`}
                >
                  <Leaf className="h-3.5 w-3.5" /> {t.veg}
                </button>
              </div>
            </div>

            {/* Category Filters */}
            <div className="mt-7 flex flex-wrap gap-2">
              {(['all', 'formules', 'signatures', 'classiques', 'desserts', 'boissons'] as Array<'all' | MenuCategory>).map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`min-h-[38px] cursor-pointer border px-4 text-[11px] font-medium uppercase tracking-[0.16em] transition-colors ${
                      active
                        ? 'border-[#141210] bg-[#141210] text-[#fbf9f6]'
                        : 'border-[#e7e1d8] bg-white text-[#665e57] hover:border-[#141210] hover:text-[#141210]'
                    }`}
                  >
                    {t.cats[cat]}
                  </button>
                );
              })}
            </div>

            {!settings.orders_enabled && (
              <div className="mt-8 border border-[#9a743b]/40 bg-white px-5 py-4 text-sm text-[#5a4a36]">
                {t.ordersClosedPrefix}{' '}
                <strong className="text-[#141210]">09 53 64 87 54</strong>.
              </div>
            )}

            {/* Gallery Menu Grid */}
            <div className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {filteredMenu.map((item) => {
                const qtyInCart = itemQuantitiesById.get(item.id) || 0;
                const isPizza = item.category === 'signatures' || item.category === 'classiques';
                return (
                  <article
                    key={item.id}
                    className="group flex flex-col border border-[#e7e1d8] bg-white transition-all duration-300 hover:border-[#cbbba3]"
                  >
                    {item.image_url && (
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#181512]">
                        <img
                          src={item.image_url}
                          alt={translateMenuName(item.name, lang)}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                        />
                        {qtyInCart > 0 && (
                          <span className="absolute top-3 right-3 bg-[#141210]/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] tabular-nums text-[#d5b98b]">
                            {t.inCartBadge(qtyInCart)}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <div className="flex items-baseline justify-between gap-4">
                          <h3 className="font-editorial text-2xl font-medium leading-snug text-[#141210]">
                            {translateMenuName(item.name, lang)}
                          </h3>
                          <span className="shrink-0 text-sm font-medium tabular-nums text-[#9a743b]">
                            {formatPrice(item.price)}
                          </span>
                        </div>

                        {(item.badge || item.vegetarian === 1) && (
                          <div className="mt-2 flex flex-wrap gap-2 text-[10px] font-medium uppercase tracking-[0.16em]">
                            {item.badge && (
                              <span className="text-[#9a743b]">{translateBadge(item.badge, lang)}</span>
                            )}
                            {item.badge && item.vegetarian === 1 && (
                              <span className="text-[#d5cdc3]">·</span>
                            )}
                            {item.vegetarian === 1 && (
                              <span className="text-[#2f4838]">{t.veg}</span>
                            )}
                          </div>
                        )}

                        <p className="mt-3 text-xs font-light leading-relaxed text-[#665e57]">
                          {translateMenuDesc(item, lang)}
                        </p>

                        {getItemAllergens(item).length > 0 && (
                          <p className="mt-2.5 text-[10px] uppercase tracking-[0.14em] text-[#9b9187]">
                            {t.allergensLabel}{' '}
                            {getItemAllergens(item)
                              .map((a) => translateAllergen(a, lang))
                              .join(' · ')}
                          </p>
                        )}
                      </div>

                      {settings.orders_enabled && (
                        <div className="mt-6 flex items-center justify-end gap-2 border-t border-[#f0ebe3] pt-4">
                          {item.category === 'formules' ? (
                            <button
                              type="button"
                              onClick={() => openFormulaModal(item)}
                              className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 bg-[#141210] px-4 text-[11px] font-medium uppercase tracking-[0.16em] text-[#fbf9f6] transition-colors hover:bg-[#9a743b]"
                            >
                              <SlidersHorizontal className="h-3.5 w-3.5" />
                              <span>{t.composeFormula}</span>
                            </button>
                          ) : (
                            <>
                              {isPizza && (
                                <button
                                  type="button"
                                  onClick={() => openCustomizeModal(item)}
                                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 border border-[#dfd8ce] px-3.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[#4f4740] transition-colors hover:border-[#141210] hover:text-[#141210]"
                                >
                                  <span>{t.customize}</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => addLineToCart(item)}
                                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 bg-[#141210] px-4 text-[11px] font-medium uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#9a743b]"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                <span>{t.add}</span>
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
              <div className="mt-12 flex justify-center">
                <button
                  type="button"
                  onClick={() => setCartOpen(true)}
                  className="inline-flex min-h-[50px] cursor-pointer items-center gap-3 bg-[#141210] px-8 text-xs font-semibold uppercase tracking-[0.18em] text-[#fbf9f6] transition-colors hover:bg-[#9a743b]"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>{t.checkoutBtn(cartCount, formatPrice(cartTotal))}</span>
                </button>
              </div>
            )}
          </section>
        )}

        {/* TAB 2: RÉSERVER UNE TABLE */}
        {activeTab === 'reserver' && (
          <section className="mx-auto max-w-4xl">
            <div className="grid gap-10 border border-[#e7e1d8] bg-white p-8 sm:p-12 lg:grid-cols-12">
              <div className="flex flex-col justify-between lg:col-span-5">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#9a743b]">
                    {t.resEyebrow}
                  </p>
                  <h2 className="font-editorial mt-2 text-4xl font-normal text-[#141210]">
                    {t.resTitle}
                  </h2>
                  <p className="mt-4 text-sm font-light leading-relaxed text-[#665e57]">
                    {t.resDesc}
                  </p>
                </div>

                <div className="mt-8 space-y-3 border-t border-[#efe9e0] pt-6 text-xs text-[#5a514a]">
                  <p className="flex items-start gap-2.5">
                    <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9a743b]" />
                    <span>{translateHoursSummary(settings.hours_summary, lang)}</span>
                  </p>
                  <p className="flex items-center gap-2.5">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-[#9a743b]" />
                    <a href="tel:0953648754" className="font-medium text-[#141210]">
                      {t.resGroups}
                    </a>
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7">
                {confirmedRes ? (
                  <div className="flex h-full flex-col items-center justify-center border border-[#2f4838]/30 bg-[#f6f9f6] p-8 text-center">
                    <CheckCircle2 className="h-10 w-10 text-[#2f4838]" />
                    <h3 className="font-editorial mt-4 text-3xl font-medium text-[#141210]">
                      {t.resConfirmedTitle}
                    </h3>
                    <p className="mt-2 text-sm text-[#4f4740]">
                      {t.resRef} <strong className="font-mono">{confirmedRes.reservation_code}</strong> ·{' '}
                      {t.resSummary(confirmedRes.guests, confirmedRes.date, confirmedRes.time)}
                    </p>
                    {confirmedRes.customer_email && (
                      <p className="mt-2 text-xs text-[#2f4838]">
                        {t.resEmailSent(confirmedRes.customer_email)}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => setConfirmedRes(null)}
                      className="mt-6 cursor-pointer border border-[#141210] px-6 py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] hover:bg-[#141210] hover:text-white"
                    >
                      {t.resNewBtn}
                    </button>
                  </div>
                ) : !settings.reservations_enabled ? (
                  <div className="flex h-full items-center justify-center bg-[#fbf9f6] p-8 text-center text-sm text-[#665e57]">
                    {t.resClosed}
                  </div>
                ) : (
                  <form onSubmit={submitReservation} className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.16em] text-[#665e57]">
                        {t.resDate}
                      </label>
                      <input
                        type="date"
                        required
                        min={getTodayIso()}
                        value={resForm.date}
                        onChange={(e) => setResForm({ ...resForm, date: e.target.value })}
                        className="min-h-[44px] w-full border border-[#e3dcd2] bg-[#fbf9f6] px-3.5 text-sm outline-none focus:border-[#141210] focus:bg-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.16em] text-[#665e57]">
                          {t.resTime}
                        </label>
                        <select
                          value={resForm.time}
                          onChange={(e) => setResForm({ ...resForm, time: e.target.value })}
                          className="min-h-[44px] w-full border border-[#e3dcd2] bg-[#fbf9f6] px-3 text-sm outline-none focus:border-[#141210] focus:bg-white"
                        >
                          {TIME_SLOTS_RES.map((slot) => (
                            <option key={slot} value={slot}>
                              {slot}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.16em] text-[#665e57]">
                          {t.resGuests}
                        </label>
                        <select
                          value={resForm.guests}
                          onChange={(e) => setResForm({ ...resForm, guests: Number(e.target.value) })}
                          className="min-h-[44px] w-full border border-[#e3dcd2] bg-[#fbf9f6] px-3 text-sm outline-none focus:border-[#141210] focus:bg-white"
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12].map((n) => (
                            <option key={n} value={n}>
                              {t.resGuestUnit(n)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.16em] text-[#665e57]">
                        {t.resName}
                      </label>
                      <input
                        type="text"
                        required
                        placeholder={t.resNamePh}
                        value={resForm.customer_name}
                        onChange={(e) => setResForm({ ...resForm, customer_name: e.target.value })}
                        className="min-h-[44px] w-full border border-[#e3dcd2] bg-[#fbf9f6] px-3.5 text-sm outline-none focus:border-[#141210] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.16em] text-[#665e57]">
                        {t.resPhone}
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="06 12 34 56 78"
                        value={resForm.customer_phone}
                        onChange={(e) => setResForm({ ...resForm, customer_phone: e.target.value })}
                        className="min-h-[44px] w-full border border-[#e3dcd2] bg-[#fbf9f6] px-3.5 text-sm outline-none focus:border-[#141210] focus:bg-white"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.16em] text-[#665e57]">
                        {t.resEmail}
                      </label>
                      <input
                        type="email"
                        placeholder={t.resEmailPh}
                        value={resForm.customer_email}
                        onChange={(e) => setResForm({ ...resForm, customer_email: e.target.value })}
                        className="min-h-[44px] w-full border border-[#e3dcd2] bg-[#fbf9f6] px-3.5 text-sm outline-none focus:border-[#141210] focus:bg-white"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.16em] text-[#665e57]">
                        {t.resNotes}
                      </label>
                      <input
                        type="text"
                        placeholder={t.resNotesPh}
                        value={resForm.notes}
                        onChange={(e) => setResForm({ ...resForm, notes: e.target.value })}
                        className="min-h-[44px] w-full border border-[#e3dcd2] bg-[#fbf9f6] px-3.5 text-sm outline-none focus:border-[#141210] focus:bg-white"
                      />
                    </div>

                    {resError && (
                      <p className="text-xs font-medium text-rose-700 sm:col-span-2">{resError}</p>
                    )}

                    <div className="pt-2 sm:col-span-2">
                      <button
                        type="submit"
                        disabled={resLoading}
                        className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 bg-[#141210] px-6 text-xs font-semibold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[#9a743b] disabled:opacity-50"
                      >
                        <Users className="h-4 w-4" />
                        <span>{resLoading ? t.resSending : t.resSubmit}</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: ÉVÉNEMENTS */}
        {activeTab === 'evenements' && (
          <section className="mx-auto max-w-4xl">
            <div className="grid items-center gap-10 border border-[#e7e1d8] bg-white p-8 sm:p-12 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#9a743b]">
                  {t.evEyebrow}
                </p>
                <h2 className="font-editorial mt-2 text-4xl font-normal text-[#141210]">
                  {t.evTitle}
                </h2>
                <p className="mt-4 text-sm font-light leading-relaxed text-[#665e57]">
                  {t.evDesc}
                </p>
              </div>
              <div className="lg:col-span-7">
                {eventSent ? (
                  <div className="border border-[#2f4838]/30 bg-[#f6f9f6] p-8 text-center">
                    <CheckCircle2 className="mx-auto h-10 w-10 text-[#2f4838]" />
                    <p className="font-editorial mt-3 text-3xl font-medium text-[#141210]">
                      {t.evSentTitle}
                    </p>
                    <p className="mt-2 text-sm text-[#5a514a]">{t.evSentDesc}</p>
                  </div>
                ) : (
                  <form onSubmit={submitEventRequest} className="grid gap-4 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      placeholder={t.evNamePh}
                      value={eventForm.name}
                      onChange={(e) => setEventForm({ ...eventForm, name: e.target.value })}
                      className="min-h-[44px] border border-[#e3dcd2] bg-[#fbf9f6] px-3.5 text-sm outline-none focus:border-[#141210] focus:bg-white"
                    />
                    <input
                      type="tel"
                      required
                      placeholder={t.evPhonePh}
                      value={eventForm.phone}
                      onChange={(e) => setEventForm({ ...eventForm, phone: e.target.value })}
                      className="min-h-[44px] border border-[#e3dcd2] bg-[#fbf9f6] px-3.5 text-sm outline-none focus:border-[#141210] focus:bg-white"
                    />
                    <input
                      type="date"
                      required
                      min={getTodayIso()}
                      value={eventForm.date}
                      onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
                      className="min-h-[44px] border border-[#e3dcd2] bg-[#fbf9f6] px-3.5 text-sm outline-none focus:border-[#141210] focus:bg-white"
                    />
                    <input
                      type="number"
                      min={10}
                      max={100}
                      required
                      placeholder={t.evPizzasPh}
                      value={eventForm.pizzas}
                      onChange={(e) => setEventForm({ ...eventForm, pizzas: Number(e.target.value) })}
                      className="min-h-[44px] border border-[#e3dcd2] bg-[#fbf9f6] px-3.5 text-sm outline-none focus:border-[#141210] focus:bg-white"
                    />
                    <input
                      type="text"
                      placeholder={t.evDetailsPh}
                      value={eventForm.details}
                      onChange={(e) => setEventForm({ ...eventForm, details: e.target.value })}
                      className="min-h-[44px] border border-[#e3dcd2] bg-[#fbf9f6] px-3.5 text-sm outline-none focus:border-[#141210] focus:bg-white sm:col-span-2"
                    />
                    <button
                      type="submit"
                      disabled={eventLoading}
                      className="min-h-[48px] cursor-pointer bg-[#141210] px-6 text-xs font-semibold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[#9a743b] sm:col-span-2"
                    >
                      {eventLoading ? t.resSending : t.evSubmit}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </section>
        )}

        {/* TAB 4: LA MAISON & ACCÈS */}
        {activeTab === 'maison' && (
          <section className="space-y-16">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#9a743b]">
                  {t.houseEyebrow}
                </p>
                <h2 className="font-editorial mt-2 text-4xl font-normal text-[#141210]">
                  {t.houseTitle}
                </h2>
                <p className="mt-4 text-sm font-light leading-relaxed text-[#665e57]">
                  {t.houseDesc}
                </p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
                <div className="border border-[#e7e1d8] bg-white p-2.5">
                  <img
                    src="/images/signature-burrata.jpg"
                    alt="Pizza Bresaola Burrata Molino Pizza"
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <div className="px-2 pt-3 pb-1">
                    <p className="font-editorial text-xl font-medium">{t.houseCard1Title}</p>
                    <p className="text-xs font-light text-[#665e57]">{t.houseCard1Desc}</p>
                  </div>
                </div>
                <div className="border border-[#e7e1d8] bg-white p-2.5">
                  <img
                    src="/images/desserts-molino.jpg"
                    alt="Tiramisu & Sicilian Cannoli"
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <div className="px-2 pt-3 pb-1">
                    <p className="font-editorial text-xl font-medium">{t.houseCard2Title}</p>
                    <p className="text-xs font-light text-[#665e57]">{t.houseCard2Desc}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Editorial Reviews */}
            <div className="border-t border-[#e7e1d8] pt-14">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#9a743b]">
                    {t.reviewsEyebrow}
                  </p>
                  <h3 className="font-editorial mt-1.5 text-3xl font-normal text-[#141210]">
                    {t.reviewsTitle}
                  </h3>
                </div>
                <a
                  href="https://share.google/yWuRNohwdvT7Nj1nX"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-[#dfd8ce] bg-white px-4 py-2 text-[11px] font-medium uppercase tracking-[0.16em] hover:border-[#141210]"
                >
                  <Star className="h-3.5 w-3.5 fill-[#9a743b] text-[#9a743b]" /> {t.reviewsBtn}
                </a>
              </div>
              <div className="mt-8 grid gap-6 md:grid-cols-3">
                {GOOGLE_REVIEWS[lang].map((rev, idx) => (
                  <article
                    key={idx}
                    className="flex flex-col justify-between border border-[#e7e1d8] bg-white p-6"
                  >
                    <p className="text-sm font-light leading-relaxed text-[#4f4740]">
                      {lang === 'en' ? `“${rev.text}”` : `« ${rev.text} »`}
                    </p>
                    <div className="mt-6 flex items-center justify-between border-t border-[#f0ebe3] pt-3 text-xs">
                      <span className="font-medium text-[#141210]">{rev.author}</span>
                      <span className="text-[10px] uppercase tracking-[0.16em] text-[#9a743b]">
                        ★★★★★
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Map & Practical Info */}
            <div className="grid gap-8 border border-[#e7e1d8] bg-white p-8 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-5">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#9a743b]">
                    {t.accessEyebrow}
                  </p>
                  <h3 className="font-editorial mt-1.5 text-3xl font-normal text-[#141210]">
                    5 Rue Sauffroy, Paris XVII
                  </h3>
                </div>
                <div className="space-y-3 text-sm font-light text-[#4f4740]">
                  <p className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#9a743b]" />
                    <span>{t.accessMetro}</span>
                  </p>
                  <p className="flex items-start gap-2.5">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#9a743b]" />
                    <span>{translateHoursSummary(settings.hours_summary, lang)}</span>
                  </p>
                  <p className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 shrink-0 text-[#9a743b]" />
                    <a href="tel:0953648754" className="font-medium text-[#141210]">
                      09 53 64 87 54
                    </a>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <a
                    href="https://share.google/yWuRNohwdvT7Nj1nX"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 border border-[#e3dcd2] px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.14em] hover:border-[#141210]"
                  >
                    Google Maps <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href="https://www.ubereats.com/fr/store/molino-pizza-paris-17/OwSXkcTXVMKSIXm7zh0RdQ"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 border border-[#e3dcd2] px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.14em] hover:border-[#141210]"
                  >
                    Uber Eats <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href="https://deliveroo.fr/fr/menu/paris/guy-moquet/pizza-saveur"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 border border-[#e3dcd2] px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.14em] hover:border-[#141210]"
                  >
                    Deliveroo <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
              <div className="overflow-hidden border border-[#e7e1d8] lg:col-span-7">
                <iframe
                  title={t.mapTitle}
                  src="https://www.google.com/maps?q=5+Rue+Sauffroy,+75017+Paris&output=embed"
                  className="h-[300px] w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Sober Luxury Footer */}
      <footer className="border-t border-[#e7e1d8] bg-[#110f0d] pt-12 pb-24 text-[#a79c91] sm:pb-12">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 text-xs sm:flex-row sm:px-6">
          <div className="flex items-center gap-3.5">
            <MolinoLogo size={32} />
            <div>
              <p className="font-editorial text-lg tracking-wider text-[#fbf9f6]">MOLINO PIZZA</p>
              <p className="text-[11px] font-light">5 Rue Sauffroy, 75017 Paris · 09 53 64 87 54</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6 text-[11px] uppercase tracking-[0.14em]">
            <Link href="/mentions-legales" className="transition-colors hover:text-[#fbf9f6]">
              {t.footerLegal}
            </Link>
            <Link href="/compte" className="transition-colors hover:text-[#fbf9f6]">
              {t.footerClub}
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 border border-white/15 px-3.5 py-1.5 text-[#d5b98b] transition-colors hover:border-[#d5b98b]"
            >
              <ChefHat className="h-3.5 w-3.5" /> {t.footerAdmin}
            </Link>
          </div>
        </div>
      </footer>

      {/* Formula Configurator Modal */}
      {formulaItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Composer ${formulaItem.name}`}
            className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden border border-[#e7e1d8] bg-[#fbf9f6] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#e7e1d8] px-6 py-5">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#9a743b]">
                  {t.formulaEyebrow}
                </p>
                <h2 className="font-editorial mt-0.5 text-2xl font-medium text-[#141210]">
                  {translateMenuName(formulaItem.name, lang)}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setFormulaItem(null)}
                className="flex h-10 w-10 cursor-pointer items-center justify-center border border-[#e3dcd2] hover:border-[#141210]"
                aria-label={t.closeLabel}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
              <div className="space-y-3">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#665e57]">
                  {t.formulaPizzas(formulaPizzas.length)}
                </h3>
                {formulaPizzas.map((selected, idx) => (
                  <div key={idx}>
                    <label className="mb-1 block text-xs text-[#665e57]">Pizza #{idx + 1}</label>
                    <select
                      value={selected}
                      onChange={(e) => {
                        const next = [...formulaPizzas];
                        next[idx] = e.target.value;
                        setFormulaPizzas(next);
                      }}
                      className="min-h-[44px] w-full border border-[#e3dcd2] bg-white px-3.5 text-sm outline-none focus:border-[#141210]"
                    >
                      {availablePizzas.map((p) => (
                        <option key={p.id} value={p.name}>
                          {translateMenuName(p.name, lang)} (
                          {p.category === 'signatures' ? t.formulaCatSig : t.formulaCatClassic})
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#665e57]">
                  {t.formulaDrinks(formulaDrinks.length)}
                </h3>
                {formulaDrinks.map((selected, idx) => (
                  <div key={idx}>
                    <label className="mb-1 block text-xs text-[#665e57]">
                      {t.formulaDrinkLabel(idx + 1)}
                    </label>
                    <select
                      value={selected}
                      onChange={(e) => {
                        const next = [...formulaDrinks];
                        next[idx] = e.target.value;
                        setFormulaDrinks(next);
                      }}
                      className="min-h-[44px] w-full border border-[#e3dcd2] bg-white px-3.5 text-sm outline-none focus:border-[#141210]"
                    >
                      {availableDrinks.map((d) => (
                        <option key={d.id} value={d.name}>
                          {translateMenuName(d.name, lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#665e57]">
                  {t.formulaDessertTitle}
                </h3>
                {getFormulaSpec(formulaItem).hasDessertChoice ? (
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                    {['Tiramisu Cacao Maison', 'Cannoli Siciliens (×3)'].map((des) => (
                      <button
                        key={des}
                        type="button"
                        onClick={() => setFormulaDessert(des)}
                        className={`min-h-[44px] cursor-pointer border px-3 text-xs font-medium transition-colors ${
                          formulaDessert === des
                            ? 'border-[#141210] bg-[#141210] text-white'
                            : 'border-[#e3dcd2] bg-white text-[#4f4740]'
                        }`}
                      >
                        {lang === 'en'
                          ? des.includes('Tiramisu')
                            ? 'Homemade Cocoa Tiramisu'
                            : 'Sicilian Cannoli (×3)'
                          : des}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 border border-[#e7e1d8] bg-white px-3.5 py-3 text-sm font-medium">
                    {t.formulaNutellaIncluded}
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-[#e7e1d8] bg-white px-6 py-4">
              <button
                type="button"
                onClick={confirmFormula}
                className="flex min-h-[48px] w-full cursor-pointer items-center justify-between bg-[#141210] px-6 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-[#9a743b]"
              >
                <span>{t.addToCart}</span>
                <span className="tabular-nums">{formatPrice(formulaItem.price)}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pizza Customization Modal */}
      {customizingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${t.customize} ${translateMenuName(customizingItem.name, lang)}`}
            className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden border border-[#e7e1d8] bg-[#fbf9f6] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#e7e1d8] px-6 py-5">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#9a743b]">
                  {t.customEyebrow}
                </p>
                <h2 className="font-editorial mt-0.5 text-2xl font-medium text-[#141210]">
                  {translateMenuName(customizingItem.name, lang)}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCustomizingItem(null)}
                className="flex h-10 w-10 cursor-pointer items-center justify-center border border-[#e3dcd2] hover:border-[#141210]"
                aria-label={t.closeLabel}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
              {customizingItem.ingredients && customizingItem.ingredients.trim().length > 0 && (
                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#665e57]">
                    {t.customRemove}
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
                            className={`cursor-pointer border px-3 py-1.5 text-xs transition-colors ${
                              checked
                                ? 'border-[#141210] bg-[#141210] text-white line-through'
                                : 'border-[#e3dcd2] bg-white text-[#4f4740] hover:border-[#141210]'
                            }`}
                          >
                            {t.customWithout} {translateIngredient(ing, lang)}
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#665e57]">
                  {t.customExtras}
                </h3>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {toppings.map((top) => {
                    const checked = selectedExtraIds.includes(top.id);
                    return (
                      <button
                        key={top.id}
                        type="button"
                        onClick={() =>
                          setSelectedExtraIds((prev) =>
                            checked ? prev.filter((x) => x !== top.id) : [...prev, top.id]
                          )
                        }
                        className={`flex cursor-pointer items-center justify-between border px-3.5 py-2.5 text-left text-xs transition-colors ${
                          checked
                            ? 'border-[#141210] bg-[#141210] text-white'
                            : 'border-[#e7e1d8] bg-white text-[#3f352f] hover:border-[#9a743b]'
                        }`}
                      >
                        <span>{translateTopping(top.name, lang)}</span>
                        <span
                          className={`ml-2 shrink-0 tabular-nums ${
                            checked ? 'text-[#d5b98b]' : 'text-[#9a743b]'
                          }`}
                        >
                          +{formatPrice(top.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#665e57]">
                  {t.customCooking}
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {COOKING_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setCookingPref(opt)}
                      className={`cursor-pointer border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                        cookingPref === opt
                          ? 'border-[#141210] bg-[#141210] text-white'
                          : 'border-[#e3dcd2] bg-white text-[#4f4740]'
                      }`}
                    >
                      {translateCooking(opt, lang)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-[#e7e1d8] bg-white px-6 py-4">
              <button
                type="button"
                onClick={confirmCustomize}
                className="flex min-h-[48px] w-full cursor-pointer items-center justify-between bg-[#141210] px-6 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-[#9a743b]"
              >
                <span>{t.addToCart}</span>
                <span className="tabular-nums">{formatPrice(customizingTotal)}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Add-to-Cart Toast */}
      {cartToast && (
        <div
          role="status"
          aria-live="polite"
          className="anim-fade-up fixed right-4 bottom-20 z-50 border border-[#9a743b]/40 bg-[#141210] px-4 py-2.5 text-xs font-medium tracking-wide text-[#fbf9f6] shadow-xl sm:bottom-6"
        >
          {cartToast}
        </div>
      )}

      {/* Sticky Mobile Cart Bar */}
      {cartCount > 0 && !cartOpen && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#141210] px-4 py-3 sm:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex min-h-[46px] w-full cursor-pointer items-center justify-between bg-[#9a743b] px-5 text-xs font-semibold uppercase tracking-[0.16em] text-white"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" />
              {t.cart} ({cartCount})
            </span>
            <span className="tabular-nums">{formatPrice(finalTotal)}</span>
          </button>
        </div>
      )}

      {/* Cart & Checkout Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
          <div
            className="anim-drawer-in flex h-full w-full max-w-md flex-col bg-[#fbf9f6] shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label={t.cartDialogLabel}
          >
            <div className="flex items-center justify-between border-b border-[#e7e1d8] px-6 py-5">
              <div>
                <h2 className="font-editorial text-2xl font-medium text-[#141210]">
                  {t.cartTitle}
                </h2>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#7a7066]">
                  {t.heroPrep(settings.prep_time_minutes)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="flex h-10 w-10 cursor-pointer items-center justify-center border border-[#e3dcd2] hover:border-[#141210]"
                aria-label={t.closeCartLabel}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6">
              {confirmedOrder ? (
                <div className="border border-[#2f4838]/30 bg-white p-6 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-[#2f4838]" />
                  <h3 className="font-editorial mt-3 text-3xl font-medium text-[#141210]">
                    {t.cartConfirmedTitle}
                  </h3>
                  <p className="mt-2 text-sm text-[#4f4740]">
                    {t.cartReceiptLabel}{' '}
                    <strong className="font-mono">{confirmedOrder.order_code}</strong> ·{' '}
                    <strong className="text-[#9a743b]">{formatPrice(confirmedOrder.total)}</strong>
                  </p>

                  <div className="mt-6 flex flex-col gap-2.5">
                    {confirmedLoyalty && (
                      <div className="inline-flex items-center justify-center gap-1.5 border border-[#e7e1d8] bg-[#fbf9f6] px-3 py-2 text-xs text-[#141210]">
                        <Award className="h-4 w-4 text-[#9a743b]" />
                        <span>{t.cartLoyaltyCount(confirmedLoyalty.pizzas_count % 10)}</span>
                      </div>
                    )}
                    {confirmedOrder.customer_email && (
                      <p className="inline-flex items-center justify-center gap-1.5 text-xs text-[#2f4838]">
                        <Mail className="h-3.5 w-3.5" />{' '}
                        {t.cartEmailSent(confirmedOrder.customer_email)}
                      </p>
                    )}
                    <Link
                      href={`/suivi/${confirmedOrder.order_code}`}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 bg-[#141210] px-5 text-xs font-medium uppercase tracking-[0.16em] text-white hover:bg-[#9a743b]"
                    >
                      <Receipt className="h-4 w-4" /> {t.cartTrackBtn}
                    </Link>
                    {telegramBotUsername && (
                      <a
                        href={`https://t.me/${telegramBotUsername}?start=${encodeURIComponent(
                          confirmedOrder.order_code
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#141210] px-5 text-xs font-medium uppercase tracking-[0.14em] text-[#141210] hover:bg-[#141210] hover:text-white"
                      >
                        <Send className="h-3.5 w-3.5" /> {t.cartTelegramBtn}
                      </a>
                    )}
                  </div>
                </div>
              ) : cartLines.length === 0 ? (
                <div className="py-16 text-center">
                  <ShoppingBag className="mx-auto h-9 w-9 text-[#c9c0b5]" />
                  <p className="mt-3 text-sm font-light text-[#665e57]">{t.cartEmpty}</p>
                  <button
                    type="button"
                    onClick={() => setCartOpen(false)}
                    className="mt-5 cursor-pointer bg-[#141210] px-6 py-2.5 text-xs font-medium uppercase tracking-[0.16em] text-white"
                  >
                    {t.cartBrowse}
                  </button>
                </div>
              ) : (
                <form id="checkout-form" onSubmit={submitOrder} className="space-y-5">
                  <ul className="divide-y divide-[#efe9e0] border border-[#e7e1d8] bg-white px-4">
                    {cartLines.map((line) => {
                      const unit =
                        line.item.price + line.extras.reduce((s, e) => s + e.price, 0);
                      return (
                        <li key={line.key} className="flex items-start justify-between gap-3 py-4">
                          <div className="min-w-0">
                            <p className="font-editorial text-lg font-medium text-[#141210]">
                              {translateMenuName(line.item.name, lang)}
                            </p>
                            {line.extras.length > 0 && (
                              <p className="mt-0.5 text-[11px] text-[#2f4838]">
                                + {line.extras.map((e) => translateTopping(e.name, lang)).join(', ')}
                              </p>
                            )}
                            {line.removed.length > 0 && (
                              <p className="mt-0.5 text-[11px] text-[#9a743b]">
                                {t.cartWithoutPrefix}{' '}
                                {line.removed.map((r) => translateIngredient(r, lang)).join(', ')}
                              </p>
                            )}
                            {line.cooking !== 'Normale' && (
                              <p className="mt-0.5 text-[11px] text-[#665e57]">
                                {translateCooking(line.cooking, lang)}
                              </p>
                            )}
                            <p className="mt-1 text-xs tabular-nums text-[#7a7066]">
                              {formatPrice(unit)} × {line.quantity}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateLineQty(line.key, -1)}
                              className="flex h-8 w-8 cursor-pointer items-center justify-center border border-[#e3dcd2] hover:border-[#141210]"
                              aria-label="-"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-5 text-center text-sm font-medium tabular-nums">
                              {line.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateLineQty(line.key, 1)}
                              className="flex h-8 w-8 cursor-pointer items-center justify-center bg-[#141210] text-white hover:bg-[#9a743b]"
                              aria-label="+"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  {upsellItems.length > 0 && (
                    <div className="border border-[#e7e1d8] bg-[#f5f1ea] p-4">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9a743b]">
                        {t.cartUpsellTitle}
                      </p>
                      <div className="mt-2.5 space-y-2">
                        {upsellItems.map((u) => (
                          <div
                            key={u.id}
                            className="flex items-center justify-between gap-2 bg-white px-3 py-2 text-xs"
                          >
                            <span className="font-medium text-[#141210]">
                              {translateMenuName(u.name, lang)}{' '}
                              <span className="text-[#9a743b]">({formatPrice(u.price)})</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => addLineToCart(u)}
                              className="cursor-pointer bg-[#141210] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-white hover:bg-[#9a743b]"
                            >
                              {t.cartUpsellAdd}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 border border-[#e7e1d8] bg-white p-1.5">
                    <button
                      type="button"
                      onClick={() => setOrderType('pickup')}
                      className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 text-xs font-medium uppercase tracking-[0.12em] ${
                        orderType === 'pickup' ? 'bg-[#141210] text-white' : 'text-[#665e57]'
                      }`}
                    >
                      <Store className="h-3.5 w-3.5" /> {t.orderPickup}
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrderType('delivery')}
                      className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 text-xs font-medium uppercase tracking-[0.12em] ${
                        orderType === 'delivery' ? 'bg-[#141210] text-white' : 'text-[#665e57]'
                      }`}
                    >
                      <Truck className="h-3.5 w-3.5" /> {t.orderDelivery}
                    </button>
                  </div>

                  <div className="space-y-3">
                    <input
                      type="text"
                      required
                      placeholder={t.orderNamePh}
                      value={orderForm.customer_name}
                      onChange={(e) => setOrderForm({ ...orderForm, customer_name: e.target.value })}
                      className="min-h-[44px] w-full border border-[#e3dcd2] bg-white px-3.5 text-sm outline-none focus:border-[#141210]"
                    />
                    <input
                      type="tel"
                      required
                      placeholder={t.orderPhonePh}
                      value={orderForm.customer_phone}
                      onChange={(e) => setOrderForm({ ...orderForm, customer_phone: e.target.value })}
                      className="min-h-[44px] w-full border border-[#e3dcd2] bg-white px-3.5 text-sm outline-none focus:border-[#141210]"
                    />
                    <input
                      type="email"
                      placeholder={t.orderEmailPh}
                      value={orderForm.customer_email}
                      onChange={(e) => setOrderForm({ ...orderForm, customer_email: e.target.value })}
                      className="min-h-[44px] w-full border border-[#e3dcd2] bg-white px-3.5 text-sm outline-none focus:border-[#141210]"
                    />
                    {orderType === 'delivery' && (
                      <input
                        type="text"
                        required
                        placeholder={t.orderAddressPh}
                        value={orderForm.delivery_address}
                        onChange={(e) =>
                          setOrderForm({ ...orderForm, delivery_address: e.target.value })
                        }
                        className="min-h-[44px] w-full border border-[#e3dcd2] bg-white px-3.5 text-sm outline-none focus:border-[#141210]"
                      />
                    )}
                    <select
                      value={orderForm.requested_time}
                      onChange={(e) =>
                        setOrderForm({ ...orderForm, requested_time: e.target.value })
                      }
                      className="min-h-[44px] w-full border border-[#e3dcd2] bg-white px-3.5 text-sm outline-none focus:border-[#141210]"
                    >
                      {TIME_SLOTS_ORDER.map((slot) => {
                        const isFull = fullSlots.includes(slot);
                        return (
                          <option key={slot} value={slot} disabled={isFull}>
                            {t.orderSlotPrefix} {translateTimeSlot(slot, lang)}{' '}
                            {isFull ? t.orderSlotFull : ''}
                          </option>
                        );
                      })}
                    </select>
                    <input
                      type="text"
                      placeholder={t.orderNotesPh}
                      value={orderForm.notes}
                      onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })}
                      className="min-h-[44px] w-full border border-[#e3dcd2] bg-white px-3.5 text-sm outline-none focus:border-[#141210]"
                    />

                    {/* 1-Click Loyalty Reward Redemption */}
                    {availableRewards > 0 && (
                      <label className="flex cursor-pointer items-center justify-between border border-[#9a743b] bg-[#f5f1ea] p-3.5">
                        <div className="flex items-center gap-2 text-xs">
                          <Gift className="h-4 w-4 text-[#9a743b]" />
                          <div>
                            <p className="font-semibold text-[#141210]">{t.loyaltyRedeemTitle}</p>
                            <p className="text-[11px] text-[#665e57]">
                              {t.loyaltyRedeemSub(availableRewards)}
                            </p>
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={redeemLoyalty}
                          onChange={(e) => setRedeemLoyalty(e.target.checked)}
                          className="h-4 w-4 accent-[#141210]"
                        />
                      </label>
                    )}

                    {/* Promo Code */}
                    <div className="border border-[#e7e1d8] bg-white p-3.5">
                      <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-[#665e57]">
                        <Tag className="h-3.5 w-3.5 text-[#9a743b]" /> {t.promoLabel}
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="DIRECT10"
                          value={promoInput}
                          onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                          className="min-h-[38px] flex-1 border border-[#e3dcd2] px-3 font-mono text-xs uppercase outline-none focus:border-[#141210]"
                        />
                        <button
                          type="button"
                          onClick={() => void applyPromoCode()}
                          className="cursor-pointer bg-[#141210] px-4 text-[11px] font-medium uppercase tracking-[0.14em] text-white hover:bg-[#9a743b]"
                        >
                          {t.promoApply}
                        </button>
                      </div>
                      {promoMsg && (
                        <p
                          className={`mt-1.5 text-xs ${
                            appliedPromo ? 'text-[#2f4838]' : 'text-rose-700'
                          }`}
                        >
                          {promoMsg}
                        </p>
                      )}
                    </div>

                    {/* Payment Methods Selector (Onsite, Stripe, Apple Pay, Google Pay, PayPal) */}
                    <div className="border border-[#e7e1d8] bg-white p-3.5">
                      <p className="mb-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#665e57]">
                        {t.paymentTitle}
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('onsite')}
                          className={`col-span-2 flex min-h-[42px] cursor-pointer items-center justify-between border px-3.5 text-xs font-medium transition-colors ${
                            paymentMethod === 'onsite'
                              ? 'border-[#141210] bg-[#141210] text-white'
                              : 'border-[#e3dcd2] bg-[#fbf9f6] text-[#171412] hover:border-[#141210]'
                          }`}
                        >
                          <span>{t.paymentOnsite}</span>
                          <span className="text-[10px] uppercase tracking-wider opacity-75">
                            {t.paymentDirectTag}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPaymentMethod('stripe')}
                          className={`flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 border px-3 text-xs font-semibold transition-colors ${
                            paymentMethod === 'stripe'
                              ? 'border-[#635BFF] bg-[#635BFF] text-white'
                              : 'border-[#e3dcd2] bg-white text-[#171412] hover:border-[#635BFF]'
                          }`}
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          <span>{t.paymentStripeCard}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPaymentMethod('paypal')}
                          className={`flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 border px-3 text-xs font-bold transition-colors ${
                            paymentMethod === 'paypal'
                              ? 'border-[#003087] bg-[#003087] text-white'
                              : 'border-[#e3dcd2] bg-white text-[#003087] hover:border-[#003087]'
                          }`}
                        >
                          <span>PayPal</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPaymentMethod('apple_pay')}
                          className={`flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 border px-3 text-xs font-semibold transition-colors ${
                            paymentMethod === 'apple_pay'
                              ? 'border-[#000000] bg-[#000000] text-white'
                              : 'border-[#e3dcd2] bg-white text-[#141210] hover:border-black'
                          }`}
                        >
                          <span> Apple Pay</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPaymentMethod('google_pay')}
                          className={`flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 border px-3 text-xs font-semibold transition-colors ${
                            paymentMethod === 'google_pay'
                              ? 'border-[#1a73e8] bg-[#1a73e8] text-white'
                              : 'border-[#e3dcd2] bg-white text-[#171412] hover:border-[#1a73e8]'
                          }`}
                        >
                          <span>G Pay</span>
                        </button>
                      </div>

                      {paymentMethod !== 'onsite' &&
                        ((['stripe', 'apple_pay', 'google_pay'].includes(paymentMethod) &&
                          !stripeEnabled) ||
                          (paymentMethod === 'paypal' && !paypalEnabled)) && (
                          <p className="mt-2.5 text-[11px] leading-snug text-[#7a7066]">
                            {t.paymentNotActive(paymentMethod === 'paypal' ? 'PayPal' : 'Stripe')}
                          </p>
                        )}
                    </div>
                  </div>

                  {orderError && <p className="text-xs font-medium text-rose-700">{orderError}</p>}
                </form>
              )}
            </div>

            {cartLines.length > 0 && !confirmedOrder && (
              <div className="border-t border-[#e7e1d8] bg-white px-6 py-4">
                {redeemLoyalty && loyaltyDiscount > 0 && (
                  <div className="mb-1 flex items-center justify-between text-xs font-medium text-[#2f4838]">
                    <span>{t.loyaltyLine}</span>
                    <span className="tabular-nums">-{formatPrice(loyaltyDiscount)}</span>
                  </div>
                )}
                {!redeemLoyalty && appliedPromo && (
                  <div className="mb-1 flex items-center justify-between text-xs font-medium text-[#2f4838]">
                    <span>{t.promoDiscountLine(appliedPromo.code, appliedPromo.percent)}</span>
                    <span className="tabular-nums">-{formatPrice(promoDiscount)}</span>
                  </div>
                )}
                <div className="mb-3.5 flex items-center justify-between text-base font-medium text-[#141210]">
                  <span className="uppercase tracking-[0.14em] text-xs">{t.totalInclTax}</span>
                  <span className="text-lg font-semibold tabular-nums text-[#9a743b]">
                    {formatPrice(finalTotal)}
                  </span>
                </div>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={orderLoading}
                  className="min-h-[48px] w-full cursor-pointer bg-[#141210] px-6 text-xs font-semibold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[#9a743b] disabled:opacity-50"
                >
                  {orderLoading
                    ? t.sendingOrder
                    : paymentMethod === 'paypal' && paypalEnabled
                      ? t.payWithPaypal(formatPrice(finalTotal))
                      : paymentMethod === 'apple_pay' && stripeEnabled
                        ? t.payWithApple(formatPrice(finalTotal))
                        : paymentMethod === 'google_pay' && stripeEnabled
                          ? t.payWithGoogle(formatPrice(finalTotal))
                          : paymentMethod === 'stripe' && stripeEnabled
                            ? t.payWithStripe(formatPrice(finalTotal))
                            : t.confirmOrder}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
