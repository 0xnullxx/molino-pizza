'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Flame, CheckCircle2, Clock, Printer, RefreshCw, Truck, Store } from 'lucide-react';
import type { Order, OrderStatus } from '@/lib/types';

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
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [nowTick, setNowTick] = useState(0);
  const [printingOrder, setPrintingOrder] = useState<Order | null>(null);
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

  return (
    <div className="min-h-dvh bg-[#110d0b] text-[#faf6f0]" data-tick={nowTick}>
      {/* Thermal 80mm Print-Only Ticket */}
      {printingOrder && (
        <div className="hidden bg-white p-4 font-mono text-xs text-black print:block">
          <p className="text-center text-base font-bold">MOLINO PIZZA · CUISINE</p>
          <p className="text-center">--------------------------------</p>
          <p className="text-sm font-bold">
            {printingOrder.order_code} · {printingOrder.order_type === 'delivery' ? 'LIVRAISON' : 'EMPORTER'}
          </p>
          <p>Créneau : {printingOrder.requested_time}</p>
          <p>
            Client : {printingOrder.customer_name} ({printingOrder.customer_phone})
          </p>
          {printingOrder.delivery_address && <p>Adresse : {printingOrder.delivery_address}</p>}
          <p>--------------------------------</p>
          {printingOrder.items.map((it, i) => (
            <div key={i} className="my-1.5">
              <p className="text-sm font-bold">
                {it.quantity}x {it.name}
              </p>
              {it.extras?.length ? <p>  + {it.extras.map((e) => e.name).join(', ')}</p> : null}
              {it.removed?.length ? <p>  SANS: {it.removed.join(', ')}</p> : null}
              {it.cooking && it.cooking !== 'Normale' ? <p>  CUISSON: {it.cooking}</p> : null}
            </div>
          ))}
          {printingOrder.notes && (
            <>
              <p>--------------------------------</p>
              <p className="font-bold">NOTE: {printingOrder.notes}</p>
            </>
          )}
          <p>--------------------------------</p>
          <p className="text-sm font-bold">
            TOTAL : {printingOrder.total.toFixed(2).replace('.', ',')} € (
            {printingOrder.payment_status === 'paid' ? 'PAYÉ CB' : 'À ENCAISSER'})
          </p>
        </div>
      )}

      {/* KDS Screen UI */}
      <div className="print:hidden">
        <header className="flex items-center justify-between border-b border-white/10 bg-[#1a1412] px-5 py-3.5">
          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-white/15 px-4 text-xs font-semibold hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" /> Retour Admin
            </Link>
            <div>
              <h1 className="font-editorial text-2xl font-bold leading-none text-[#faf6f0]">
                Écran Cuisine (KDS) · Molino Pizza
              </h1>
              <p className="mt-0.5 text-xs text-[#b8a99c]">
                {orders.length} commande{orders.length > 1 ? 's' : ''} active{orders.length > 1 ? 's' : ''} ·
                Synchro auto 6s
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full bg-white/10 px-4 text-xs font-semibold hover:bg-white/20"
          >
            <RefreshCw className="h-4 w-4" /> Actualiser
          </button>
        </header>

        <main className="p-5">
          {orders.length === 0 ? (
            <div className="flex min-h-[65dvh] flex-col items-center justify-center rounded-3xl border border-white/10 bg-[#1a1412] text-center">
              <CheckCircle2 className="h-14 w-14 text-emerald-400" />
              <p className="font-editorial mt-4 text-3xl font-semibold">Cuisine à jour !</p>
              <p className="mt-2 text-sm text-[#b8a99c]">
                Aucune commande en attente. Cet écran sonnera automatiquement dès la prochaine commande.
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
                    ? 'border-[#b93824] ring-1 ring-[#b93824]/40'
                    : order.status === 'preparing'
                      ? 'border-amber-500'
                      : 'border-emerald-500';

                return (
                  <article
                    key={order.id}
                    className={`flex flex-col justify-between rounded-2xl border-2 bg-[#1c1613] p-5 ${borderClass}`}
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
                        <span className="font-semibold text-[#e5a862]">
                          Créneau : {order.requested_time}
                        </span>
                        <span>· {order.customer_name}</span>
                      </div>

                      <ul className="mt-4 space-y-2.5 rounded-xl bg-black/35 p-3.5">
                        {order.items.map((it, idx) => (
                          <li key={idx} className="border-b border-white/10 pb-2 last:border-0 last:pb-0">
                            <p className="text-lg font-bold text-white">
                              <span className="text-[#e5a862]">{it.quantity}×</span> {it.name}
                            </p>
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
                                {it.cooking}
                              </p>
                            )}
                          </li>
                        ))}
                      </ul>

                      {order.notes && (
                        <div className="mt-3 rounded-xl bg-amber-500/20 px-3 py-2 text-sm font-semibold text-amber-200">
                          NOTE : {order.notes}
                        </div>
                      )}
                    </div>

                    <div className="mt-5 grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => printThermalTicket(order)}
                        className="inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/5 text-xs font-bold text-white hover:bg-white/15"
                      >
                        <Printer className="h-4 w-4" /> Ticket
                      </button>

                      {order.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => void advance(order.id, 'preparing')}
                          className="col-span-2 inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-500 text-sm font-extrabold text-black hover:bg-amber-400"
                        >
                          <Flame className="h-5 w-5" /> METTRE AU FOUR
                        </button>
                      )}
                      {order.status === 'preparing' && (
                        <button
                          type="button"
                          onClick={() => void advance(order.id, 'ready')}
                          className="col-span-2 inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-500 text-sm font-extrabold text-black hover:bg-emerald-400"
                        >
                          <CheckCircle2 className="h-5 w-5" /> MARQUER PRÊTE
                        </button>
                      )}
                      {order.status === 'ready' && (
                        <button
                          type="button"
                          onClick={() => void advance(order.id, 'completed')}
                          className="col-span-2 inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-white text-sm font-extrabold text-black hover:bg-stone-200"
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
