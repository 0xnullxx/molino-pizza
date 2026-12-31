'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Flame,
  CheckCircle2,
  Clock,
  Printer,
  RefreshCw,
  Truck,
  Store,
  BookOpen,
  Search,
  Sparkles,
} from 'lucide-react';
import type { Order, OrderStatus } from '@/lib/types';

interface PizzaRecipe {
  name: string;
  base: 'Tomate San Marzano' | 'Crème fraîche' | 'Crème Gorgonzola DOP';
  beforeOven: string[];
  afterOven: string[];
  ovenNote?: string;
}

const PIZZAIOLO_RECIPES: PizzaRecipe[] = [
  {
    name: 'Bresaola Burrata',
    base: 'Tomate San Marzano',
    beforeOven: ['Mozzarella fior di latte', 'Origan'],
    afterOven: ['Bresaola', 'Burrata entière', 'Pesto basilic', 'Tomates cerises', 'Roquette', 'Copeaux parmesan', 'Huile d’olive'],
    ovenNote: 'Ne jamais enfourner la burrata ni la roquette !',
  },
  {
    name: 'Burrata',
    base: 'Tomate San Marzano',
    beforeOven: ['Mozzarella fior di latte'],
    afterOven: ['Burrata fraîche entière', 'Tomates cerises', 'Pesto basilic', 'Roquette fraîche'],
    ovenNote: 'Burrata posée fraîche au centre en sortie de four.',
  },
  {
    name: 'Honey Pepperoni',
    base: 'Tomate San Marzano',
    beforeOven: ['Mozzarella fondante', 'Pepperoni (tranches fines)', 'Origan'],
    afterOven: ['Filet de miel pimenté en spirale'],
    ovenNote: 'Bien croustiller les bords du pepperoni.',
  },
  {
    name: 'Azzurra',
    base: 'Crème fraîche',
    beforeOven: ['Mozzarella fior di latte', 'Gorgonzola DOP', 'Noix'],
    afterOven: ['Roquette fraîche', 'Copeaux de parmesan affiné'],
  },
  {
    name: 'Los Pollos',
    base: 'Tomate San Marzano',
    beforeOven: ['Mozzarella', 'Poulet mariné rôti', 'Poivrons', 'Oignons rouges', 'Origan'],
    afterOven: ['Filet d’huile d’olive'],
  },
  {
    name: 'Margherita',
    base: 'Tomate San Marzano',
    beforeOven: ['Mozzarella fior di latte', 'Olives Taggiasca', 'Origan'],
    afterOven: ['Feuilles de basilic frais', 'Filet d’huile d’olive'],
  },
  {
    name: 'Reine',
    base: 'Tomate San Marzano',
    beforeOven: ['Mozzarella fior di latte', 'Champignons frais', 'Origan'],
    afterOven: ['Jambon blanc italien (plié en sortie de four ou mi-cuisson)'],
  },
  {
    name: 'Quatre Fromages',
    base: 'Crème Gorgonzola DOP',
    beforeOven: ['Mozzarella fior di latte', 'Taleggio DOP', 'Fromage de chèvre', 'Origan'],
    afterOven: ['Tour de poivre noir'],
  },
  {
    name: 'Calzone',
    base: 'Tomate San Marzano',
    beforeOven: ['Mozzarella', 'Jambon blanc', 'Œuf fermier (au centre)', 'Origan'],
    afterOven: ['Repliée en chausson · Brosser huile d’olive en sortie'],
    ovenNote: 'Cuisson légèrement plus longue pour cuire le cœur.',
  },
  {
    name: 'Carbonara',
    base: 'Crème fraîche',
    beforeOven: ['Mozzarella', 'Lardons fumés', 'Œuf (ajouté en fin de cuisson)'],
    afterOven: ['Parmesan râpé', 'Poivre noir du moulin'],
  },
  {
    name: 'Chèvre Miel Bio',
    base: 'Crème fraîche',
    beforeOven: ['Mozzarella fior di latte', 'Bûche de chèvre', 'Origan'],
    afterOven: ['Généreux filet de miel bio en sortie de four'],
  },
  {
    name: 'Végétarienne',
    base: 'Tomate San Marzano',
    beforeOven: ['Mozzarella', 'Légumes grillés', 'Champignons frais', 'Poivrons', 'Olives Taggiasca'],
    afterOven: ['Basilic frais', 'Huile d’olive'],
  },
  {
    name: 'Quatre Saisons',
    base: 'Tomate San Marzano',
    beforeOven: ['Mozzarella', 'Jambon blanc', 'Champignons', 'Cœurs d’artichauts', 'Olives Taggiasca', 'Origan'],
    afterOven: ['Huile d’olive'],
  },
  {
    name: 'Orientale',
    base: 'Tomate San Marzano',
    beforeOven: ['Mozzarella', 'Merguez grillées', 'Poivrons doux', 'Oignons rouges', 'Olives noires', 'Origan'],
    afterOven: [],
  },
];

function minutesSince(isoSqlite: string): number {
  const normalized = isoSqlite.includes('T') ? isoSqlite : isoSqlite.replace(' ', 'T') + 'Z';
  const diff = Date.now() - new Date(normalized).getTime();
  return Math.max(0, Math.floor(diff / 60000));
}

function playKdsBell() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(740, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(980, ctx.currentTime + 0.16);
    gain.gain.setValueAtTime(0.22, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.52);
  } catch {
    // ignore
  }
}

export function KdsBoard({ initialOrders }: { initialOrders: Order[] }) {
  const [view, setView] = useState<'orders' | 'recipes'>('orders');
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [nowTick, setNowTick] = useState(0);
  const [printingOrder, setPrintingOrder] = useState<Order | null>(null);
  const [recipeQuery, setRecipeQuery] = useState('');
  const countRef = useRef(initialOrders.length);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/orders');
      if (!res.ok) return;
      const data = await res.json();
      const active: Order[] = (data.orders || []).filter((o: Order) =>
        ['pending', 'preparing', 'ready'].includes(o.status)
      );
      if (active.length > countRef.current) {
        playKdsBell();
      }
      countRef.current = active.length;
      setOrders(active);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const t1 = setInterval(() => void refresh(), 6000);
    const t2 = setInterval(() => setNowTick((n) => n + 1), 30000);
    return () => {
      clearInterval(t1);
      clearInterval(t2);
    };
  }, [refresh]);

  async function advance(id: number, status: OrderStatus) {
    const res = await fetch(`/api/orders/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await refresh();
    }
  }

  function printThermalTicket(order: Order) {
    setPrintingOrder(order);
    setTimeout(() => {
      window.print();
    }, 100);
  }

  const filteredRecipes = useMemo(() => {
    const q = recipeQuery.trim().toLowerCase();
    if (!q) return PIZZAIOLO_RECIPES;
    return PIZZAIOLO_RECIPES.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.base.toLowerCase().includes(q) ||
        r.beforeOven.some((i) => i.toLowerCase().includes(q)) ||
        r.afterOven.some((i) => i.toLowerCase().includes(q))
    );
  }, [recipeQuery]);

  return (
    <div className="min-h-dvh bg-[#110d0b] text-[#fbf9f6]" data-tick={nowTick}>
      {/* Thermal 80mm Print-Only Ticket */}
      {printingOrder && (
        <div className="mx-auto hidden max-w-[320px] bg-white p-4 font-mono text-xs text-black print:block">
          <p className="text-center text-base font-bold">MOLINO PIZZA · CUISINE</p>
          <p className="text-center text-[10px]">5 Rue Sauffroy, 75017 Paris</p>
          <p className="my-1 border-y border-dashed border-black py-1 text-center text-sm font-bold">
            {printingOrder.order_code} ·{' '}
            {printingOrder.order_type === 'delivery' ? 'LIVRAISON' : 'À EMPORTER'}
          </p>
          <p>Créneau : {printingOrder.requested_time}</p>
          <p>
            Client : {printingOrder.customer_name} ({printingOrder.customer_phone})
          </p>
          {printingOrder.delivery_address && <p>Adresse : {printingOrder.delivery_address}</p>}
          <div className="my-2 border-t border-dashed border-black pt-2">
            {printingOrder.items.map((it, i) => (
              <div key={i} className="my-2">
                <p className="text-sm font-bold">
                  {it.quantity}x {it.name}
                </p>
                {it.extras?.length ? (
                  <p className="pl-2 font-bold">+ {it.extras.map((e) => e.name).join(', ')}</p>
                ) : null}
                {it.removed?.length ? (
                  <p className="pl-2 font-bold underline">SANS : {it.removed.join(', ')}</p>
                ) : null}
                {it.cooking && it.cooking !== 'Normale' ? (
                  <p className="pl-2">↳ {it.cooking}</p>
                ) : null}
              </div>
            ))}
          </div>
          {printingOrder.notes && (
            <div className="my-2 border-y border-dashed border-black py-1.5 font-bold">
              NOTE : {printingOrder.notes}
            </div>
          )}
          <p className="mt-2 border-t-2 border-black pt-1.5 text-sm font-bold">
            TOTAL : {printingOrder.total.toFixed(2).replace('.', ',')} € (
            {printingOrder.payment_status === 'paid' ? 'PAYÉ CB' : 'À ENCAISSER'})
          </p>
        </div>
      )}

      {/* KDS Screen UI */}
      <div className="print:hidden">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#141210] px-5 py-3.5">
          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-white/15 px-4 text-xs font-semibold hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" /> Admin
            </Link>
            <div>
              <h1 className="font-editorial text-2xl font-bold leading-none text-[#fbf9f6]">
                Écran Cuisine · Molino Pizza
              </h1>
              <p className="mt-0.5 text-xs text-[#b8a99c]">
                {orders.length} commande{orders.length > 1 ? 's' : ''} active{orders.length > 1 ? 's' : ''} ·
                Synchro auto 6s
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-full border border-white/15 bg-black/40 p-1">
              <button
                type="button"
                onClick={() => setView('orders')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${
                  view === 'orders' ? 'bg-[#9a743b] text-white' : 'text-[#a79c91] hover:text-white'
                }`}
              >
                <Flame className="h-3.5 w-3.5" /> Commandes ({orders.length})
              </button>
              <button
                type="button"
                onClick={() => setView('recipes')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${
                  view === 'recipes' ? 'bg-[#9a743b] text-white' : 'text-[#a79c91] hover:text-white'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" /> Fiches Recettes
              </button>
            </div>

            <button
              type="button"
              onClick={() => void refresh()}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full bg-white/10 px-4 text-xs font-semibold hover:bg-white/20"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="p-5">
          {view === 'recipes' ? (
            <div className="mx-auto max-w-6xl space-y-5">
              <div className="relative max-w-md">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#b8a99c]" />
                <input
                  type="text"
                  placeholder="Rechercher une pizza ou un ingrédient…"
                  value={recipeQuery}
                  onChange={(e) => setRecipeQuery(e.target.value)}
                  className="min-h-[46px] w-full rounded-full border border-white/15 bg-[#1c1613] pr-4 pl-10 text-sm text-white outline-none focus:border-[#c9ab78]"
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredRecipes.map((rec) => (
                  <article
                    key={rec.name}
                    className="rounded-none border border-white/15 bg-[#1c1613] p-5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-editorial text-2xl font-bold text-white">{rec.name}</h2>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          rec.base === 'Tomate San Marzano'
                            ? 'bg-[#9a743b]/30 text-[#ff9b87]'
                            : 'bg-amber-500/20 text-amber-200'
                        }`}
                      >
                        {rec.base}
                      </span>
                    </div>

                    <div className="mt-4 space-y-3 text-sm">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                          Avant four (cuisson)
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {rec.beforeOven.map((ing) => (
                            <span
                              key={ing}
                              className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-medium text-white"
                            >
                              {ing}
                            </span>
                          ))}
                        </div>
                      </div>

                      {rec.afterOven.length > 0 && (
                        <div>
                          <p className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                            <Sparkles className="h-3 w-3" /> Après four (finition fraîche)
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {rec.afterOven.map((ing) => (
                              <span
                                key={ing}
                                className="rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-200"
                              >
                                {ing}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {rec.ovenNote && (
                        <p className="rounded-lg bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200">
                          ⚠ {rec.ovenNote}
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ) : orders.length === 0 ? (
            <div className="flex min-h-[65dvh] flex-col items-center justify-center rounded-none border border-white/10 bg-[#141210] text-center">
              <CheckCircle2 className="h-14 w-14 text-emerald-400" />
              <p className="font-editorial mt-4 text-3xl font-semibold">Cuisine à jour !</p>
              <p className="mt-2 text-sm text-[#b8a99c]">
                Aucune commande en attente. Utilisez « Fiches Recettes » en haut pour consulter les
                recettes.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {orders.map((order) => {
                const mins = minutesSince(order.created_at);
                const timerClass =
                  mins >= 20
                    ? 'bg-rose-600 text-white animate-pulse'
                    : mins >= 12
                      ? 'bg-amber-500 text-black'
                      : 'bg-emerald-600 text-white';

                const borderClass =
                  order.status === 'pending'
                    ? 'border-[#9a743b] ring-1 ring-[#9a743b]/40'
                    : order.status === 'preparing'
                      ? 'border-amber-500'
                      : 'border-emerald-500';

                return (
                  <article
                    key={order.id}
                    className={`flex flex-col justify-between rounded-none border-2 bg-[#1c1613] p-5 ${borderClass}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-2xl font-bold text-white">
                          {order.order_code}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold tabular-nums ${timerClass}`}
                        >
                          <Clock className="h-3.5 w-3.5" /> {mins} min
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#d7cbc0]">
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 font-semibold">
                          {order.order_type === 'delivery' ? (
                            <>
                              <Truck className="h-3.5 w-3.5 text-[#ff8855]" /> LIVRAISON
                            </>
                          ) : (
                            <>
                              <Store className="h-3.5 w-3.5 text-emerald-400" /> À EMPORTER
                            </>
                          )}
                        </span>
                        <span className="font-semibold text-[#c9ab78]">
                          Créneau : {order.requested_time}
                        </span>
                        <span>· {order.customer_name}</span>
                      </div>

                      <ul className="mt-4 space-y-2.5 rounded-none bg-black/35 p-3.5">
                        {order.items.map((it, idx) => {
                          const matchedRecipe = PIZZAIOLO_RECIPES.find(
                            (r) => r.name.toLowerCase() === it.name.toLowerCase()
                          );
                          return (
                            <li key={idx} className="border-b border-white/10 pb-2 last:border-0 last:pb-0">
                              <p className="text-lg font-bold text-white">
                                <span className="text-[#c9ab78]">{it.quantity}×</span> {it.name}
                              </p>
                              {matchedRecipe && matchedRecipe.afterOven.length > 0 && (
                                <p className="mt-0.5 text-xs text-emerald-300/90">
                                  Après four : {matchedRecipe.afterOven.join(', ')}
                                </p>
                              )}
                              {it.extras && it.extras.length > 0 && (
                                <p className="mt-0.5 text-sm font-semibold text-emerald-400">
                                  + {it.extras.map((e) => e.name).join(', ')}
                                </p>
                              )}
                              {it.removed && it.removed.length > 0 && (
                                <p className="mt-0.5 text-sm font-bold text-rose-400">
                                  SANS : {it.removed.join(', ')}
                                </p>
                              )}
                              {it.cooking && it.cooking !== 'Normale' && (
                                <p className="mt-0.5 text-sm font-semibold text-amber-300">
                                  ↳ {it.cooking}
                                </p>
                              )}
                            </li>
                          );
                        })}
                      </ul>

                      {order.notes && (
                        <div className="mt-3 rounded-none bg-amber-500/20 px-3 py-2 text-sm font-semibold text-amber-200">
                          NOTE : {order.notes}
                        </div>
                      )}
                    </div>

                    <div className="mt-5 grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => printThermalTicket(order)}
                        className="inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-1.5 rounded-none border border-white/20 bg-white/5 text-xs font-bold text-white hover:bg-white/15"
                      >
                        <Printer className="h-4 w-4" /> Ticket
                      </button>

                      {order.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => void advance(order.id, 'preparing')}
                          className="col-span-2 inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-none bg-amber-500 text-sm font-extrabold text-black hover:bg-amber-400"
                        >
                          <Flame className="h-5 w-5" /> METTRE AU FOUR
                        </button>
                      )}
                      {order.status === 'preparing' && (
                        <button
                          type="button"
                          onClick={() => void advance(order.id, 'ready')}
                          className="col-span-2 inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-none bg-emerald-500 text-sm font-extrabold text-black hover:bg-emerald-400"
                        >
                          <CheckCircle2 className="h-5 w-5" /> MARQUER PRÊTE
                        </button>
                      )}
                      {order.status === 'ready' && (
                        <button
                          type="button"
                          onClick={() => void advance(order.id, 'completed')}
                          className="col-span-2 inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-none bg-white text-sm font-extrabold text-black hover:bg-stone-200"
                        >
                          REMISE / TERMINÉE
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
