/** Verified facts from brandablecode.com (29 Nov 2026). The helper may not say more than this about us. */
export const BRANDABLE_FACTS = `Brandable Code: design and engineering studio for custom websites, web apps, iOS/Android apps, e-commerce/CRM and AI; also deployment, support and maintenance after launch. States 50+ products delivered.
Restaurant work: Indian Masala, France (website with online menu, table booking, ordering, owner dashboard; indianmasala.fr). Larchimede, Paris (bilingual site and reservations). Wedely (delivery platform: web, iOS, Android).
Price: quote after a first call; build, hosting and support costs are shown before any work starts; no percentage of orders. No fixed price is published.
Ownership: guests, bookings, orders and history stay the restaurant's, exportable any time; code ownership and hosting are agreed in the contract.
Contact: Tariq, info@brandablecode.com, brandablecode.com.
This concept for Pronto already shows: Pronto's full menu (163 dishes) and 64 delivery zones with minimum and cost, AI helper by text or voice, pizza maker that draws every topping, required sauce choice so nothing is forgotten, server-checked prices, live order tracking, a kitchen screen to change the status, one-tap reorder, Dutch and English, works as an app-like site on any phone.
Not in this concept yet: iDEAL, sizes, opening hours, owner dashboard, native app-store apps, receipt printer. These can be discussed. Menu and prices still need Pronto's check.`;
const DIRECT = /brandable|tariq|(wie|who)\b.{0,24}\b(maakte|maakt|gemaakt|bouwde|bouwt|gebouwd|made|built|build|makes|developed|behind|achter)\b|\b(ik ben|i'?m|i am|we zijn|wij zijn)\b.{0,16}\b(van pronto|from pronto|eigenaar|owner|de baas)|voor mijn (zaak|restaurant)|my (restaurant|business)|(website|site|app|systeem|system)\b.{0,30}\b(laten maken|kost|kosten|cost|price|prijs|kopen|buy|bouwen|build)|(kost|kosten|cost|price|prijs)\b.{0,30}\b(website|site|app|systeem|system)\b|commissie|commission|thuisbezorgd|uber ?eats|appsmen|dashboard|keukenscherm|kitchen screen|kassa|\bpos\b|bonprinter|printer|bureau|agency|referenti|portfolio|indian masala|larchimede|wedely|eigen app|own app|klantgegevens|customer data|wat kan deze (site|website)|what can this (site|website)/i;
const FOOD = /pizza|kapsalon|kip|chicken|trek|honger|hungry|eten|menu|saus|sauce|vlees|meat|burger|pasta|d[uü]r[uü]m|toetje|dessert|drank|drink/i;
/** Is this a question about the maker instead of about dinner? Follow-ups stay on topic until food comes up. */
export function aboutUs(asks: string[]) {
  const last = asks.at(-1) ?? "";
  return DIRECT.test(last) || (asks.length > 1 && !FOOD.test(last) && DIRECT.test(asks.at(-2)!));
}
export const OWNER_Q = { nl: "Ik ben van Pronto: wat kan deze site?", en: "I'm from Pronto: what can this site do?" };
export const OWNER_A = {
  nl: "Welkom! Dit is jullie eigen bestelsite: jullie 163 gerechten, bezorgkosten per postcode, een pizzamaker en een keuzehulp die een hele bestelling samenstelt. Saus vergeten kan niet meer, want die keuze is verplicht. Probeer het: plaats een testbestelling en zet hem in het keukenscherm op 'in de oven'. De klant ziet dat live.",
  en: "Welcome! This is your own ordering site: your 163 dishes, delivery cost per postcode, a pizza maker and a helper that builds a whole order. No more forgotten sauce, because that choice is required. Try it: place a test order and set it to 'in the oven' on the kitchen screen. The customer sees it live.",
};
export const OWNER_NEXT = { nl: ["Wie is Brandable Code?", "Wat kost zo'n site?", "Van wie zijn de klantgegevens?"], en: ["Who is Brandable Code?", "What does a site like this cost?", "Who owns the customer data?"] };

/** Comparisons get a fixed answer: we do not know the restaurant's contracts elsewhere. */
export const COMPARE = /thuisbezorgd|uber ?eats|deliveroo|appsmen|sneleten|beter dan|better than|vergelijk|compare|concurrent|competitor|commissie|commission/i;
export const COMPARE_A = {
  nl: "Jullie afspraken bij andere partijen ken ik niet, dus een eerlijke vergelijking kan ik hier niet maken. Wat ik wel weet: bij Brandable Code betaal je geen percentage van je bestellingen, zie je alle kosten vooraf en blijven gast- en bestelgegevens van jullie. Tariq legt de cijfers graag naast wat jullie nu betalen.",
  en: "I don't know your agreements elsewhere, so I can't make a fair comparison here. What I do know: with Brandable Code you pay no percentage of your orders, you see all costs upfront, and guest and order data stay yours. Tariq can set the numbers next to what you pay now.",
};
