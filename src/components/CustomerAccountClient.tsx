'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Award,
  Check,
  LogOut,
  Receipt,
  Sparkles,
  User,
  Flame,
  Gift,
  Send,
} from 'lucide-react';
import type { CustomerAccount, LoyaltyAccount, Order } from '@/lib/types';
import { MolinoLogo } from './MolinoLogo';

interface CustomerAccountClientProps {
  initialCustomer: CustomerAccount | null;
  initialLoyalty: LoyaltyAccount | null;
  initialOrders: Order[];
}

function formatPrice(v: number) {
  return v.toFixed(2).replace('.', ',') + ' €';
}

export function CustomerAccountClient({
  initialCustomer,
  initialLoyalty,
  initialOrders,
}: CustomerAccountClientProps) {
  const [customer, setCustomer] = useState<CustomerAccount | null>(initialCustomer);
  const [loyalty, setLoyalty] = useState<LoyaltyAccount | null>(initialLoyalty);
  const [orders, setOrders] = useState<Order[]>(initialOrders);

  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    default_address: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/customer/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, mode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Erreur de connexion');
      } else {
        setCustomer(data.customer);
        setLoyalty(data.loyalty || null);
        setOrders(data.orders || []);
      }
    } catch {
      setError('Erreur réseau.');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/customer/auth', { method: 'DELETE' });
    setCustomer(null);
    setLoyalty(null);
    setOrders([]);
  }

  const totalPizzas = loyalty?.pizzas_count || 0;
  const currentStamps = totalPizzas % 10;
  const rewards = Math.max(0, (loyalty?.rewards_earned || 0) - (loyalty?.rewards_used || 0));

  function handleReorder(ord: Order) {
    try {
      sessionStorage.setItem(
        'molino_reorder_items',
        JSON.stringify(ord.items.map((i) => ({ name: i.name, quantity: i.quantity })))
      );
      window.location.href = '/?reorder=1';
    } catch {
      window.location.href = '/#carte';
    }
  }

  return (
    <div className="min-h-dvh bg-[#fbf9f6] px-4 py-8 text-[#171412] sm:py-12">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#665e57] hover:text-[#141210]"
          >
            <ArrowLeft className="h-4 w-4" /> Retour à Molino Pizza
          </Link>
          {customer && (
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#e3dcd2] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#5a514a] hover:border-[#9a743b] hover:text-[#9a743b]"
            >
              <LogOut className="h-3.5 w-3.5" /> Déconnexion
            </button>
          )}
        </div>

        {!customer ? (
          <div className="mx-auto max-w-md rounded-none border border-[#e7e1d8] bg-white p-7 shadow-sm">
            <div className="flex items-center gap-3">
              <MolinoLogo size={46} />
              <div>
                <h1 className="font-editorial text-3xl font-bold leading-none text-[#141210]">
                  Club Fidélité Molino
                </h1>
                <p className="mt-1 text-xs text-[#665e57]">
                  10ᵉ pizza offerte · Suivi & commandes pré-remplies
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-1.5 rounded-full bg-[#f3efe8] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`min-h-[40px] cursor-pointer rounded-full text-xs font-bold transition-colors ${
                  mode === 'register' ? 'bg-[#141210] text-white' : 'text-[#5a514a]'
                }`}
              >
                Créer un compte
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`min-h-[40px] cursor-pointer rounded-full text-xs font-bold transition-colors ${
                  mode === 'login' ? 'bg-[#141210] text-white' : 'text-[#5a514a]'
                }`}
              >
                Se connecter
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#5a514a]">
                      Nom complet *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex. Marie Laurent"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="min-h-[44px] w-full rounded-none border border-[#e3dcd2] px-3.5 text-sm outline-none focus:border-[#9a743b]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#5a514a]">
                      Téléphone * (lie automatiquement vos points fidélité)
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="06 12 34 56 78"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="min-h-[44px] w-full rounded-none border border-[#e3dcd2] px-3.5 text-sm outline-none focus:border-[#9a743b]"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5a514a]">Email *</label>
                <input
                  type="email"
                  required
                  placeholder="vous@exemple.fr"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="min-h-[44px] w-full rounded-none border border-[#e3dcd2] px-3.5 text-sm outline-none focus:border-[#9a743b]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5a514a]">
                  Mot de passe * (6 caractères min.)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="min-h-[44px] w-full rounded-none border border-[#e3dcd2] px-3.5 text-sm outline-none focus:border-[#9a743b]"
                />
              </div>

              {mode === 'register' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#5a514a]">
                    Adresse de livraison favorite (optionnel)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex. 18 Rue Lemercier, 75017 Paris"
                    value={form.default_address}
                    onChange={(e) => setForm({ ...form, default_address: e.target.value })}
                    className="min-h-[44px] w-full rounded-none border border-[#e3dcd2] px-3.5 text-sm outline-none focus:border-[#9a743b]"
                  />
                </div>
              )}

              {error && (
                <p className="text-xs font-semibold text-[#9a743b]" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="min-h-[48px] w-full cursor-pointer rounded-full bg-[#9a743b] px-6 py-3 text-sm font-semibold text-white hover:bg-[#7d5c2b] disabled:opacity-50"
              >
                {loading
                  ? 'Chargement…'
                  : mode === 'register'
                    ? 'Activer ma carte fidélité gratuite'
                    : 'Me connecter'}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Loyalty Digital Stamp Card */}
            <div className="overflow-hidden rounded-none bg-[#141210] p-6 text-[#fbf9f6] shadow-xl sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <MolinoLogo size={48} />
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#c9ab78]">
                      Carte Fidélité Digitale
                    </p>
                    <h1 className="font-editorial text-3xl font-semibold">
                      Bonjour {customer.name} !
                    </h1>
                  </div>
                </div>
                <div className="rounded-none border border-white/15 bg-white/5 px-4 py-2 text-right">
                  <p className="text-[11px] text-[#a79c91]">Total pizzas cumulées</p>
                  <p className="text-2xl font-bold tabular-nums text-[#c9ab78]">{totalPizzas}</p>
                </div>
              </div>

              {/* 10 Stamps Grid */}
              <div className="mt-6 grid grid-cols-5 gap-2.5 sm:grid-cols-10">
                {Array.from({ length: 10 }).map((_, idx) => {
                  const filled = idx < currentStamps;
                  const isGift = idx === 9;
                  return (
                    <div
                      key={idx}
                      className={`flex aspect-square flex-col items-center justify-center rounded-none border text-xs font-bold transition-all ${
                        filled
                          ? 'border-[#c9ab78] bg-[#9a743b] text-white shadow-md'
                          : isGift
                            ? 'border-dashed border-[#c9ab78]/70 bg-[#c9ab78]/10 text-[#c9ab78]'
                            : 'border-white/15 bg-white/5 text-[#837970]'
                      }`}
                    >
                      {filled ? (
                        <Check className="h-5 w-5" />
                      ) : isGift ? (
                        <Gift className="h-5 w-5" />
                      ) : (
                        idx + 1
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-[#d7cbc0]">
                <span className="inline-flex items-center gap-1.5">
                  <Flame className="h-4 w-4 text-[#c9ab78]" />
                  Plus que <strong>{10 - currentStamps} pizza(s)</strong> avant votre pizza offerte !
                </span>
                {rewards > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 font-bold text-emerald-300">
                    <Sparkles className="h-3.5 w-3.5" /> {rewards} pizza(s) offerte(s) disponible(s) !
                  </span>
                )}
              </div>
            </div>

            {/* Profile Info + Auto Telegram Activation */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col justify-between gap-4 rounded-none border border-[#e7e1d8] bg-white p-5">
                <div className="flex items-center gap-3 text-sm">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fbf9f6] text-[#9a743b]">
                    <User className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#141210]">{customer.email}</p>
                    <p className="text-xs text-[#665e57]">{customer.phone} · Coordonnées pré-remplies</p>
                  </div>
                </div>
                <Link
                  href="/#carte"
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full bg-[#9a743b] px-5 text-xs font-semibold text-white hover:bg-[#7d5c2b]"
                >
                  <Award className="h-4 w-4" /> Commander une pizza
                </Link>
              </div>

              <div className="flex flex-col justify-between gap-4 rounded-none border border-[#e7e1d8] bg-white p-5">
                <div>
                  <p className="flex items-center gap-2 text-sm font-bold text-[#141210]">
                    <Send className="h-4 w-4 text-sky-600" /> Suivi automatique Telegram
                  </p>
                  <p className="mt-1 text-xs text-[#665e57]">
                    {customer.telegram_chat_id
                      ? 'Activé ! Vous recevez automatiquement tous vos tickets et alertes cuisson sur Telegram.'
                      : 'Activez une seule fois pour recevoir automatiquement tous vos futurs tickets & suivis sur Telegram.'}
                  </p>
                </div>
                {customer.telegram_chat_id ? (
                  <span className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-emerald-100 px-4 text-xs font-bold text-emerald-900">
                    <Check className="h-4 w-4" /> Telegram connecté automatiquement
                  </span>
                ) : (
                  <a
                    href={`https://t.me/MolinoPizzaBOT?start=CUST-${customer.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full bg-sky-600 px-5 text-xs font-semibold text-white hover:bg-sky-700"
                  >
                    <Send className="h-4 w-4" /> Activer une seule fois sur Telegram
                  </a>
                )}
              </div>
            </div>

            {/* Order History */}
            <div className="rounded-none border border-[#e7e1d8] bg-white p-6">
              <h2 className="font-editorial text-2xl font-semibold text-[#141210]">
                Mes commandes ({orders.length})
              </h2>
              {orders.length === 0 ? (
                <p className="mt-3 text-sm text-[#665e57]">
                  Vous n’avez pas encore passé de commande avec ce compte.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-[#f0ebe3]">
                  {orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-mono text-sm font-bold text-[#141210]">
                          {ord.order_code}{' '}
                          <span className="ml-2 font-sans text-xs font-normal text-[#665e57]">
                            {ord.created_at.slice(0, 16).replace('T', ' ')}
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs text-[#5a514a]">
                          {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-bold tabular-nums text-[#9a743b]">
                          {formatPrice(ord.total)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleReorder(ord)}
                          className="inline-flex cursor-pointer items-center gap-1.5 bg-[#141210] px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-white hover:bg-[#9a743b]"
                        >
                          Recommander
                        </button>
                        <Link
                          href={`/suivi/${ord.order_code}`}
                          className="inline-flex items-center gap-1.5 border border-[#e3dcd2] px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[#141210] hover:border-[#141210]"
                        >
                          <Receipt className="h-3.5 w-3.5" /> Reçu
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
