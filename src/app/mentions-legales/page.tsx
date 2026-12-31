import Link from 'next/link';
import { ArrowLeft, ShieldCheck, AlertCircle, Scale, FileText } from 'lucide-react';
import { MolinoLogo } from '@/components/MolinoLogo';

export const metadata = {
  title: 'Mentions légales, CGV, RGPD & Allergènes · Molino Pizza',
  description:
    'Mentions légales, conditions générales de vente, politique de confidentialité RGPD et informations allergènes de Molino Pizza (5 Rue Sauffroy, 75017 Paris).',
};

export default function LegalPage() {
  return (
    <div className="min-h-dvh bg-[#faf8f5] px-4 py-10 text-[#1d1714] sm:py-14">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6b5e55] transition-colors hover:text-[#1d1714]"
          >
            <ArrowLeft className="h-4 w-4" /> Retour à Molino Pizza
          </Link>
          <MolinoLogo size={36} />
        </div>

        <header className="border-b border-[#e6ddd2] pb-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#b93824]">
            Informations réglementaires
          </p>
          <h1 className="font-editorial mt-2 text-4xl font-semibold text-[#1a1412] sm:text-5xl">
            Mentions légales, CGV & RGPD
          </h1>
          <p className="mt-3 text-sm text-[#6b5e55]">
            Molino Pizza · 5 Rue Sauffroy, 75017 Paris · Dernière mise à jour : Décembre 2026
          </p>
        </header>

        <div className="mt-10 space-y-10 text-sm leading-relaxed text-[#3f352f]">
          {/* 1. Mentions légales */}
          <section id="mentions" className="rounded-2xl border border-[#e6ddd2] bg-white p-6 sm:p-8">
            <div className="flex items-center gap-2.5 text-[#1a1412]">
              <Scale className="h-5 w-5 text-[#b93824]" />
              <h2 className="font-editorial text-2xl font-semibold">1. Mentions légales (LCEN)</h2>
            </div>
            <div className="mt-4 space-y-2.5">
              <p>
                <strong>Éditeur du site :</strong> Molino Pizza — Restauration traditionnelle /
                Pizzeria artisanale.
              </p>
              <p>
                <strong>Adresse de l’établissement :</strong> 5 Rue Sauffroy, 75017 Paris, France.
              </p>
              <p>
                <strong>Téléphone :</strong> 09 53 64 87 54 · <strong>Email :</strong>{' '}
                commandes@loannvnrr.fr
              </p>
              <p>
                <strong>Immatriculation :</strong> RCS Paris · Numéro SIRET et numéro de TVA
                intracommunautaire disponibles sur demande en établissement ou sur facture.
              </p>
              <p>
                <strong>Hébergement :</strong> Serveur dédié auto-hébergé en France, protégé par
                chiffrement TLS/HTTPS via Cloudflare.
              </p>
            </div>
          </section>

          {/* 2. CGV */}
          <section id="cgv" className="rounded-2xl border border-[#e6ddd2] bg-white p-6 sm:p-8">
            <div className="flex items-center gap-2.5 text-[#1a1412]">
              <FileText className="h-5 w-5 text-[#b93824]" />
              <h2 className="font-editorial text-2xl font-semibold">
                2. Conditions Générales de Vente (CGV)
              </h2>
            </div>
            <div className="mt-4 space-y-2.5">
              <p>
                <strong>Prix :</strong> Tous les prix affichés sur la carte sont exprimés en euros
                (€) toutes taxes comprises (TTC), TVA française applicable incluse (10 % sur les
                produits alimentaires à consommer sur place ou à emporter, 20 % sur les boissons
                alcoolisées).
              </p>
              <p>
                <strong>Commandes & Paiement :</strong> Les commandes passées en ligne font l’objet
                d’une confirmation immédiate avec numéro de suivi. Le règlement s’effectue sur place
                au comptoir, à la livraison (CB, espèces) ou en ligne par carte bancaire lorsque
                l’option est activée.
              </p>
              <p>
                <strong>Droit de rétractation :</strong> Conformément à l’article L.221-28 4° du
                Code de la consommation, le droit de rétractation ne s’applique pas aux denrées
                alimentaires préparées à la commande et susceptibles de se détériorer rapidement.
                Pour toute modification urgente avant enfournement, appelez immédiatement le{' '}
                <strong>09 53 64 87 54</strong>.
              </p>
              <p>
                <strong>Vente d’alcool :</strong> La vente de boissons alcoolisées (ex. Birra
                Moretti) est strictement interdite aux mineurs de moins de 18 ans. L’abus d’alcool
                est dangereux pour la santé, à consommer avec modération.
              </p>
              <p>
                <strong>Médiation de la consommation :</strong> En cas de litige non résolu à
                l’amiable, le consommateur peut recourir gratuitement à un médiateur de la
                consommation conformément aux articles L.612-1 et suivants du Code de la
                consommation.
              </p>
            </div>
          </section>

          {/* 3. Allergènes INCO */}
          <section
            id="allergenes"
            className="rounded-2xl border border-[#e6ddd2] bg-white p-6 sm:p-8"
          >
            <div className="flex items-center gap-2.5 text-[#1a1412]">
              <AlertCircle className="h-5 w-5 text-[#b93824]" />
              <h2 className="font-editorial text-2xl font-semibold">
                3. Informations Allergènes (Règlement INCO 1169/2011)
              </h2>
            </div>
            <div className="mt-4 space-y-2.5">
              <p>
                Nos pizzas et desserts maison sont préparés dans une cuisine artisanale utilisant
                notamment les allergènes majeurs suivants :
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  <strong>Céréales contenant du gluten</strong> (farine de blé sur toutes les pizzas
                  et biscuits du tiramisu / cannoli).
                </li>
                <li>
                  <strong>Lait et produits à base de lait</strong> (mozzarella fior di latte,
                  burrata, gorgonzola DOP, taleggio, chèvre, parmesan, mascarpone, ricotta).
                </li>
                <li>
                  <strong>Œufs</strong> (Calzone, Carbonara, Tiramisu maison).
                </li>
                <li>
                  <strong>Fruits à coque</strong> (noix sur l’Azzurra, pistaches sur les Cannoli,
                  noisettes dans le Nutella, pignons/noix possibles dans le pesto).
                </li>
                <li>
                  <strong>Sulfites / traces éventuelles</strong> (charcuteries, olives, bières).
                </li>
              </ul>
              <p className="rounded-xl bg-[#faf8f5] p-3.5 text-xs text-[#5c4f47]">
                En cas d’allergie alimentaire sévère, merci de nous contacter par téléphone au{' '}
                <strong>09 53 64 87 54</strong> avant de passer commande.
              </p>
            </div>
          </section>

          {/* 4. RGPD & Cookies */}
          <section id="rgpd" className="rounded-2xl border border-[#e6ddd2] bg-white p-6 sm:p-8">
            <div className="flex items-center gap-2.5 text-[#1a1412]">
              <ShieldCheck className="h-5 w-5 text-[#35543b]" />
              <h2 className="font-editorial text-2xl font-semibold">
                4. Confidentialité (RGPD) & Cookies
              </h2>
            </div>
            <div className="mt-4 space-y-2.5">
              <p>
                <strong>Données collectées :</strong> Nom, numéro de téléphone, adresse email,
                adresse de livraison et historique de commandes uniquement lorsque vous passez
                commande, réservez une table ou créez un compte fidélité.
              </p>
              <p>
                <strong>Finalité :</strong> Préparation et suivi de vos commandes, confirmation de
                vos réservations, gestion de votre carte de fidélité (10ᵉ pizza offerte) et
                obligations comptables légales. Vos données ne sont jamais revendues à des tiers.
              </p>
              <p>
                <strong>Cookies :</strong> Ce site utilise uniquement des cookies techniques
                strictement nécessaires à la session de votre compte fidélité (aucun cookie
                publicitaire ni traceur tiers).
              </p>
              <p>
                <strong>Vos droits :</strong> Conformément au RGPD, vous disposez d’un droit
                d’accès, de rectification et de suppression de vos données en écrivant à{' '}
                <strong>commandes@loannvnrr.fr</strong>.
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
