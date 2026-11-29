import raw from "@/data/menu.json";
import zonesRaw from "@/data/zones.json";

export type Product = { id: string; name: string; desc: string; price: number; opts: string[]; popular: boolean; veg: boolean; spicy: boolean; cat: string };
export type Category = { id: string; title: string; items: Product[] };
export const CATEGORIES: Category[] = raw.map((c) => ({ ...c, items: c.items.map((i) => ({ ...i, cat: c.id })) }));
export const PRODUCTS = CATEGORIES.flatMap((c) => c.items);
export const BY_ID = new Map(PRODUCTS.map((p) => [p.id, p]));

/** Not on any public menu: confirm with the restaurant. */
export const EXTRA_TOPPING_PRICE = 150;
export const SAUCE_TUB = 89;

export const TOPPINGS: { id: string; nl: string; en: string; veg: boolean }[] = [
  { id: "salami", nl: "Salami", en: "Salami", veg: false }, { id: "pepperoni", nl: "Pepperoni", en: "Pepperoni", veg: false },
  { id: "ham", nl: "Ham", en: "Ham", veg: false }, { id: "kip", nl: "Gegrilde kip", en: "Grilled chicken", veg: false },
  { id: "shoarma", nl: "Lamsshoarma", en: "Lamb shawarma", veg: false }, { id: "doner", nl: "Kipdöner", en: "Chicken döner", veg: false },
  { id: "tonijn", nl: "Tonijn", en: "Tuna", veg: false }, { id: "garnaal", nl: "Garnalen", en: "Prawns", veg: false },
  { id: "champignon", nl: "Champignons", en: "Mushrooms", veg: true }, { id: "paprika", nl: "Paprika", en: "Bell pepper", veg: true },
  { id: "ui", nl: "Ui", en: "Onion", veg: true }, { id: "olijf", nl: "Olijven", en: "Olives", veg: true },
  { id: "ananas", nl: "Ananas", en: "Pineapple", veg: true }, { id: "mais", nl: "Maïs", en: "Sweetcorn", veg: true },
  { id: "peper", nl: "Jalapeño", en: "Jalapeño", veg: true }, { id: "ei", nl: "Ei", en: "Egg", veg: true },
  { id: "gorgonzola", nl: "Gorgonzola", en: "Gorgonzola", veg: true }, { id: "tomaat", nl: "Kerstomaatjes", en: "Cherry tomatoes", veg: true },
];
const SAUCES = ["Knoflooksaus", "Sambalsaus", "BBQ-saus", "Mayonaise", "Ketchup", "Pindasaus", "Katjang", "Uiensaus", "Chilisaus", "Andalouse", "Samuraisaus"];

export type Group = { key: string; nl: string; en: string; required: boolean; multi: boolean; max: number; choices: { id: string; nl: string; en: string; price: number }[] };
const plain = (xs: string[], price = 0) => xs.map((x) => ({ id: x.toLowerCase(), nl: x, en: x, price }));

/** Turns the option names on the public menu into real choices. */
export function groupsFor(p: Product): Group[] {
  const out: Group[] = [];
  const add = (g: Omit<Group, "key">) => out.push({ key: `g${out.length}`, ...g });
  for (const o of p.opts) {
    if (o === "Kies je saus") add({ nl: "Kies je saus", en: "Choose your sauce", required: true, multi: false, max: 1, choices: [...plain(SAUCES), { id: "geen", nl: "Geen saus", en: "No sauce", price: 0 }] });
    else if (/saus erbij|er saus bij|^Saus$/i.test(o)) add({ nl: "Saus erbij?", en: "Add a sauce?", required: false, multi: true, max: 4, choices: plain(SAUCES, SAUCE_TUB) });
    else if (o === "Extra toppings") add({ nl: "Extra toppings", en: "Extra toppings", required: false, multi: true, max: 8, choices: TOPPINGS.map((t) => ({ id: t.id, nl: t.nl, en: t.en, price: EXTRA_TOPPING_PRICE })) });
    else if (o === "Keuze uit pasta") add({ nl: "Welke pasta?", en: "Which pasta?", required: true, multi: false, max: 1, choices: plain(["Spaghetti", "Penne"]) });
    else if (o === "Keuze" && p.cat === "schotels") add({ nl: "Patat of rijst?", en: "Fries or rice?", required: true, multi: false, max: 1, choices: [{ id: "patat", nl: "Patat", en: "Fries", price: 0 }, { id: "rijst", nl: "Rijst", en: "Rice", price: 0 }] });
    else if (o === "Keuze" && p.cat === "pasta") add({ nl: "Welke saus?", en: "Which sauce?", required: true, multi: false, max: 1, choices: [{ id: "tomaat", nl: "Tomatensaus", en: "Tomato sauce", price: 0 }, { id: "room", nl: "Roomsaus", en: "Cream sauce", price: 0 }] });
    else if (o === "Broodje erbij?") add({ nl: "Broodje erbij?", en: "Add a bun?", required: false, multi: true, max: 1, choices: [{ id: "puntje", nl: "Zacht puntje", en: "Soft bun", price: 99 }] });
    else if (o === "Kies je drankje") add({ nl: "Kies je drankje", en: "Choose your drink", required: true, multi: false, max: 1, choices: plain(p.id === "kindermenu" ? ["Capri-Sun", "Chocomel", "Fristi"] : ["Coca-Cola", "Coca-Cola Zero", "Fanta Orange", "Sprite"]) });
  }
  return out;
}

export type Picks = Record<string, string[]>;
export function priceOf(p: Product, picks: Picks): { unit: number; labels: string[] } | null {
  let unit = p.price; const labels: string[] = [];
  for (const g of groupsFor(p)) {
    const chosen = [...new Set(picks[g.key] ?? [])];
    if (chosen.length > (g.multi ? g.max : 1)) return null;
    if (g.required && chosen.length !== 1) return null;
    for (const id of chosen) { const c = g.choices.find((x) => x.id === id); if (!c) return null; unit += c.price; labels.push(g.multi ? `+ ${c.nl}` : c.nl); }
  }
  return { unit, labels };
}
export const needsChoice = (p: Product) => groupsFor(p).length > 0;

export const IMG: Record<string, string> = {};
export function imageFor(p: Product): string | null {
  const n = p.name.toLowerCase(), t = `${n} ${p.desc.toLowerCase()}`;
  const i = (x: string) => `/img/${x}.webp`;
  switch (p.cat) {
    case "schotels": return i(/falafel/.test(n) ? "falafel" : /shaslick|^kip schotel|hete kip|saté|filetto/.test(n) ? "shaslick" : "schotel");
    case "pasta": return i(/bolognese/.test(n) ? "spaghetti" : /room/.test(t) ? "cream" : "penne");
    case "turks": return i("turks");
    case "calzone": return i("calzone");
    case "pita": return /falafel/.test(n) ? i("falafel") : /lamsshoarma|döner/.test(n) ? i("doner") : null;
    case "durum": return /falafel/.test(n) ? i("falafel") : i("durum");
    case "kapsalon": return /falafel/.test(n) ? i("falafel") : i("kapsalon");
    case "snacks": return /^patat/.test(n) ? i("fries") : /hotwings/.test(n) ? i("wings") : null;
    case "burgers": return /hotwings/.test(n) ? i("wings") : /döner/.test(n) ? i("doner") : /hamburger|cheeseburger/.test(n) ? i("burger") : null;
    case "salade": return i("salad");
    case "desserts": return /tiramisu/.test(n) ? i("tiramisu") : null;
    case "dranken": return /original/.test(n) ? i("cola") : null;
    default: return null;
  }
}

export type Tier = { min: number; fee: number };
const zones = zonesRaw as { from: string; to: string; tiers: Tier[] }[];
export const normPostcode = (s: string) => s.toUpperCase().replace(/\s/g, "");
export const validPostcode = (s: string) => /^[1-9]\d{3}[A-Z]{2}$/.test(normPostcode(s));
/** Accepts 2263 or 2263HP. */
export function zoneFor(input: string): Tier[] | null {
  const pc = normPostcode(input); const full = /^\d{4}$/.test(pc) ? pc + "AA" : pc;
  if (!validPostcode(full)) return null;
  return zones.find((z) => full >= z.from && full <= z.to)?.tiers ?? null;
}
export function deliveryFor(tiers: Tier[], subtotal: number) {
  const min = tiers[0].min; const hit = [...tiers].reverse().find((t) => subtotal >= t.min);
  return { min, ok: !!hit, fee: (hit ?? tiers[0]).fee };
}
export const euro = (c: number) => new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(c / 100);
