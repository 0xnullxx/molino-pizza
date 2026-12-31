'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  Flame,
  Printer,
  ArrowLeft,
  Store,
  Truck,
  RefreshCw,
} from 'lucide-react';
import type { OrderItem, OrderStatus, OrderType } from '@/lib/types';
import { MolinoLogo } from './MolinoLogo';
import { PizzaOrderAnimation } from './PizzaOrderAnimation';

interface TrackedOrder {
  order_code: string;
  customer_name: string;
  order_type: OrderType;
  requested_time: string;
  items: OrderItem[];
  total: number;
  notes: string;
  status: OrderStatus;
  created_at: string;
}

const STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: 'pending', label: 'Préparation' },
  { key: 'preparing', label: 'Au four' },
  { key: 'ready', label: 'Prête !' },
  { key: 'completed', label: 'Remise' },
];

function formatPrice(v: number) {
  return v.toFixed(2).replace('.', ',') + ' €';
}

export function OrderTrackingClient({
  code,
  initialOrder,
  prepTime,
}: {
  code: string;
  initialOrder: TrackedOrder | null;
  prepTime: number;
  whatsappPhone?: string;
}) {
  const [order, setOrder] = useState<TrackedOrder | null>(initialOrder);
  const [demoStatus, setDemoStatus] = useState<OrderStatus | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('demo') === '1') {
        setIsDemoMode(true);
      }
    }
  }, []);

  useEffect(() => {
    if (!order || order.status === 'completed' || order.status === 'cancelled') return;
    const id = setInterval(async () => {
      try {
        const res = await fetch(`/api/orders/track/${encodeURIComponent(code)}`);
        if (res.ok) {
          const data = await res.json();
          if (data.order) setOrder(data.order);
        }
      } catch {
        // ignore transient errors
      }
    }, 8000);
    return () => clearInterval(id);
  }, [code, order]);

  if (!order) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#fbf9f6] px-4 text-center">
        <MolinoLogo size={56} />
        <h1 className="font-editorial mt-4 text-3xl font-semibold text-[#141210]">
          Commande introuvable
        </h1>
        <p className="mt-2 text-sm text-[#665e57]">
          Le code <strong className="font-mono">{code}</strong> ne correspond à aucune commande.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#141210] px-5 py-2.5 text-xs font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Retour à Molino Pizza
        </Link>
      </div>
    );
  }

  const activeStatus = demoStatus ?? order.status;
  const currentIdx = STEPS.findIndex((s) => s.key === activeStatus);

  return (
    <div className="min-h-dvh bg-[#fbf9f6] px-4 py-8 text-[#171412] sm:py-12 print:min-h-0 print:bg-white print:p-0">
      {/* DEDICATED CRISP PRINTABLE RECEIPT (Thermal / A4 friendly) */}
      <div className="mx-auto hidden max-w-[360px] bg-white p-6 font-mono text-xs text-black print:block">
        <div className="text-center">
          <p className="text-lg font-bold tracking-widest">MOLINO PIZZA</p>
          <p className="mt-0.5">5 Rue Sauffroy · 75017 Paris</p>
          <p>Tél. : 09 53 64 87 54</p>
          <p className="mt-2 border-y border-dashed border-black py-1.5 text-sm font-bold">
            TICKET DE CAISSE · {order.order_code}
          </p>
        </div>

        <div className="mt-3 space-y-0.5 text-[11px]">
          <p>Date : {order.created_at.replace('T', ' ').slice(0, 16)}</p>
          <p>Client : {order.customer_name}</p>
          <p>
            Service : {order.order_type === 'delivery' ? 'Livraison' : 'À emporter'} ·{' '}
            {order.requested_time}
          </p>
        </div>

        <div className="my-3 border-t border-dashed border-black pt-2">
          {order.items.map((item, idx) => (
            <div key={idx} className="mb-2">
              <div className="flex justify-between font-bold">
                <span>
                  {item.quantity}x {item.name}
                </span>
                <span>{formatPrice(item.price * item.quantity)}</span>
              </div>
              {item.extras && item.extras.length > 0 && (
                <p className="pl-2 text-[10px]">
                  + {item.extras.map((e) => e.name).join(', ')}
                </p>
              )}
              {item.removed && item.removed.length > 0 && (
                <p className="pl-2 text-[10px]">SANS : {item.removed.join(', ')}</p>
              )}
              {item.cooking && item.cooking !== 'Normale' && (
                <p className="pl-2 text-[10px]">{item.cooking}</p>
              )}
            </div>
          ))}
        </div>

        {order.notes && (
          <div className="mb-3 border-t border-dashed border-black pt-2 text-[11px]">
            <strong>Note :</strong> {order.notes}
          </div>
        )}

        <div className="border-t-2 border-black pt-2">
          <div className="flex justify-between text-base font-bold">
            <span>TOTAL TTC</span>
            <span>{formatPrice(order.total)}</span>
          </div>
          <p className="mt-1 text-right text-[10px]">TVA incluse · Règlement sur place / livraison</p>
        </div>

        <div className="mt-4 border-t border-dashed border-black pt-3 text-center text-[10px]">
          <p className="font-bold">Merci pour votre visite ! Buon Appetito !</p>
          <p className="mt-0.5">Commandez en direct (-10% code DIRECT10) :</p>
          <p className="font-bold">molino.loannvnrr.fr</p>
        </div>
      </div>

      {/* SCREEN VIEW */}
      <div className="mx-auto max-w-xl print:hidden">
        <div className="mb-5 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#665e57] hover:text-[#141210]"
          >
            <ArrowLeft className="h-4 w-4" /> Retour à la carte
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs text-[#665e57]">
            <RefreshCw className="h-3.5 w-3.5" /> Suivi en direct
          </span>
        </div>

        <div className="overflow-hidden rounded-none border border-[#e7e1d8] bg-white shadow-md">
          <div className="border-b border-white/10 bg-[#141210] px-6 py-5 text-[#fbf9f6]">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <MolinoLogo size={44} />
                <div>
                  <p className="font-editorial text-2xl font-bold leading-none">Molino Pizza</p>
                  <p className="mt-1 text-xs text-[#a79c91]">
                    5 Rue Sauffroy, 75017 Paris · 09 53 64 87 54
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[11px] uppercase tracking-wider text-[#c9ab78]">Reçu n°</p>
                <p className="font-mono text-xl font-bold">{order.order_code}</p>
              </div>
            </div>
          </div>

          <PizzaOrderAnimation status={activeStatus} orderType={order.order_type} />

          {isDemoMode && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 border-b border-[#f0ebe3] bg-[#fbf9f6] px-4 py-2.5">
              <span className="mr-1 text-[11px] font-semibold text-[#665e57]">Démo :</span>
              {STEPS.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setDemoStatus(s.key)}
                  className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    activeStatus === s.key
                      ? 'bg-[#9a743b] text-white'
                      : 'border border-[#e3dcd2] bg-white text-[#4a3e37]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}

          <div className="border-b border-[#f0ebe3] px-6 py-5">
            {activeStatus !== 'cancelled' && (
              <div className="grid grid-cols-4 gap-2">
                {STEPS.map((step, idx) => {
                  const done = idx <= currentIdx;
                  const active = idx === currentIdx;
                  return (
                    <div key={step.key} className="text-center">
                      <div
                        className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold transition-colors ${
                          done
                            ? 'border-[#2f4838] bg-[#2f4838] text-white'
                            : 'border-[#e3dcd2] bg-[#fbf9f6] text-[#9b8c80]'
                        } ${active ? 'ring-4 ring-[#2f4838]/20' : ''}`}
                      >
                        {idx === 1 ? (
                          <Flame className="h-4 w-4" />
                        ) : done ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          idx + 1
                        )}
                      </div>
                      <p
                        className={`mt-1.5 text-xs font-semibold ${
                          done ? 'text-[#141210]' : 'text-[#837970]'
                        }`}
                      >
                        {step.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs text-[#5a514a]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fbf9f6] px-3 py-1 font-medium">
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
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fbf9f6] px-3 py-1 font-medium">
                <Clock className="h-3.5 w-3.5 text-[#9a743b]" /> Créneau : {order.requested_time} (~
                {prepTime} min)
              </span>
            </div>
          </div>

          <div className="px-6 py-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#837970]">
              Client : {order.customer_name}
            </p>

            <ul className="mt-4 divide-y divide-[#f0ebe3]">
              {order.items.map((item, idx) => (
                <li key={idx} className="py-3">
                  <div className="flex items-start justify-between gap-3 text-sm">
                    <div>
                      <p className="font-semibold text-[#141210]">
                        {item.quantity}× {item.name}
                      </p>
                      {item.extras && item.extras.length > 0 && (
                        <p className="mt-0.5 text-xs text-[#2f4838]">
                          + {item.extras.map((e) => `${e.name} (+${formatPrice(e.price)})`).join(', ')}
                        </p>
                      )}
                      {item.removed && item.removed.length > 0 && (
                        <p className="mt-0.5 text-xs text-[#9a743b]">
                          Sans : {item.removed.join(', ')}
                        </p>
                      )}
                      {item.cooking && item.cooking !== 'Normale' && (
                        <p className="mt-0.5 text-xs text-[#665e57]">{item.cooking}</p>
                      )}
                    </div>
                    <span className="shrink-0 font-semibold tabular-nums">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>

            {order.notes && (
              <div className="mt-3 rounded-none bg-[#fbf9f6] p-3 text-xs text-[#5a514a]">
                <strong>Note :</strong> {order.notes}
              </div>
            )}

            <div className="mt-5 flex items-center justify-between border-t border-[#e7e1d8] pt-4 text-lg font-bold">
              <span>Total à régler</span>
              <span className="tabular-nums text-[#9a743b]">{formatPrice(order.total)}</span>
            </div>
            <p className="mt-1 text-right text-[11px] text-[#837970]">
              Règlement sur place ou à la livraison (CB / Espèces)
            </p>

            <div className="mt-6">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#141210] px-4 py-2.5 text-xs font-semibold text-[#141210] hover:bg-[#141210] hover:text-white"
              >
                <Printer className="h-4 w-4" /> Imprimer le ticket de caisse / PDF
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
