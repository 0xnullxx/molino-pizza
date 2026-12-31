import type { Metadata } from 'next';
import { Cormorant_Garamond, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Molino Pizza · Pizzeria Artisanale Italienne — Paris 17e',
  description:
    'Pizzas artisanales italiennes, burrata des Pouilles, fromages DOP et desserts maison au 5 Rue Sauffroy, Paris 17e (La Fourche / Guy Môquet). Commande en ligne et réservation de table.',
  openGraph: {
    title: 'Molino Pizza · Pizzeria Artisanale — Paris 17e',
    description:
      'Commandez en ligne ou réservez votre table chez Molino Pizza, 5 Rue Sauffroy, Paris 17e.',
    locale: 'fr_FR',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={`${cormorant.variable} ${jakarta.variable}`}>
      <body className="min-h-dvh antialiased selection:bg-[#b93824] selection:text-white">
        {children}
      </body>
    </html>
  );
}
