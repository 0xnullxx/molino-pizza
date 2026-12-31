'use client';

import { useEffect, useState } from 'react';
import type { MenuItem } from './types';

export type Lang = 'fr' | 'en';

const STORAGE_KEY = 'molino_lang';

export function useLang(): [Lang, (next: Lang) => void] {
  const [lang, setLangState] = useState<Lang>('fr');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'fr') {
        setLangState(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function setLang(next: Lang) {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }

  return [lang, setLang];
}

// Menu item translations (matched by French name in DB)
const MENU_EN: Record<string, { name?: string; description: string; badge?: string }> = {
  'Formule Solo Molino': {
    name: 'Solo Molino Set Menu',
    description:
      '1 Classic Pizza of your choice + 1 Drink (33cl/50cl) + 1 Homemade Dessert (Tiramisu or Cannoli).',
    badge: 'Value',
  },
  'Formule Duo Soirée': {
    name: 'Duo Evening Set Menu',
    description:
      '2 Pizzas of your choice (Classics or Signatures) + 2 Drinks + 1 Tiramisu or Cannoli Trio to share.',
    badge: 'Popular',
  },
  'Formule Famille & Amis': {
    name: 'Family & Friends Set Menu',
    description:
      '3 Pizzas of your choice + 1 Nutella Pizza (26 cm) + 3 Cold Drinks. Ideal for 3 to 4 guests.',
    badge: 'To share',
  },
  'Bresaola Burrata': {
    name: 'Bresaola Burrata',
    description:
      'San Marzano tomato sauce, fior di latte mozzarella, cured bresaola, creamy Puglia burrata, basil pesto, cherry tomatoes, wild rocket, aged parmesan shavings, olive oil drizzle, oregano.',
    badge: 'Signature',
  },
  Burrata: {
    name: 'Burrata',
    description:
      'Tomato sauce, fior di latte mozzarella, whole fresh burrata, cherry tomatoes, homemade basil pesto, fresh wild rocket.',
    badge: 'Best-seller',
  },
  'Honey Pepperoni': {
    name: 'Honey Pepperoni',
    description:
      'Tomato sauce, melted mozzarella, crispy pepperoni, lightly spiced hot honey drizzle, Sicilian oregano.',
    badge: 'House favorite',
  },
  Azzurra: {
    name: 'Azzurra',
    description:
      'Light cream base, fior di latte mozzarella, Gorgonzola DOP, toasted walnuts, wild rocket, aged parmesan shavings.',
    badge: 'Signature',
  },
  'Los Pollos': {
    name: 'Los Pollos',
    description:
      'Tomato sauce or crème fraîche, mozzarella, roasted marinated chicken strips, crisp bell peppers, red onions, oregano.',
  },
  Margherita: {
    name: 'Margherita',
    description:
      'San Marzano tomato sauce, fior di latte mozzarella, Taggiasca olives, fresh basil, oregano.',
    badge: 'Classic',
  },
  Reine: {
    name: 'Reine (Ham & Mushroom)',
    description:
      'Tomato sauce, fior di latte mozzarella, Italian cooked ham, fresh button mushrooms, oregano.',
  },
  'Quatre Fromages': {
    name: 'Four Cheeses DOP',
    description:
      'Gorgonzola DOP cream, fior di latte mozzarella, Taleggio DOP, goat cheese, oregano.',
    badge: 'DOP Cheeses',
  },
  Calzone: {
    name: 'Calzone',
    description:
      'Traditional folded pizza: tomato sauce, melted mozzarella, Italian cooked ham, free-range egg, oregano.',
  },
  Carbonara: {
    name: 'Carbonara',
    description:
      'Crème fraîche, mozzarella, golden smoked pancetta lardons, runny egg, grated parmesan, freshly cracked black pepper.',
  },
  'Chèvre Miel Bio': {
    name: 'Organic Goat Cheese & Honey',
    description:
      'Crème fraîche, fior di latte mozzarella, aged goat cheese log, organic blossom honey, oregano.',
    badge: 'Best-seller',
  },
  Végétarienne: {
    name: 'Vegetarian',
    description:
      'Tomato sauce, mozzarella, seasonal grilled vegetables, fresh mushrooms, bell peppers, Taggiasca olives.',
  },
  'Quatre Saisons': {
    name: 'Four Seasons',
    description:
      'Tomato sauce, mozzarella, Italian cooked ham, fresh mushrooms, artichoke hearts, Taggiasca olives, oregano.',
  },
  Orientale: {
    name: 'Orientale',
    description:
      'Tomato sauce, mozzarella, grilled spiced merguez sausage, sweet bell peppers, red onions, black olives, oregano.',
  },
  'Tiramisu Cacao Maison': {
    name: 'Homemade Cocoa Tiramisu',
    description:
      'Family recipe with velvety mascarpone, Italian espresso-soaked savoiardi biscuits and bitter cocoa.',
    badge: 'Homemade',
  },
  'Cannoli Siciliens Ricotta & Pistache': {
    name: 'Sicilian Ricotta & Pistachio Cannoli',
    description:
      'Trio of crisp pastry shells filled to order with sweet ricotta and crushed Sicilian pistachios (3 pcs).',
    badge: 'Specialty',
  },
  'Pizza au Nutella (26 cm)': {
    name: 'Nutella Pizza (26 cm)',
    description:
      'Thin golden wood-style crust generously topped with melted Nutella and toasted hazelnut crumble.',
    badge: 'To share',
  },
  'San Pellegrino (50 cl)': {
    name: 'San Pellegrino (50 cl)',
    description: 'Italian sparkling natural mineral water.',
  },
  'Acqua Panna (50 cl)': {
    name: 'Acqua Panna (50 cl)',
    description: 'Tuscan still natural mineral water.',
  },
  'Coca-Cola / Coca-Cola Zero (33 cl)': {
    name: 'Coca-Cola / Coca-Cola Zero (33 cl)',
    description: 'Chilled 33 cl can.',
  },
  'Birra Moretti (33 cl)': {
    name: 'Birra Moretti (33 cl)',
    description: 'Traditional Italian lager beer.',
    badge: 'Italy',
  },
};

const BADGE_EN: Record<string, string> = {
  Signature: 'Signature',
  'Best-seller': 'Best-seller',
  'Coup de cœur': 'House favorite',
  Classique: 'Classic',
  'Fromages DOP': 'DOP Cheeses',
  'Fait maison': 'Homemade',
  Spécialité: 'Specialty',
  'À partager': 'To share',
  Italie: 'Italy',
  Économie: 'Value',
  Populaire: 'Popular',
};

const TOPPING_EN: Record<string, string> = {
  'Burrata fraîche des Pouilles': 'Fresh Puglia Burrata',
  'Bresaola italienne': 'Italian Bresaola',
  'Gorgonzola DOP': 'Gorgonzola DOP',
  'Fromage de chèvre': 'Goat cheese',
  'Jambon blanc italien': 'Italian cooked ham',
  'Pepperoni croustillant': 'Crispy pepperoni',
  'Pesto de basilic maison': 'Homemade basil pesto',
  'Champignons frais': 'Fresh mushrooms',
  'Œuf fermier': 'Free-range egg',
  'Roquette fraîche': 'Fresh wild rocket',
  'Olives Taggiasca': 'Taggiasca olives',
  'Filet de miel bio / pimenté': 'Organic / hot honey drizzle',
};

const INGREDIENT_EN: Record<string, string> = {
  Bresaola: 'Bresaola',
  Burrata: 'Burrata',
  'Burrata fraîche': 'Fresh burrata',
  'Pesto de basilic': 'Basil pesto',
  'Tomates cerises': 'Cherry tomatoes',
  Roquette: 'Wild rocket',
  Parmesan: 'Parmesan',
  Origan: 'Oregano',
  Pepperoni: 'Pepperoni',
  'Miel pimenté': 'Hot honey',
  'Gorgonzola DOP': 'Gorgonzola DOP',
  Noix: 'Walnuts',
  'Poulet mariné': 'Marinated chicken',
  Poivrons: 'Bell peppers',
  'Oignons rouges': 'Red onions',
  'Olives Taggiasca': 'Taggiasca olives',
  'Basilic frais': 'Fresh basil',
  'Jambon blanc': 'Italian ham',
  'Champignons frais': 'Fresh mushrooms',
  Champignons: 'Mushrooms',
  'Taleggio DOP': 'Taleggio DOP',
  Chèvre: 'Goat cheese',
  'Fromage de chèvre': 'Goat cheese',
  'Œuf fermier': 'Free-range egg',
  Œuf: 'Egg',
  'Lardons fumés': 'Smoked lardons',
  'Poivre noir': 'Black pepper',
  'Miel bio': 'Organic honey',
  'Légumes grillés': 'Grilled vegetables',
  Artichauts: 'Artichokes',
  Merguez: 'Merguez sausage',
  'Olives noires': 'Black olives',
  Noisettes: 'Hazelnuts',
};

const ALLERGEN_EN: Record<string, string> = {
  Gluten: 'Gluten',
  Lait: 'Dairy',
  Œuf: 'Egg',
  'Fruits à coque': 'Tree nuts',
};

const COOKING_EN: Record<string, string> = {
  Normale: 'Regular',
  'Bien cuite': 'Well done',
  'Coupée en 8 parts': 'Cut into 8 slices',
};

export function translateMenuName(name: string, lang: Lang): string {
  if (lang === 'fr') return name;
  return MENU_EN[name]?.name || name;
}

export function translateMenuDesc(item: MenuItem, lang: Lang): string {
  if (lang === 'fr') return item.description;
  return MENU_EN[item.name]?.description || item.description;
}

export function translateBadge(badge: string | null, lang: Lang): string | null {
  if (!badge || lang === 'fr') return badge;
  return BADGE_EN[badge] || badge;
}

export function translateTopping(name: string, lang: Lang): string {
  if (lang === 'fr') return name;
  return TOPPING_EN[name] || name;
}

export function translateIngredient(ing: string, lang: Lang): string {
  if (lang === 'fr') return ing;
  return INGREDIENT_EN[ing] || ing;
}

export function translateAllergen(allergen: string, lang: Lang): string {
  if (lang === 'fr') return allergen;
  return ALLERGEN_EN[allergen] || allergen;
}

export function translateCooking(opt: string, lang: Lang): string {
  if (lang === 'fr') return opt;
  return COOKING_EN[opt] || opt;
}

export function translateTimeSlot(slot: string, lang: Lang): string {
  if (lang === 'fr') return slot;
  if (slot === 'Dès que possible') return 'As soon as possible';
  return slot;
}

export function translateBanner(message: string, lang: Lang): string {
  if (lang === 'fr' || !message) return message;
  if (message.includes('DIRECT10')) {
    return 'Code DIRECT10: 10% off your direct online order!';
  }
  return message;
}

export function translateHoursSummary(summary: string, lang: Lang): string {
  if (lang === 'fr' || !summary) return summary;
  if (summary.includes('18h30')) {
    return 'Open every evening from 6:30 PM · Mon–Wed & Sun 6:30 PM–11:30 PM · Thu–Sat 6:30 PM–12:30 AM';
  }
  return summary;
}

export function formatCurrency(value: number, lang: Lang): string {
  if (lang === 'en') {
    return `€${value.toFixed(2)}`;
  }
  return value.toFixed(2).replace('.', ',') + ' €';
}
