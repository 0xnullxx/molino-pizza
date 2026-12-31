import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Molino Pizza · Paris 17e',
    short_name: 'Molino Pizza',
    description: 'Pizzeria artisanale italienne au 5 Rue Sauffroy, Paris 17e — Commande, Réservation & Espace Cuisine.',
    start_url: '/',
    display: 'standalone',
    background_color: '#1a1412',
    theme_color: '#1a1412',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
