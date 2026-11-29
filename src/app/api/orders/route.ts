import { z } from "zod";
import { BY_ID, deliveryFor, normPostcode, priceOf, validPostcode, zoneFor } from "@/lib/menu";
import { allow } from "@/lib/server/limit";
import { sendOrderMails } from "@/lib/server/mail";
import { newId, save, toPublic, type Order } from "@/lib/server/orders";

const Body = z.object({
  lines: z.array(z.object({ id: z.string().max(80), qty: z.number().int().min(1).max(30), picks: z.record(z.string(), z.array(z.string().max(40)).max(20)), note: z.string().max(140).optional() })).min(1).max(40),
  mode: z.enum(["delivery", "pickup"]), when: z.string().regex(/^(asap|([01]\d|2[0-3]):[0-5]\d)$/),
  name: z.string().trim().min(2).max(80), phone: z.string().trim().regex(/^\+?[\d\s()-]{8,18}$/),
  email: z.union([z.literal(""), z.email().max(120)]),
  street: z.string().trim().max(80), houseNo: z.string().trim().max(12), postcode: z.string().max(8), city: z.string().trim().max(60),
  note: z.string().trim().max(240),
});
const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(req: Request) {
  if (!allow(req, "order", 8, 10 * 60_000)) return fail("rate", 429);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(`field:${String(parsed.error.issues[0]?.path[0] ?? "")}`);
  const b = parsed.data;

  // Prices always come from the menu, never from the browser.
  let subtotal = 0; const lines: Order["lines"] = [];
  for (const l of b.lines) {
    const p = BY_ID.get(l.id), priced = p && priceOf(p, l.picks);
    if (!p || !priced) return fail("item");
    subtotal += priced.unit * l.qty;
    lines.push({ id: p.id, name: p.name, qty: l.qty, unit: priced.unit, labels: priced.labels, note: l.note });
  }
  let fee = 0, address = "";
  if (b.mode === "delivery") {
    if (!validPostcode(b.postcode)) return fail("field:postcode");
    if (b.street.length < 2) return fail("field:street");
    if (!/\d/.test(b.houseNo)) return fail("field:houseNo");
    const tiers = zoneFor(b.postcode);
    if (!tiers) return fail("zone");
    const d = deliveryFor(tiers, subtotal);
    if (!d.ok) return fail("minimum");
    fee = d.fee;
    const pc = normPostcode(b.postcode);
    address = `${b.street} ${b.houseNo}, ${pc.slice(0, 4)} ${pc.slice(4)} ${b.city}`.trim();
  }
  const now = Date.now();
  const id = newId();
  const order: Order = { id, number: `P-${id.slice(0, 5).toUpperCase()}`, createdAt: now, mode: b.mode, when: b.when, lines, subtotal, fee, total: subtotal + fee, status: "received", history: [{ s: "received", at: now }], firstName: b.name.split(/\s+/)[0], mailed: false, name: b.name, phone: b.phone, email: b.email, address, note: b.note, payment: "cash" };
  await save(order);
  order.mailed = await sendOrderMails(order).catch((e) => { console.error("order mail failed:", e?.message); return false; });
  await save(order);
  return Response.json(toPublic(order), { status: 201 });
}
