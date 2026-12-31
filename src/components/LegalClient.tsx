'use client';

import Link from 'next/link';
import { ArrowLeft, ShieldCheck, AlertCircle, Scale, FileText } from 'lucide-react';
import { MolinoLogo } from '@/components/MolinoLogo';
import { useLang } from '@/lib/i18n';

export function LegalClient() {
  const [lang, setLang] = useLang();
  const isEn = lang === 'en';

  return (
    <div className="min-h-dvh bg-[#fbf9f6] px-4 py-10 text-[#171412] sm:py-14">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#665e57] transition-colors hover:text-[#141210]"
          >
            <ArrowLeft className="h-4 w-4" />{' '}
            {isEn ? 'Back to Molino Pizza' : 'Retour à Molino Pizza'}
          </Link>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setLang(isEn ? 'fr' : 'en')}
              className="min-h-[34px] cursor-pointer border border-[#e3dcd2] bg-white px-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5a514a] hover:border-[#141210] hover:text-[#141210]"
            >
              {isEn ? 'FR' : 'EN'}
            </button>
            <MolinoLogo size={36} />
          </div>
        </div>

        <header className="border-b border-[#e7e1d8] pb-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9a743b]">
            {isEn ? 'Regulatory Information' : 'Informations réglementaires'}
          </p>
          <h1 className="font-editorial mt-2 text-4xl font-semibold text-[#141210] sm:text-5xl">
            {isEn ? 'Legal Notice, Terms & GDPR' : 'Mentions légales, CGV & RGPD'}
          </h1>
          <p className="mt-3 text-sm text-[#665e57]">
            {isEn
              ? 'Molino Pizza · 5 Rue Sauffroy, 75017 Paris · Last updated: December 2026'
              : 'Molino Pizza · 5 Rue Sauffroy, 75017 Paris · Dernière mise à jour : Décembre 2026'}
          </p>
        </header>

        <div className="mt-10 space-y-10 text-sm leading-relaxed text-[#3f352f]">
          {/* 1. Legal Notice */}
          <section id="mentions" className="border border-[#e7e1d8] bg-white p-6 sm:p-8">
            <div className="flex items-center gap-2.5 text-[#141210]">
              <Scale className="h-5 w-5 text-[#9a743b]" />
              <h2 className="font-editorial text-2xl font-semibold">
                {isEn ? '1. Legal Notice (LCEN)' : '1. Mentions légales (LCEN)'}
              </h2>
            </div>
            <div className="mt-4 space-y-2.5">
              {isEn ? (
                <>
                  <p>
                    <strong>Publisher:</strong> Molino Pizza — Traditional Italian restaurant &
                    artisan pizzeria.
                  </p>
                  <p>
                    <strong>Restaurant address:</strong> 5 Rue Sauffroy, 75017 Paris, France.
                  </p>
                  <p>
                    <strong>Phone:</strong> 09 53 64 87 54 · <strong>Email:</strong>{' '}
                    commandes@loannvnrr.fr
                  </p>
                  <p>
                    <strong>Registration:</strong> Paris Trade Register (RCS Paris) · SIRET and
                    intra-community VAT numbers available on request at the restaurant or on
                    invoices.
                  </p>
                  <p>
                    <strong>Hosting:</strong> Dedicated self-hosted server in France, secured with
                    TLS/HTTPS encryption via Cloudflare.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    <strong>Éditeur du site :</strong> Molino Pizza — Restauration traditionnelle /
                    Pizzeria artisanale.
                  </p>
                  <p>
                    <strong>Adresse de l’établissement :</strong> 5 Rue Sauffroy, 75017 Paris,
                    France.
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
                </>
              )}
            </div>
          </section>

          {/* 2. Terms of Sale */}
          <section id="cgv" className="border border-[#e7e1d8] bg-white p-6 sm:p-8">
            <div className="flex items-center gap-2.5 text-[#141210]">
              <FileText className="h-5 w-5 text-[#9a743b]" />
              <h2 className="font-editorial text-2xl font-semibold">
                {isEn
                  ? '2. General Terms & Conditions of Sale'
                  : '2. Conditions Générales de Vente (CGV)'}
              </h2>
            </div>
            <div className="mt-4 space-y-2.5">
              {isEn ? (
                <>
                  <p>
                    <strong>Pricing:</strong> All prices displayed on the menu are in euros (€)
                    including all taxes (applicable French VAT included: 10% on food items for
                    dine-in or takeaway, 20% on alcoholic beverages).
                  </p>
                  <p>
                    <strong>Orders & Payment:</strong> Online orders receive immediate confirmation
                    with a live tracking code. Payment is made at the counter, upon delivery (card
                    or cash), or online (Stripe, PayPal, Apple Pay, Google Pay) when enabled.
                  </p>
                  <p>
                    <strong>Right of withdrawal:</strong> Under Article L.221-28 4° of the French
                    Consumer Code, the right of withdrawal does not apply to freshly prepared
                    perishable food items. For urgent changes before baking, call{' '}
                    <strong>09 53 64 87 54</strong> immediately.
                  </p>
                  <p>
                    <strong>Alcohol sales:</strong> The sale of alcoholic beverages (e.g. Birra
                    Moretti) is strictly prohibited to minors under 18. Alcohol abuse is dangerous
                    for your health; please consume responsibly.
                  </p>
                  <p>
                    <strong>Consumer mediation:</strong> In the event of an unresolved dispute,
                    consumers may use a free consumer mediation service in accordance with Articles
                    L.612-1 et seq. of the French Consumer Code.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    <strong>Prix :</strong> Tous les prix affichés sur la carte sont exprimés en
                    euros (€) toutes taxes comprises (TTC), TVA française applicable incluse (10 %
                    sur les produits alimentaires à consommer sur place ou à emporter, 20 % sur les
                    boissons alcoolisées).
                  </p>
                  <p>
                    <strong>Commandes & Paiement :</strong> Les commandes passées en ligne font
                    l’objet d’une confirmation immédiate avec numéro de suivi. Le règlement
                    s’effectue sur place au comptoir, à la livraison (CB, espèces) ou en ligne
                    (Stripe, PayPal, Apple Pay, Google Pay) lorsque l’option est activée.
                  </p>
                  <p>
                    <strong>Droit de rétractation :</strong> Conformément à l’article L.221-28 4° du
                    Code de la consommation, le droit de rétractation ne s’applique pas aux denrées
                    alimentaires préparées à la commande et susceptibles de se détériorer
                    rapidement. Pour toute modification urgente avant enfournement, appelez
                    immédiatement le <strong>09 53 64 87 54</strong>.
                  </p>
                  <p>
                    <strong>Vente d’alcool :</strong> La vente de boissons alcoolisées (ex. Birra
                    Moretti) est strictement interdite aux mineurs de moins de 18 ans. L’abus
                    d’alcool est dangereux pour la santé, à consommer avec modération.
                  </p>
                  <p>
                    <strong>Médiation de la consommation :</strong> En cas de litige non résolu à
                    l’amiable, le consommateur peut recourir gratuitement à un médiateur de la
                    consommation conformément aux articles L.612-1 et suivants du Code de la
                    consommation.
                  </p>
                </>
              )}
            </div>
          </section>

          {/* 3. Allergens */}
          <section id="allergenes" className="border border-[#e7e1d8] bg-white p-6 sm:p-8">
            <div className="flex items-center gap-2.5 text-[#141210]">
              <AlertCircle className="h-5 w-5 text-[#9a743b]" />
              <h2 className="font-editorial text-2xl font-semibold">
                {isEn
                  ? '3. Allergen Information (EU Regulation 1169/2011)'
                  : '3. Informations Allergènes (Règlement INCO 1169/2011)'}
              </h2>
            </div>
            <div className="mt-4 space-y-2.5">
              {isEn ? (
                <>
                  <p>
                    Our artisan pizzas and homemade desserts are prepared in a kitchen handling the
                    following major allergens:
                  </p>
                  <ul className="list-disc space-y-1 pl-5">
                    <li>
                      <strong>Cereals containing gluten</strong> (wheat flour in all pizzas,
                      tiramisu biscuits and cannoli shells).
                    </li>
                    <li>
                      <strong>Milk & dairy products</strong> (fior di latte mozzarella, burrata,
                      Gorgonzola DOP, Taleggio, goat cheese, parmesan, mascarpone, ricotta).
                    </li>
                    <li>
                      <strong>Eggs</strong> (Calzone, Carbonara, homemade Tiramisu).
                    </li>
                    <li>
                      <strong>Tree nuts</strong> (walnuts on Azzurra, pistachios on Cannoli,
                      hazelnuts in Nutella, pine nuts/nuts in pesto).
                    </li>
                    <li>
                      <strong>Sulfites / possible traces</strong> (cured meats, olives, beer).
                    </li>
                  </ul>
                  <p className="bg-[#fbf9f6] p-3.5 text-xs text-[#5a514a]">
                    If you have a severe food allergy, please call us at{' '}
                    <strong>09 53 64 87 54</strong> before placing your order.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    Nos pizzas et desserts maison sont préparés dans une cuisine artisanale
                    utilisant notamment les allergènes majeurs suivants :
                  </p>
                  <ul className="list-disc space-y-1 pl-5">
                    <li>
                      <strong>Céréales contenant du gluten</strong> (farine de blé sur toutes les
                      pizzas et biscuits du tiramisu / cannoli).
                    </li>
                    <li>
                      <strong>Lait et produits à base de lait</strong> (mozzarella fior di latte,
                      burrata, gorgonzola DOP, taleggio, chèvre, parmesan, mascarpone, ricotta).
                    </li>
                    <li>
                      <strong>Œufs</strong> (Calzone, Carbonara, Tiramisu maison).
                    </li>
                    <li>
                      <strong>Fruits à coque</strong> (noix sur l’Azzurra, pistaches sur les
                      Cannoli, noisettes dans le Nutella, pignons/noix possibles dans le pesto).
                    </li>
                    <li>
                      <strong>Sulfites / traces éventuelles</strong> (charcuteries, olives, bières).
                    </li>
                  </ul>
                  <p className="bg-[#fbf9f6] p-3.5 text-xs text-[#5a514a]">
                    En cas d’allergie alimentaire sévère, merci de nous contacter par téléphone au{' '}
                    <strong>09 53 64 87 54</strong> avant de passer commande.
                  </p>
                </>
              )}
            </div>
          </section>

          {/* 4. GDPR & Cookies */}
          <section id="rgpd" className="border border-[#e7e1d8] bg-white p-6 sm:p-8">
            <div className="flex items-center gap-2.5 text-[#141210]">
              <ShieldCheck className="h-5 w-5 text-[#2f4838]" />
              <h2 className="font-editorial text-2xl font-semibold">
                {isEn ? '4. Privacy (GDPR) & Cookies' : '4. Confidentialité (RGPD) & Cookies'}
              </h2>
            </div>
            <div className="mt-4 space-y-2.5">
              {isEn ? (
                <>
                  <p>
                    <strong>Data collected:</strong> Name, phone number, email address, delivery
                    address and order history only when you place an order, reserve a table or
                    create a loyalty account.
                  </p>
                  <p>
                    <strong>Purpose:</strong> Preparing and tracking your orders, confirming
                    reservations, managing your loyalty card (10th pizza free) and statutory
                    accounting obligations. Your data is never sold to third parties.
                  </p>
                  <p>
                    <strong>Cookies:</strong> This site only uses strictly necessary technical
                    cookies for your loyalty account session (no advertising cookies or third-party
                    trackers).
                  </p>
                  <p>
                    <strong>Your rights:</strong> Under the GDPR, you have the right to access,
                    rectify and delete your personal data by writing to{' '}
                    <strong>commandes@loannvnrr.fr</strong>.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    <strong>Données collectées :</strong> Nom, numéro de téléphone, adresse email,
                    adresse de livraison et historique de commandes uniquement lorsque vous passez
                    commande, réservez une table ou créez un compte fidélité.
                  </p>
                  <p>
                    <strong>Finalité :</strong> Préparation et suivi de vos commandes, confirmation
                    de vos réservations, gestion de votre carte de fidélité (10ᵉ pizza offerte) et
                    obligations comptables légales. Vos données ne sont jamais revendues à des
                    tiers.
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
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
