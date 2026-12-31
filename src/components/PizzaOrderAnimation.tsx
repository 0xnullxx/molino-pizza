'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Flame, Sparkles, CheckCircle2, ChefHat } from 'lucide-react';
import type { OrderStatus, OrderType } from '@/lib/types';
import type { Lang } from '@/lib/i18n';

interface PizzaOrderAnimationProps {
  status: OrderStatus;
  orderType: OrderType;
  lang?: Lang;
}

type StageInfo = {
  image: string;
  alt: string;
  eyebrow: string;
  badge: string;
  title: string;
  subtitle: string;
  accentColor: string;
};

const STAGE_CONFIG: Record<Lang, Record<Exclude<OrderStatus, 'cancelled'>, StageInfo>> = {
  fr: {
    pending: {
      image: '/images/track-prep.jpg',
      alt: 'Pizzaiolo façonnant la pâte fraîche et garnissant la pizza',
      eyebrow: 'Étape 1 · En préparation',
      badge: 'Pâte maturée 48h',
      title: 'Votre pizza prend forme',
      subtitle:
        'Le pizzaiolo étire votre pâte à la main, nappe la sauce San Marzano et dispose les ingrédients frais.',
      accentColor: '#e5a862',
    },
    preparing: {
      image: '/images/track-oven.jpg',
      alt: 'Pizza cuisant dans un four italien en briques à 450 degrés',
      eyebrow: 'Étape 2 · Cuisson haute température',
      badge: 'Four · 450°C',
      title: 'Votre pizza est au four !',
      subtitle:
        'La croûte dore et alvéole, la mozzarella fior di latte fond doucement… encore quelques instants !',
      accentColor: '#ff7a33',
    },
    ready: {
      image: '/images/track-ready.jpg',
      alt: 'Pizza chaude et fumante prête dans sa boîte artisanale',
      eyebrow: 'Étape 3 · Sortie du four',
      badge: 'Chaude & Prête',
      title: 'Votre commande est prête !',
      subtitle: 'Bien chaude et parfumée dans sa boîte Molino Pizza.',
      accentColor: '#66b574',
    },
    completed: {
      image: '/images/track-served.jpg',
      alt: 'Pizza italienne tranchée et servie à table',
      eyebrow: 'Étape 4 · Buon Appetito',
      badge: 'Servie',
      title: 'Bon appétit !',
      subtitle: 'Merci pour votre confiance chez Molino Pizza. À très vite Rue Sauffroy !',
      accentColor: '#e5a862',
    },
  },
  en: {
    pending: {
      image: '/images/track-prep.jpg',
      alt: 'Pizzaiolo hand-stretching fresh dough and topping the pizza',
      eyebrow: 'Step 1 · Preparation',
      badge: '48h Matured Dough',
      title: 'Your pizza is taking shape',
      subtitle:
        'Our pizzaiolo is hand-stretching your dough, ladling San Marzano tomato sauce and arranging fresh toppings.',
      accentColor: '#e5a862',
    },
    preparing: {
      image: '/images/track-oven.jpg',
      alt: 'Pizza baking in an Italian brick oven at 450 degrees',
      eyebrow: 'Step 2 · High-Heat Baking',
      badge: 'Oven · 450°C',
      title: 'Your pizza is in the oven!',
      subtitle:
        'The crust is blistering and turning golden while the fior di latte melts gently… just a few moments!',
      accentColor: '#ff7a33',
    },
    ready: {
      image: '/images/track-ready.jpg',
      alt: 'Piping hot pizza ready in its artisan box',
      eyebrow: 'Step 3 · Out of the Oven',
      badge: 'Hot & Ready',
      title: 'Your order is ready!',
      subtitle: 'Piping hot and fragrant in its Molino Pizza box.',
      accentColor: '#66b574',
    },
    completed: {
      image: '/images/track-served.jpg',
      alt: 'Italian pizza sliced and served at the table',
      eyebrow: 'Step 4 · Buon Appetito',
      badge: 'Served',
      title: 'Enjoy your meal!',
      subtitle: 'Thank you for choosing Molino Pizza. See you soon on Rue Sauffroy!',
      accentColor: '#e5a862',
    },
  },
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  hue: number;
}

export function PizzaOrderAnimation({
  status,
  orderType,
  lang = 'fr',
}: PizzaOrderAnimationProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  useEffect(() => {
    if (status === 'cancelled') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let width = (canvas.width = canvas.offsetWidth || 560);
    let height = (canvas.height = canvas.offsetHeight || 300);

    function onResize() {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth || 560;
      height = canvas.height = canvas.offsetHeight || 300;
    }
    window.addEventListener('resize', onResize);

    const count = status === 'preparing' ? 42 : status === 'ready' ? 18 : 28;
    const particles: Particle[] = [];

    function spawn(initial = false): Particle {
      if (status === 'preparing') {
        // Rising glowing wood-oven embers
        return {
          x: width * (0.15 + Math.random() * 0.7),
          y: initial ? Math.random() * height : height * (0.75 + Math.random() * 0.3),
          vx: (Math.random() - 0.5) * 0.7,
          vy: -(0.7 + Math.random() * 1.6),
          size: 1.5 + Math.random() * 3.2,
          alpha: 0.7 + Math.random() * 0.3,
          life: 0,
          maxLife: 70 + Math.random() * 90,
          hue: 20 + Math.random() * 28,
        };
      }
      if (status === 'ready') {
        // Soft billowing steam wisps rising from the hot box
        return {
          x: width * (0.28 + Math.random() * 0.44),
          y: initial ? height * (0.2 + Math.random() * 0.7) : height * (0.65 + Math.random() * 0.2),
          vx: (Math.random() - 0.5) * 0.35,
          vy: -(0.35 + Math.random() * 0.55),
          size: 22 + Math.random() * 34,
          alpha: 0.16 + Math.random() * 0.12,
          life: 0,
          maxLife: 110 + Math.random() * 90,
          hue: 38,
        };
      }
      if (status === 'pending') {
        // Sunlit fine flour dust drifting
        return {
          x: Math.random() * width,
          y: initial ? Math.random() * height : -10,
          vx: (Math.random() - 0.5) * 0.45,
          vy: 0.22 + Math.random() * 0.45,
          size: 1.2 + Math.random() * 2.5,
          alpha: 0.35 + Math.random() * 0.45,
          life: 0,
          maxLife: 120 + Math.random() * 100,
          hue: 36,
        };
      }
      // Completed: warm golden candlelit bokeh
      return {
        x: Math.random() * width,
        y: initial ? Math.random() * height : height + 10,
        vx: (Math.random() - 0.5) * 0.3,
        vy: -(0.2 + Math.random() * 0.4),
        size: 4 + Math.random() * 9,
        alpha: 0.2 + Math.random() * 0.25,
        life: 0,
        maxLife: 140 + Math.random() * 100,
        hue: 40,
      };
    }

    for (let i = 0; i < count; i++) particles.push(spawn(true));

    let rafId = 0;
    let tick = 0;

    function frame() {
      rafId = requestAnimationFrame(frame);
      if (!ctx) return;
      tick += 0.03;
      ctx.clearRect(0, 0, width, height);

      // Subtle warm firelight flicker on oven stage
      if (status === 'preparing') {
        const flicker = 0.08 + Math.sin(tick * 3.1) * 0.04 + Math.cos(tick * 5.3) * 0.03;
        const grad = ctx.createRadialGradient(
          width * 0.5,
          height * 0.65,
          10,
          width * 0.5,
          height * 0.65,
          width * 0.55
        );
        grad.addColorStop(0, `rgba(255, 118, 36, ${flicker.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255, 118, 36, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.life++;
        p.x += p.vx + Math.sin(tick + i) * 0.18;
        p.y += p.vy;

        const progress = p.life / p.maxLife;
        const fade = progress < 0.2 ? progress / 0.2 : progress > 0.75 ? (1 - progress) / 0.25 : 1;
        const currentAlpha = Math.max(0, p.alpha * fade);

        if (status === 'ready') {
          const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.size);
          g.addColorStop(0, `rgba(255, 248, 238, ${currentAlpha.toFixed(3)})`);
          g.addColorStop(1, 'rgba(255, 248, 238, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (status === 'preparing') {
          ctx.fillStyle = `hsla(${p.hue}, 100%, 66%, ${currentAlpha.toFixed(3)})`;
          ctx.shadowColor = `hsla(${p.hue}, 100%, 55%, 0.9)`;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        } else if (status === 'completed') {
          const g = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, p.size);
          g.addColorStop(0, `rgba(255, 218, 145, ${currentAlpha.toFixed(3)})`);
          g.addColorStop(1, 'rgba(255, 218, 145, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(255, 246, 232, ${currentAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        if (p.life >= p.maxLife || p.y < -40 || p.y > height + 40) {
          particles[i] = spawn(false);
        }
      }
    }

    frame();
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [status]);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 8, ry: px * 10 });
  }

  function handlePointerLeave() {
    setTilt({ rx: 0, ry: 0 });
  }

  if (status === 'cancelled') {
    return (
      <div className="bg-[#1a1412] px-6 py-10 text-center text-[#faf6f0]">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-400">
          {lang === 'en' ? 'Order cancelled' : 'Commande annulée'}
        </p>
        <h2 className="font-editorial mt-2 text-3xl font-semibold">
          {lang === 'en' ? 'This order has been cancelled' : 'Cette commande a été annulée'}
        </h2>
        <p className="mt-2 text-xs text-[#c7b9ac]">
          {lang === 'en'
            ? 'Please call us at 09 53 64 87 54 for any questions.'
            : 'Appelez-nous au 09 53 64 87 54 pour toute question.'}
        </p>
      </div>
    );
  }

  const cfg = STAGE_CONFIG[lang][status];
  const subtitle =
    status === 'ready'
      ? orderType === 'delivery'
        ? lang === 'en'
          ? 'Piping hot and fragrant — ready for delivery to your door!'
          : 'Bien chaude et fumante — prête pour la livraison vers chez vous !'
        : lang === 'en'
          ? 'Piping hot and fragrant — waiting for you at the counter at 5 Rue Sauffroy!'
          : 'Bien chaude et fumante — elle vous attend au comptoir au 5 Rue Sauffroy !'
      : cfg.subtitle;

  return (
    <div className="relative bg-[#16100e] p-4 sm:p-5">
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{
          transform: `perspective(1100px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
          transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
          transformStyle: 'preserve-3d',
        }}
        className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/15 bg-[#1d1512] shadow-2xl"
      >
        {/* Photorealistic scene with subtle 3D zoom motion */}
        <img
          key={cfg.image}
          src={cfg.image}
          alt={cfg.alt}
          className="h-full w-full scale-105 object-cover transition-all duration-700"
        />

        {/* Real-time 60fps atmospheric particle canvas (flour / embers / steam / bokeh) */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />

        {/* Cinematic vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/25"
        />

        {/* Floating 3D live HUD badge */}
        <div
          style={{ transform: 'translateZ(28px)' }}
          className="absolute top-3.5 left-3.5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/55 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md"
        >
          {status === 'preparing' ? (
            <Flame className="h-3.5 w-3.5 text-[#ff7a33]" />
          ) : status === 'ready' ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-[#66b574]" />
          ) : status === 'pending' ? (
            <ChefHat className="h-3.5 w-3.5 text-[#e5a862]" />
          ) : (
            <Sparkles className="h-3.5 w-3.5 text-[#e5a862]" />
          )}
          <span>{cfg.badge}</span>
          <span
            className="h-2 w-2 animate-pulse rounded-full"
            style={{ backgroundColor: cfg.accentColor }}
          />
        </div>

        {/* Bottom caption floating in 3D depth */}
        <div
          style={{ transform: 'translateZ(24px)' }}
          className="absolute inset-x-0 bottom-0 p-5 text-left text-[#faf6f0]"
        >
          <p
            className="text-[11px] font-bold uppercase tracking-[0.2em]"
            style={{ color: cfg.accentColor }}
          >
            {cfg.eyebrow}
          </p>
          <h2 className="font-editorial mt-0.5 text-3xl font-semibold leading-tight text-white">
            {cfg.title}
          </h2>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-[#e0d4c8]">{subtitle}</p>
        </div>
      </div>
    </div>
  );
}
