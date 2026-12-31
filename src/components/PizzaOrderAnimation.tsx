'use client';

import React from 'react';
import type { OrderStatus, OrderType } from '@/lib/types';

interface PizzaOrderAnimationProps {
  status: OrderStatus;
  orderType: OrderType;
}

const STAGE_COPY: Record<OrderStatus, { eyebrow: string; title: string; subtitle: string }> = {
  pending: {
    eyebrow: 'Étape 1 · En préparation',
    title: 'Votre pizza prend forme',
    subtitle: 'Le pizzaiolo façonne la pâte maturée 48h, nappe la sauce San Marzano et ajoute les garnitures fraîches.',
  },
  preparing: {
    eyebrow: 'Étape 2 · Four à 450°C',
    title: 'Cuisson au four en cours',
    subtitle: 'La pâte dore et gonfle, la mozzarella fior di latte fond délicatement… encore quelques instants !',
  },
  ready: {
    eyebrow: 'Étape 3 · Sortie du four',
    title: 'Votre commande est prête !',
    subtitle: 'Bien chaude et parfumée dans sa boîte Molino Pizza.',
  },
  completed: {
    eyebrow: 'Étape 4 · Buon Appetito',
    title: 'Commande remise',
    subtitle: 'Merci pour votre commande chez Molino Pizza. Bon appétit !',
  },
  cancelled: {
    eyebrow: 'Commande annulée',
    title: 'Cette commande a été annulée',
    subtitle: 'Appelez-nous au 09 53 64 87 54 pour toute question.',
  },
};

export function PizzaOrderAnimation({ status, orderType }: PizzaOrderAnimationProps) {
  const copy = STAGE_COPY[status];
  const readySubtitle =
    status === 'ready'
      ? orderType === 'delivery'
        ? 'Bien chaude dans sa boîte — prête pour la livraison vers chez vous !'
        : 'Bien chaude et parfumée — elle vous attend au comptoir au 5 Rue Sauffroy !'
      : copy.subtitle;

  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-[#211916] to-[#17110f] px-6 py-7 text-center text-[#faf6f0]">
      {/* Warm ambient backdrop glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          background:
            status === 'preparing'
              ? 'radial-gradient(circle at 50% 42%, rgba(232,102,42,0.55), transparent 62%)'
              : status === 'ready' || status === 'completed'
                ? 'radial-gradient(circle at 50% 42%, rgba(53,84,59,0.5), transparent 62%)'
                : 'radial-gradient(circle at 50% 42%, rgba(217,160,91,0.38), transparent 62%)',
        }}
      />

      {/* Animated Scene Canvas */}
      <div className="relative mx-auto flex h-48 w-full max-w-[320px] items-center justify-center">
        {/* STAGE 1: BUILDING THE PIZZA */}
        {status === 'pending' && (
          <svg viewBox="0 0 320 200" className="h-full w-full" role="img" aria-label="Animation de la pizza en cours de préparation">
            {/* Marble/wood table surface */}
            <ellipse cx="160" cy="156" rx="118" ry="22" fill="#2c211c" />
            <ellipse cx="160" cy="152" rx="108" ry="18" fill="#3a2b24" stroke="#5b4539" strokeWidth="1" />

            {/* Pizza dough stretching */}
            <g className="anim-dough">
              <ellipse cx="160" cy="112" rx="74" ry="52" fill="#e6b97a" stroke="#c8924d" strokeWidth="5" />
              <ellipse cx="160" cy="112" rx="64" ry="43" fill="#f2d2a0" />
            </g>

            {/* San Marzano tomato sauce spreading */}
            <g className="anim-sauce">
              <ellipse cx="160" cy="112" rx="57" ry="37" fill="#b93824" />
              <ellipse cx="152" cy="105" rx="34" ry="18" fill="#cf452e" opacity="0.55" />
            </g>

            {/* Mozzarella fior di latte dropping in */}
            <g className="anim-drop-1">
              <ellipse cx="132" cy="102" rx="13" ry="9" fill="#fffaf0" />
              <ellipse cx="184" cy="104" rx="14" ry="9.5" fill="#fffaf0" />
              <ellipse cx="158" cy="126" rx="15" ry="9.5" fill="#fffaf0" />
              <ellipse cx="156" cy="92" rx="12" ry="8" fill="#fffaf0" />
              <ellipse cx="132" cy="123" rx="11" ry="7.5" fill="#fffaf0" />
              <ellipse cx="187" cy="122" rx="11.5" ry="7.5" fill="#fffaf0" />
            </g>

            {/* Pepperoni & cherry tomatoes dropping in */}
            <g className="anim-drop-2">
              <circle cx="144" cy="114" r="7.5" fill="#8f1e14" stroke="#b93824" strokeWidth="1.2" />
              <circle cx="174" cy="114" r="7.5" fill="#8f1e14" stroke="#b93824" strokeWidth="1.2" />
              <circle cx="162" cy="102" r="7" fill="#8f1e14" stroke="#b93824" strokeWidth="1.2" />
              <circle cx="122" cy="112" r="5" fill="#231a1f" />
              <circle cx="195" cy="111" r="5" fill="#231a1f" />
              <circle cx="160" cy="137" r="4.5" fill="#231a1f" />
            </g>

            {/* Fresh basil leaves & burrata finishing touch */}
            <g className="anim-drop-3">
              <ellipse cx="160" cy="111" rx="14" ry="10.5" fill="#fffdf8" stroke="#eadcc8" strokeWidth="1.2" />
              <path d="M160 102 C168 97 175 103 169 109 C164 111 160 107 160 102 Z" fill="#35543b" />
              <path d="M159 103 C151 98 145 104 150 110 C155 112 159 108 159 103 Z" fill="#46704e" />
              <path d="M138 96 C144 91 149 95 145 100 Z" fill="#35543b" />
              <path d="M180 128 C186 123 191 127 187 132 Z" fill="#35543b" />
            </g>

            {/* Floating flour sparkles */}
            <circle cx="88" cy="76" r="2.2" fill="#f5e6cf" className="anim-ember-1" />
            <circle cx="232" cy="82" r="1.8" fill="#f5e6cf" className="anim-ember-2" />
            <circle cx="160" cy="52" r="2" fill="#f5e6cf" className="anim-ember-3" />
          </svg>
        )}

        {/* STAGE 2: WOOD-FIRED OVEN AT 450°C */}
        {status === 'preparing' && (
          <svg viewBox="0 0 320 200" className="h-full w-full" role="img" aria-label="Animation du four à pizza à 450 degrés">
            {/* Oven outer dome */}
            <path
              d="M52 164 V104 C52 46 98 16 160 16 C222 16 268 46 268 104 V164 Z"
              fill="#3b261e"
              stroke="#7c4f3b"
              strokeWidth="2.5"
            />
            {/* Brick arch accent */}
            <path
              d="M84 164 V112 C84 72 116 46 160 46 C204 46 236 72 236 112 V164"
              fill="none"
              stroke="#b95634"
              strokeWidth="9"
              strokeDasharray="16 5"
              opacity="0.7"
            />

            {/* Oven glowing interior */}
            <path
              d="M94 164 V114 C94 78 122 56 160 56 C198 56 226 78 226 114 V164 Z"
              fill="#1b0d08"
            />
            <ellipse cx="160" cy="122" rx="60" ry="44" fill="#e85d24" className="anim-glow" opacity="0.55" />

            {/* Dancing flames inside oven */}
            <path
              d="M116 150 C108 126 120 102 128 90 C134 106 142 122 135 150 Z"
              fill="#f07b26"
              className="anim-flame-1"
            />
            <path
              d="M148 148 C140 120 154 92 162 78 C170 98 178 118 170 148 Z"
              fill="#ffae34"
              className="anim-flame-2"
            />
            <path
              d="M185 150 C178 126 190 104 198 94 C205 110 210 128 202 150 Z"
              fill="#e04f22"
              className="anim-flame-3"
            />

            {/* Pizza baking on wooden peel */}
            <g className="anim-peel">
              {/* Peel handle */}
              <rect x="20" y="153" width="90" height="7" rx="3.5" fill="#a87644" />
              <ellipse cx="160" cy="154" rx="52" ry="12" fill="#8b5d34" />
              {/* Pizza bubbling */}
              <ellipse cx="160" cy="149" rx="44" ry="10" fill="#e0a458" stroke="#995b24" strokeWidth="2" />
              <ellipse cx="160" cy="148" rx="36" ry="7" fill="#b93824" />
              <ellipse cx="148" cy="148" rx="8" ry="3" fill="#fff6e0" />
              <ellipse cx="166" cy="147" rx="9" ry="3" fill="#fff6e0" />
              <ellipse cx="177" cy="149" rx="6" ry="2.2" fill="#fff6e0" />
            </g>

            {/* Oven hearth ledge */}
            <rect x="40" y="162" width="240" height="12" rx="6" fill="#594238" stroke="#856556" strokeWidth="1.2" />

            {/* Rising embers */}
            <circle cx="132" cy="118" r="2.4" fill="#ffd275" className="anim-ember-1" />
            <circle cx="164" cy="110" r="2" fill="#ff9642" className="anim-ember-2" />
            <circle cx="188" cy="122" r="2.2" fill="#ffd275" className="anim-ember-3" />

            {/* 450°C badge */}
            <g transform="translate(212, 22)">
              <rect x="0" y="0" width="60" height="24" rx="12" fill="#b93824" />
              <text x="30" y="16" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700">
                450°C
              </text>
            </g>
          </svg>
        )}

        {/* STAGE 3: STEAMING HOT PIZZA BOX READY */}
        {status === 'ready' && (
          <svg viewBox="0 0 320 200" className="h-full w-full" role="img" aria-label="Boîte Molino Pizza chaude et prête">
            {/* Rising aromatic steam */}
            <path
              d="M126 86 C120 72 134 62 126 48"
              fill="none"
              stroke="#f5e6cf"
              strokeWidth="3"
              strokeLinecap="round"
              className="anim-steam-1"
            />
            <path
              d="M160 80 C154 64 168 54 160 38"
              fill="none"
              stroke="#f5e6cf"
              strokeWidth="3.5"
              strokeLinecap="round"
              className="anim-steam-2"
            />
            <path
              d="M194 86 C188 72 202 62 194 48"
              fill="none"
              stroke="#f5e6cf"
              strokeWidth="3"
              strokeLinecap="round"
              className="anim-steam-3"
            />

            {/* Floating artisan pizza box */}
            <g className="anim-float">
              {/* Shadow */}
              <ellipse cx="160" cy="164" rx="96" ry="14" fill="#0d0908" opacity="0.65" />
              {/* Box base */}
              <polygon points="74,116 160,146 246,116 246,138 160,168 74,138" fill="#d9c6ae" stroke="#a68d70" strokeWidth="1.5" />
              {/* Box lid */}
              <polygon points="70,114 160,84 250,114 160,144" fill="#f3e6d3" stroke="#c7ae91" strokeWidth="1.8" />
              {/* Molino emblem stamp on lid */}
              <ellipse cx="160" cy="114" rx="32" ry="14" fill="#1a1412" stroke="#d9a05b" strokeWidth="1.5" />
              <text x="160" y="118" textAnchor="middle" fill="#faf6f0" fontSize="10" fontWeight="700" letterSpacing="1.5">
                MOLINO
              </text>
              {/* Italian tricolor stripe */}
              <rect x="136" y="129" width="16" height="3" fill="#35543b" />
              <rect x="152" y="129" width="16" height="3" fill="#ffffff" />
              <rect x="168" y="129" width="16" height="3" fill="#b93824" />
            </g>

            {/* Ready check badge */}
            <g transform="translate(216, 48)">
              <circle cx="18" cy="18" r="18" fill="#35543b" stroke="#9ad1a3" strokeWidth="2" />
              <path d="M11 18 L16 23 L26 13" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </svg>
        )}

        {/* STAGE 4: COMPLETED / SERVED */}
        {status === 'completed' && (
          <svg viewBox="0 0 320 200" className="h-full w-full" role="img" aria-label="Pizza servie, bon appétit">
            <g className="anim-float">
              <ellipse cx="160" cy="112" rx="70" ry="48" fill="#e0a458" stroke="#c88d42" strokeWidth="4" />
              <ellipse cx="160" cy="112" rx="58" ry="38" fill="#b93824" />
              {/* Slice lines */}
              <line x1="102" y1="112" x2="218" y2="112" stroke="#2c1912" strokeWidth="1.5" opacity="0.45" />
              <line x1="160" y1="74" x2="160" y2="150" stroke="#2c1912" strokeWidth="1.5" opacity="0.45" />
              {/* Mozzarella & basil */}
              <ellipse cx="136" cy="98" rx="11" ry="7" fill="#fffaf0" />
              <ellipse cx="184" cy="98" rx="11" ry="7" fill="#fffaf0" />
              <ellipse cx="136" cy="126" rx="11" ry="7" fill="#fffaf0" />
              <ellipse cx="184" cy="126" rx="11" ry="7" fill="#fffaf0" />
              <circle cx="160" cy="112" r="11" fill="#fffdf8" />
              <path d="M160 104 C168 99 173 105 168 110 Z" fill="#35543b" />
            </g>
            <circle cx="92" cy="70" r="3" fill="#e5a862" className="anim-ember-1" />
            <circle cx="228" cy="72" r="3" fill="#e5a862" className="anim-ember-2" />
          </svg>
        )}

        {/* CANCELLED */}
        {status === 'cancelled' && (
          <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-rose-400/50 bg-rose-950/50 text-3xl font-bold text-rose-300">
            ×
          </div>
        )}
      </div>

      {/* Live Stage Caption */}
      <div className="relative mt-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#e5a862]">
          {copy.eyebrow}
        </p>
        <h2 className="font-editorial mt-1 text-3xl font-semibold text-[#faf6f0]">
          {copy.title}
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#d7cbc0]">
          {readySubtitle}
        </p>
      </div>
    </div>
  );
}
