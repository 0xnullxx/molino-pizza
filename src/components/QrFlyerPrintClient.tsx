'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Printer } from 'lucide-react';
import { MolinoLogo } from './MolinoLogo';

export function QrFlyerPrintClient() {
  return (
    <div className="min-h-dvh bg-[#fbf9f6] p-6 text-[#141210] print:bg-white print:p-0">
      <div className="mx-auto mb-6 flex max-w-4xl items-center justify-between print:hidden">
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 rounded-full border border-[#e3dcd2] bg-white px-4 py-2 text-xs font-semibold hover:bg-[#fbf9f6]"
        >
          <ArrowLeft className="h-4 w-4" /> Retour Admin
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#9a743b] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#7d5c2b]"
        >
          <Printer className="h-4 w-4" /> Imprimer la planche A4 (4 flyers à découper)
        </button>
      </div>

      {/* 4-up A4 cut-out grid */}
      <div className="mx-auto grid max-w-4xl grid-cols-2 gap-4 print:max-w-none print:gap-3 print:p-2">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="flex flex-col items-center justify-between rounded-none border-2 border-dashed border-[#bfa993] bg-white p-6 text-center print:break-inside-avoid print:border-[#999]"
          >
            <div className="flex items-center gap-2.5">
              <MolinoLogo size={38} />
              <div className="text-left">
                <p className="font-editorial text-2xl font-bold leading-none text-[#141210]">
                  Molino Pizza
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#665e57]">
                  5 Rue Sauffroy · Paris 17e
                </p>
              </div>
            </div>

            <div className="mt-3 rounded-full bg-[#9a743b] px-3.5 py-1 text-xs font-bold uppercase tracking-wide text-white">
              -10 % sur votre prochaine commande directe
            </div>

            <div className="my-3 rounded-none border border-[#e7e1d8] bg-white p-2">
              <img
                src="/api/qrcode"
                alt="QR Code Molino Pizza -10% DIRECT10"
                className="h-40 w-40"
              />
            </div>

            <p className="text-xs font-semibold text-[#141210]">
              Scannez ou rendez-vous sur <strong>molino.loannvnrr.fr</strong>
            </p>
            <p className="mt-1 text-xs text-[#5a514a]">
              Code promo :{' '}
              <span className="rounded border border-[#141210] px-2 py-0.5 font-mono font-bold text-[#141210]">
                DIRECT10
              </span>
            </p>
            <p className="mt-1.5 text-[10px] text-[#7a6b60]">
              Sur place, à emporter ou livraison · 09 53 64 87 54 · 10ᵉ pizza offerte
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
