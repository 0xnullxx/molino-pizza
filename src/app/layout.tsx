import type { Metadata } from 'next';
import './globals.css';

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
    <html lang="fr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;0,6..96,600;0,6..96,700;1,6..96,400;1,6..96,500&family=Jost:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-dvh antialiased selection:bg-[#141210] selection:text-[#fbf9f6]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Restaurant',
              name: 'Molino Pizza',
              servesCuisine: ['Italienne', 'Pizza artisanale'],
              priceRange: '€€',
              telephone: '+33953648754',
              address: {
                '@type': 'PostalAddress',
                streetAddress: '5 Rue Sauffroy',
                addressLocality: 'Paris',
                postalCode: '75017',
                addressCountry: 'FR',
              },
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: '4.8',
                reviewCount: '250',
              },
              url: 'https://molino.loannvnrr.fr',
            }),
          }}
        />
        {children}
      </body>
    </html>
  );
}
