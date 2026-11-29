import { z } from "zod";
import { BY_ID, PRODUCTS, type Product } from "@/lib/menu";
import { STARTERS, starterAnswer, type Answer } from "@/lib/starters";
import { aboutUs, BRANDABLE_FACTS, COMPARE, COMPARE_A, OWNER_A, OWNER_NEXT, OWNER_Q } from "@/lib/brandable";
import { allow } from "@/lib/server/limit";
import { groqStream } from "@/lib/server/groq";

const Body = z.object({ lang: z.enum(["nl", "en"]), messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(600) })).min(1).max(12), cart: z.array(z.object({ id: z.string().max(80), qty: z.number().int().min(1).max(30) })).max(40), shown: z.array(z.string().max(80)).max(40).default([]) });

const SYN: [RegExp, RegExp][] = [
  [/chicken|kip/i, /kip|chicken|pollo/i], [/lamb|lams/i, /lams/i], [/beef|rund/i, /rund|hamburger|cheeseburger|bolognese/i], [/fish|\bvis\b|seafood|tuna|shrimp|prawn/i, /tonijn|garnalen|ansjovis|tonno/i],
  [/drink|drank|cola|fris/i, /cola|fanta|sprite|ayran|spa|capri/i], [/dessert|toetje|zoet|sweet/i, /tiramisu|baklava|brownie|magnum/i], [/\bkid|kind|child/i, /kinder|nugget|margherita|patat/i],
  [/fries|friet|patat|chips/i, /patat|kapsalon/i], [/salad|\bsla\b/i, /insalata/i], [/cheese|kaas/i, /kaas|formaggi|mozzarella/i], [/spicy|pittig|heet|\bhot\b/i, /peper|jalape|pikant|picant|hot|hete|inferno|samurai/i],
  [/group|groep|vriend|friend|famil|feest|party|personen|people|met z/i, /familie|snackbox/i], [/snack/i, /nugget|hotwing|frikandel|kaassouff|snackbox/i],
];
const VEG = /vega|vegetar|geen vlees|zonder vlees|no meat|meat.?free|meatless|without meat/i, GROUP = /\b(met z'n|personen|people|groep|group|vriend|friend|famil|waarvan|één|of (us|them|whom)|one)\b|\d+\s*(pers|people)/i;
const ALLERGY = /allerg|gluten|coeliak|coeliac|celiac|intoleran|lactose|halal|zwanger|pregnan|\bnoten|\bnuts?\b|pinda-?vrij/i;
const PORK = /geen varken|zonder varken|varkensvlees|no pork|without pork/i, OTHER = /\bander|\biets anders|different|something else|\bother\b|\belse\b/i;
const TOGETHER = /met z'n|met zijn|\b(personen|people|familie|family|vrienden|friends|feest|party|filmavond|movie night|gezin|collega)\b|we are \w+|\w+ of us|\b(voor|for) (twee|drie|vier|vijf|zes|acht|tien|two|three|four|five|six|eight|ten|\d)\b(?!\s*(€|euro))|\d+\s*(pers|man\b|people)|wij zijn|we zijn/i;
const CHEAP = /goedkoper|voordelig|cheaper|less expensive/i, WANT_SIDE = /toetje|dessert|zoet|sweet|drank|drink|saus|sauce|snack|patat|friet|fries|bijgerecht|\bside/i;
const porky = (p: Product) => /\bham\b|salami|pepperoni|worst|frikandel|mexicano|carbonara|borromea|prosciutto/i.test(`${p.name} ${p.desc}`);
const side = (p: Product) => ["sauzen", "dranken", "desserts"].includes(p.cat) || (p.cat === "snacks" && p.id !== "snackbox") || ["extra-pita", "zacht-puntje"].includes(p.id);
const EXTRAS = ["bakje-knoflooksaus", "patat-met-saus", "patat-familie-portie", "coca-cola-original-taste-330-ml", "tiramisu"];
const CORE = ["pizza-pronto", "pizza-shoarma", "pizza-salami", "kapsalon-kipdoner-groot", "durum-kipdoner", "kip-schotel", "pasta-alla-bolognese", "cheeseburger-menu", "pizza-hawai"];

/** Only the part of the menu that fits the question: this is what keeps the prompt small. */
function shortlist(all: string, last: string, shown: string[], vegOnly: boolean, together: boolean, cap: number, head: number): Product[] {
  const veg = VEG.test(all), again = OTHER.test(last) || CHEAP.test(last), vague = again || last.split(/\s+/).length < 4;
  const words = (vague ? all : last).toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length > 3 && !/^(iets|anders|lekker|zonder|onder|euro|geen|vlees|varkensvlees|meat|eten|eet|graag|vandaag|something|different)$/.test(w));
  const limit = CHEAP.test(last) ? Math.max(0, ...shown.slice(-5).flatMap((i) => { const p = BY_ID.get(i); return p && !side(p) ? [p.price] : []; })) : 0;
  const sides = together || WANT_SIDE.test(last);
  const score = (p: Product) => {
    const t = `${p.name} ${p.desc} ${p.cat}`.toLowerCase(); let s = (p.popular ? 1 : 0) + (CORE.includes(p.id) ? 2 : 0);
    for (const w of words) if (t.includes(w)) s += 4;
    for (const [x, y] of SYN) { if (x.test(last) && y.test(t)) s += 4; else if (x.test(all) && y.test(t)) s += 3; }
    if (veg && !together && p.veg && !side(p)) s += 3;
    return s;
  };
  const fits = PRODUCTS.filter((p) => (sides || !side(p)) && (!vegOnly || p.veg) && !(PORK.test(all) && porky(p)) && !(again && shown.includes(p.id)) && !(limit && !side(p) && p.price >= limit) && !(cap && !together && p.price > cap));
  // Share the budget out per person, as long as that leaves enough to choose from.
  const ph = fits.filter((p) => side(p) || p.price <= head), ok = head && ph.filter((p) => !side(p)).length >= 10 ? ph : fits;
  // At most four per category, so the choice stays varied.
  const per: Record<string, number> = {}, best: Product[] = []; let v = 0;
  for (const [, p] of ok.map((p) => [score(p), p] as const).sort((x, y) => y[0] - x[0])) { if (together && veg && !side(p) && p.veg && ++v > 5) continue; per[p.cat] = (per[p.cat] ?? 0) + 1; if (per[p.cat] <= (p.cat === "pizza" ? 6 : 4)) best.push(p); if (best.length >= (together ? 20 : 15)) break; }
  if (together && veg && v < 3) best.push(...ok.filter((p) => p.veg && !side(p) && !best.includes(p) && ["pizza", "pasta", "kapsalon"].includes(p.cat)).slice(0, 4));
  return together ? [...best, ...ok.filter((p) => EXTRAS.includes(p.id) && !best.includes(p))] : best;
}
function budgetOf(texts: string[]) {
  for (const t of [...texts].reverse()) {
    const m = t.match(/(?:max(?:imaal)?|onder(?: de)?|under|tot|budget(?: van| of)?|voor|€)\s*(?:€|euro)?\s*(\d{1,3})(?:[.,](\d{1,2}))?(?!\s*(?:pers|man\b|mensen|people|kinder))/i);
    if (m && /€|euro|max|onder|under|budget/i.test(t)) return Number(m[1]) * 100 + Number((m[2] ?? "0").padEnd(2, "0"));
  }
  return 0;
}
const NUM: Record<string, number> = { twee: 2, two: 2, tweeen: 2, drie: 3, three: 3, drieen: 3, vier: 4, four: 4, vieren: 4, vijf: 5, five: 5, vijven: 5, zes: 6, six: 6, zessen: 6, zeven: 7, seven: 7, acht: 8, eight: 8, achten: 8, tien: 10, ten: 10 };
/** How many people are eating, when they said so. */
function peopleOf(all: string) {
  const t = fold(all), m = t.match(/(?:met z'?n|met zijn|voor|for|we are|wij zijn|we zijn)\s+(\d{1,2}|[a-z]+)/g) ?? [];
  for (const x of m) { const w = x.split(/\s+/).at(-1)!, n = /^\d+$/.test(w) ? Number(w) : NUM[w]; if (n >= 2 && n <= 12) return n; }
  const k = t.match(/\b(\d{1,2}|[a-z]+)\s+(?:of us|personen|people|pers|man)\b/); const n = k ? (/^\d+$/.test(k[1]) ? Number(k[1]) : NUM[k[1]]) : 0;
  return n >= 2 && n <= 12 ? n : /filmavond voor twee|movie night for two/.test(t) ? 2 : 0;
}
const fold = (x: string) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const plain = (x: string) => fold(x).replace(/[^a-z0-9]+/g, " ").trim();
const short = (p: Product) => p.desc.toLowerCase().replace(/tomatensaus,? ?(en )?|mozzarella,? ?(en )?|, salade en saus|geleverd met patat of rijst/g, "").replace(/\s+/g, " ").trim().slice(0, 48);

const line = (o: object) => JSON.stringify(o) + "\n";
const HEAD = { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" };
const cache = new Map<string, Answer>();
const ready = (a: Answer) => new Response(line({ m: a.mode }) + line({ r: a.reply }) + a.items.map((i) => line({ i })).join("") + line({ f: a.followups }), { headers: HEAD });

/** Questions about the maker: streamed from a short fact sheet, and cached. */
async function info(lang: "nl" | "en", messages: { role: "user" | "assistant"; content: string }[], req: Request) {
  const nl = lang === "nl", last = messages.at(-1)!.content, key = `info:${lang}:${messages.filter((m) => m.role === "user").slice(-2).map((m) => plain(m.content)).join("|")}`, hit = cache.get(key);
  if (COMPARE.test(last)) return ready({ mode: "info", reply: COMPARE_A[lang], items: [], followups: OWNER_NEXT[lang].slice(0, 2) });
  if (hit) return ready(hit);
  const next = OWNER_NEXT[lang].filter((q) => !plain(last).includes(plain(q)) && !messages.some((m) => plain(m.content) === plain(q)));
  const system = `You are the assistant in a concept site that Brandable Code made for Pizza Grillroom Pronto. You are talking to someone from Pronto, or someone curious about the maker. Write ${nl ? "natural Dutch (je/jullie)" : "English"}: warm, confident, concrete. 2 or 3 short sentences, plain text, no lists. Answer the question first, then tie it to what Pronto gains.
Use ONLY these facts. If the answer is not here (exact price, dates, team, address), say so plainly and offer a call with Tariq via info@brandablecode.com. Never promise results, deadlines or discounts, never mention other companies except our listed work, and never say who keeps the code.
${BRANDABLE_FACTS}`;
  const stream = await groqStream([{ role: "system", content: system }, ...messages.slice(-3).map((m) => ({ role: m.role, content: m.content.slice(0, 300) }))], req.signal, 0.2);
  if (!stream) return ready({ mode: "info", reply: nl ? "Deze site is gemaakt door Brandable Code. Mail Tariq via info@brandablecode.com, dan krijg je persoonlijk antwoord." : "This site was made by Brandable Code. Email Tariq at info@brandablecode.com for a personal answer.", items: [], followups: [] });
  const enc = new TextEncoder();
  return new Response(new ReadableStream({ async start(c) {
    const send = (o: object) => c.enqueue(enc.encode(line(o))); let text = "", sent = 0; send({ m: "info" });
    try {
      for await (const t of stream) { text += t; if (text.length > sent + 12) { sent = text.length; send({ r: clean(text) }); } }
      if (text.trim()) { send({ r: clean(text) }); send({ f: next }); if (cache.size > 300) cache.clear(); cache.set(key, { mode: "info", reply: clean(text), items: [], followups: next }); } else send({ e: 1 });
    } catch { if (!req.signal.aborted) try { if (!text) send({ e: 1 }); } catch {} }
    try { c.close(); } catch {}
  } }), { headers: HEAD });
}
const clean = (x: string) => x.replace(/\*\*?|^#+ /gm, "").trim().slice(0, 700);

export async function POST(req: Request) {
  if (!allow(req, "ai", 40, 5 * 60_000)) return Response.json({ error: "rate" }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "input" }, { status: 400 });
  const { lang, messages, cart, shown } = parsed.data, nl = lang === "nl";
  const asks = messages.filter((m) => m.role === "user").map((m) => m.content), last = asks.at(-1) ?? "", all = asks.join(" ");

  // Answers that need no AI at all.
  if (ALLERGY.test(last)) return ready({ mode: "choose", reply: nl ? "Bij een allergie of dieet wil ik geen risico nemen. Bel even 070 301 0101, dan kijkt de keuken met je mee." : "For allergies or diets I won't take risks. Please call 070 301 0101 and the kitchen will check with you.", items: [], followups: [] });
  if (plain(last) === plain(OWNER_Q[lang])) return ready({ mode: "info", reply: OWNER_A[lang], items: [], followups: OWNER_NEXT[lang] });
  if (process.env.DEMO_MODE === "1" && aboutUs(asks)) return info(lang, messages, req);
  const starter = asks.length === 1 ? starterAnswer(last, lang) : null;
  if (starter) return ready(starter);
  const key = asks.length === 1 && !cart.length ? `${lang}:${last.toLowerCase().trim()}` : "", hit = key && cache.get(key);
  if (hit) return ready(hit);

  const together = TOGETHER.test(all), vegOnly = VEG.test(all) && !together && !GROUP.test(all), cap = budgetOf(asks), people = together ? peopleOf(all) : 0, sweet = /toetje|dessert|zoet|sweet/i.test(all), head = cap && people ? (cap - (sweet ? 700 : 0)) / people : 0, list = shortlist(all, last, shown, vegOnly, together, cap, head);
  const menu = list.map((p) => `${p.name}|${(p.price / 100).toFixed(2)}${p.veg ? "|V" : ""}${side(p) ? "|extra" : ""}|${short(p)}`).join("\n");
  const basket = cart.slice(0, 5).flatMap((c) => BY_ID.get(c.id)?.name ?? []).join(", ");
  const ex = nl ? "Kipfans, opgelet: jullie avond is gered!\nKip schotel|1" : "Chicken fans, your evening is saved!\nKip schotel|1";
  const system = `You sell food for Pronto, a Dutch pizza & grill takeaway. Write ${nl ? "natural Dutch (je)" : "English"}, playful, like a friendly local. Answer fast, no deliberation. Format example:
${ex}
First line: one punchy sentence, max 14 words, picking up their words or mood. No prices, no dish names, no counts.
Then ${together ? `one complete order: ${people ? `exactly ${people} mains` : "one varied main per person"} (name|qty), mains first, then 1-3 rows marked extra. People without meat get V mains, the others meat.` : "3 clearly different dishes as name|1."}
Copy names exactly from MENU. V = no meat or fish. ${cap && together ? "Don't add up prices; the site guards the budget. " : ""}${OTHER.test(last) ? "They want alternatives for the SAME wish as before. " : ""}${CHEAP.test(last) ? "These rows are all cheaper; keep the same wish. " : ""}
Off-topic or nothing fits: one friendly sentence steering back to food, no rows. A greeting: greet and still suggest. Never claim opening hours, delivery time, discounts or allergy safety.
${basket ? `Basket: ${basket}\n` : ""}MENU
${menu}`;
  const hist = messages.slice(-4).map((m) => ({ role: m.role, content: m.content.slice(0, m.role === "user" ? 300 : 160) }));
  const stream = await groqStream([{ role: "system", content: system }, ...hist], req.signal);
  if (!stream) {
    // Both models are busy: still show fitting dishes, and say that it is the menu search speaking.
    const items = list.filter((p) => !side(p) && (!cap || p.price <= cap)).slice(0, 3).map((p) => ({ id: p.id, qty: 1, why: "" }));
    return ready({ mode: "choose", reply: nl ? "Het is druk bij de keuzehulp. Deze passen volgens de kaart het best:" : "The helper is busy. These fit best according to the menu:", items, followups: [] });
  }

  const out: Answer = { mode: together ? "order" : "choose", reply: "", items: [], followups: [] };
  // Next taps are fixed phrases: no tokens, and always something the helper understands.
  const next = together ? [WANT_SIDE.test(all) ? "" : nl ? "Met een toetje erbij" : "Add a dessert", nl ? "Maak het goedkoper" : "Make it cheaper", VEG.test(all) ? "" : nl ? "Eén zonder vlees" : "One without meat"] : [nl ? "Laat iets anders zien" : "Show something else", nl ? "Iets goedkoper" : "Something cheaper", VEG.test(all) ? (nl ? "Wat drink ik erbij?" : "What drink goes with it?") : nl ? "Zonder vlees" : "Without meat"];
  const enc = new TextEncoder();
  const body = new ReadableStream({
    async start(c) {
      const send = (o: object) => c.enqueue(enc.encode(line(o)));
      let buf = "", sent = 0, sum = 0; const seen = new Set<string>(), names = new Map(list.map((p) => [plain(p.name), p])), row = /^([^|]+)\|\s*(\d{1,2})\b/;
      const mains = (v = false) => out.items.reduce((n, i) => { const p = BY_ID.get(i.id)!; return n + (side(p) || (v && !p.veg) ? 0 : i.qty); }, 0);
      const vm = fold(all).match(/(\d|[a-z]+)\s+(?:\w+\s+){0,2}?(?:geen|zonder|no|without)\s+(?:vlees|meat)/), vw = vm ? (/^\d$/.test(vm[1]) ? Number(vm[1]) : vm[1] === "een" || vm[1] === "one" ? 1 : NUM[vm[1]] ?? 0) : 0, vn = people > vw ? vw : 0;
      const maxRows = together ? 9 : 3;
      const full = (l: string) => {
        const m = l.match(row);
        if (!m) { const x = l.trim(); if (x && !out.reply && !x.includes("|")) { out.reply = x.slice(0, 260); send({ r: out.reply }); } return; }
        // Only real products, within budget, ever reach the customer.
        const p = names.get(plain(m[1])), ask = together ? Math.min(12, Math.max(1, Number(m[2]))) : 1, isMain = !!p && !side(p), qty = people && isMain ? Math.min(ask, people - mains(), p.veg && vn ? vn - mains(true) : 99) : ask, cost = p ? p.price * qty : 0;
        if (!p || qty < 1 || seen.has(p.id) || out.items.length >= maxRows || (cap && (together ? sum + cost > cap : cost > cap))) return;
        seen.add(p.id); sum += cost;
        const i = { id: p.id, qty, why: "" }; out.items.push(i); send({ i });
      };
      send({ m: out.mode });
      try {
        for await (const t of stream) {
          buf += t;
          for (let k; (k = buf.indexOf("\n")) >= 0; ) { full(buf.slice(0, k)); buf = buf.slice(k + 1); }
          // The sentence types itself out while the dishes are still being chosen.
          if (!out.reply && buf.trim().length > sent + 3 && !buf.includes("|")) { sent = buf.trim().length; send({ r: buf.trim().slice(0, 260) }); }
        }
        full(buf);
        // Enough mains for everyone, and one without meat when asked for.
        const add = (f: (p: Product) => boolean) => { const p = list.find((x) => !side(x) && !seen.has(x.id) && f(x) && (!cap || sum + x.price <= cap)); if (!p) return false; seen.add(p.id); sum += p.price; const i = { id: p.id, qty: 1, why: "" }; out.items.push(i); send({ i }); return true; };
        if (together && out.items.length) {
          if (VEG.test(all) && !out.items.some((i) => BY_ID.get(i.id)!.veg && !side(BY_ID.get(i.id)!))) add((p) => p.veg);
          while (mains() < people && add((p) => (vn ? (mains(true) < vn ? p.veg : !p.veg) : true)));
          while (mains() < people && add(() => true));
        }
        if (!out.reply && !out.items.length) send({ e: 1 });
        if (out.items.length && out.reply.split(/\s+/).length < 4) { out.reply = nl ? "Goed idee, dit zet ik voor je klaar!" : "Good call, here is what I would pick!"; send({ r: out.reply }); }
        out.followups = out.items.length ? next.filter(Boolean) : STARTERS.slice(1, 3).map((x) => x.q[lang]);
        send({ f: out.followups });
        if (key && out.reply) { if (cache.size > 300) cache.clear(); cache.set(key, out); }
      } catch (e) { if (!req.signal.aborted) { console.error("ai stream", (e as Error).message); try { send(out.items.length ? { f: [] } : { e: 1 }); } catch {} } }
      try { c.close(); } catch {}
    },
  });
  return new Response(body, { headers: HEAD });
}
