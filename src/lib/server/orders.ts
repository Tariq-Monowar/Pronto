import "server-only";
import { get, put } from "@vercel/blob";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { PublicOrder } from "@/lib/order";

export type Order = PublicOrder & { name: string; phone: string; email: string; address: string; note: string; payment: "cash" };
const DIR = path.join(process.cwd(), "data", "orders");
const file = (id: string) => path.join(DIR, `${id}.json`);
export const newId = () => randomBytes(12).toString("hex");
export const validId = (id: string) => /^[0-9a-f]{24}$/.test(id);

// Vercel keeps no files between requests, so orders go to a private Blob store there, encrypted.
const cloud = () => !!process.env.VERCEL;
const key = () => createHash("sha256").update(`order:${process.env.ORDER_SECRET}`).digest();
function seal(text: string) { const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key(), iv), d = Buffer.concat([c.update(text, "utf8"), c.final()]); return Buffer.concat([iv, c.getAuthTag(), d]); }
function unseal(b: Buffer) { const d = createDecipheriv("aes-256-gcm", key(), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8"); }

export async function save(o: Order) {
  if (cloud()) { if (!process.env.ORDER_SECRET) throw new Error("ORDER_SECRET is missing"); await put(`orders/${o.id}`, seal(JSON.stringify(o)), { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "application/octet-stream" }); return; }
  await mkdir(DIR, { recursive: true });
  const tmp = `${file(o.id)}.${randomBytes(4).toString("hex")}`;
  await writeFile(tmp, JSON.stringify(o), { mode: 0o600 });
  await rename(tmp, file(o.id));
}
export async function load(id: string): Promise<Order | null> {
  if (!validId(id)) return null;
  try {
    if (cloud()) { const r = await get(`orders/${id}`, { access: "private", useCache: false }); return r?.stream ? JSON.parse(unseal(Buffer.from(await new Response(r.stream).arrayBuffer()))) : null; }
    return JSON.parse(await readFile(file(id), "utf8"));
  } catch (e) { if (cloud()) console.error("load order:", (e as Error).message); return null; }
}
export function kitchenToken(id: string) {
  const secret = process.env.ORDER_SECRET;
  if (!secret) throw new Error("ORDER_SECRET is missing");
  return createHmac("sha256", secret).update(id).digest("hex");
}
export function checkToken(id: string, token: unknown) {
  if (typeof token !== "string") return false;
  const a = Buffer.from(kitchenToken(id)), b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}
/** What the customer's tracking page may see: no address, phone or email. */
export function toPublic(o: Order): PublicOrder {
  const { id, number, createdAt, mode, when, lines, subtotal, fee, total, status, history, firstName, mailed } = o;
  return { id, number, createdAt, mode, when, lines, subtotal, fee, total, status, history, firstName, mailed };
}
