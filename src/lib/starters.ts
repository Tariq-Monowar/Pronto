/** Ready answers for the suggested questions: instant, and no AI tokens. */
export type Answer = { mode: "choose" | "order" | "info"; reply: string; items: { id: string; qty: number; why: string }[]; followups: string[] };
type L = { nl: string; en: string };
type Starter = { q: L; home?: boolean; mode: Answer["mode"]; reply: L; items: { id: string; qty: number; why: L }[]; followups: L[] };
export const STARTERS: Starter[] = [
  { q: { nl: "Met z'n vieren, één eet geen vlees, max € 60", en: "Four of us, one no meat, max € 60" }, home: true, mode: "order",
    reply: { nl: "Geregeld! Drie pizza's met vlees, één zonder, en knoflooksaus om te dippen.", en: "Sorted! Three pizzas with meat, one without, and garlic sauce for dipping." },
    items: [
      { id: "pizza-shoarma", qty: 1, why: { nl: "Met knoflooksaus eroverheen", en: "Topped with garlic sauce" } },
      { id: "pizza-hawai", qty: 1, why: { nl: "Zoet en hartig tegelijk", en: "Sweet and savoury" } },
      { id: "pizza-salami", qty: 1, why: { nl: "Simpel en raak", en: "Simple and spot on" } },
      { id: "pizza-funghi", qty: 1, why: { nl: "Geen vlees, wel champignons", en: "No meat, lots of mushroom" } },
      { id: "bakje-knoflooksaus", qty: 1, why: { nl: "Voor de korstjes", en: "For the crusts" } }],
    followups: [{ nl: "Liever ook kapsalon erbij", en: "Add a kapsalon instead" }, { nl: "Maak het goedkoper", en: "Make it cheaper" }, { nl: "Met toetje", en: "With dessert" }] },
  { q: { nl: "Iets pittigs met kip", en: "Something spicy with chicken" }, home: true, mode: "choose",
    reply: { nl: "Drie keer kip met pit. Hoe heet durf je?", en: "Three ways to spicy chicken. How hot do you dare?" },
    items: [
      { id: "pizza-kip-pikante", qty: 1, why: { nl: "Gegrilde kip, peper en paprika", en: "Grilled chicken, chilli and pepper" } },
      { id: "hete-kip-schotel", qty: 1, why: { nl: "Volle schotel voor grote trek", en: "Full plate for a big appetite" } },
      { id: "spicy-chicken-burger", qty: 1, why: { nl: "Krokant, met samuraisaus", en: "Crispy, with samurai sauce" } }],
    followups: [{ nl: "Nog iets goedkoper", en: "Something cheaper" }, { nl: "Wat drink ik erbij?", en: "What drink goes with it?" }] },
  { q: { nl: "Filmavond voor twee, met toetje", en: "Movie night for two, with dessert" }, home: true, mode: "order",
    reply: { nl: "Licht uit, film aan! Twee pizza's om te ruilen en tiramisu voor de aftiteling.", en: "Lights off, film on! Two pizzas to swap and tiramisu for the credits." },
    items: [
      { id: "pizza-pepperoni", qty: 1, why: { nl: "De filmklassieker", en: "The movie classic" } },
      { id: "pizza-bbq-chicken", qty: 1, why: { nl: "Rokerige bbq-saus en kip", en: "BBQ sauce and chicken" } },
      { id: "tiramisu", qty: 1, why: { nl: "Zelfgemaakt, twee lepels", en: "Homemade, two spoons" } },
      { id: "coca-cola-original-taste-330-ml", qty: 2, why: { nl: "Koud erbij", en: "Cold on the side" } }],
    followups: [{ nl: "Eén zonder vlees", en: "One without meat" }, { nl: "Onder € 35", en: "Under € 35" }] },
  { q: { nl: "Grote trek, onder € 15", en: "Very hungry, under € 15" }, mode: "choose",
    reply: { nl: "Drie echte vullers, allemaal onder de € 15. Welke wordt het?", en: "Three proper fillers, all under € 15. Which one?" },
    items: [
      { id: "kapsalon-kipdoner-groot", qty: 1, why: { nl: "Patat, kipdöner en kaas", en: "Fries, chicken döner and cheese" } },
      { id: "pizza-pronto", qty: 1, why: { nl: "Ham, salami en volop groente", en: "Ham, salami and lots of veg" } },
      { id: "cheeseburger-menu", qty: 1, why: { nl: "Met patat, saus en drankje", en: "With fries, sauce and a drink" } }],
    followups: [{ nl: "Zonder varkensvlees", en: "Without pork" }, { nl: "Onder € 10", en: "Under € 10" }] },
  { q: { nl: "Wat is lekker voor kinderen?", en: "What's good for kids?" }, mode: "choose",
    reply: { nl: "Hier krijg je lege bordjes van terug.", en: "These plates come back empty." },
    items: [
      { id: "kindermenu", qty: 1, why: { nl: "Nuggets, patat en drankje", en: "Nuggets, fries and a drink" } },
      { id: "pizza-margherita", qty: 1, why: { nl: "Om samen te delen", en: "To share" } },
      { id: "kipnuggets", qty: 1, why: { nl: "Zes stuks, saus naar keuze", en: "Six pieces, pick a sauce" } }],
    followups: [{ nl: "Voor twee kinderen", en: "For two kids" }, { nl: "Ook iets voor mij", en: "Something for me too" }] },
];
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export function starterAnswer(q: string, lang: "nl" | "en"): Answer | null {
  const s = STARTERS.find((x) => norm(x.q.nl) === norm(q) || norm(x.q.en) === norm(q));
  return s ? { mode: s.mode, reply: s.reply[lang], items: s.items.map((i) => ({ ...i, why: i.why[lang] })), followups: s.followups.map((f) => f[lang]) } : null;
}
