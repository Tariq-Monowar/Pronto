"use client";
import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { BY_ID, deliveryFor, needsChoice, groupsFor, priceOf, zoneFor, type Picks, type Product } from "./menu";

export type Line = { key: string; id: string; qty: number; picks: Picks };
export type Lang = "nl" | "en";
type S = {
  lang: Lang; mode: "delivery" | "pickup"; postcode: string; lines: Line[]; lastLines: Line[]; lastOrder: string | null;
  customer: { name: string; phone: string; email: string; street: string; houseNo: string; city: string };
  cartOpen: boolean; aiOpen: boolean; aiSeed: string; queue: { id: string; qty: number }[]; bump: number;
  set: (p: Partial<S>) => void; add: (id: string, qty: number, picks: Picks) => void; qty: (key: string, d: number) => void;
  choose: (items: { id: string; qty: number }[]) => void; shift: () => void; placed: (orderId: string) => void; reorder: () => void;
};
const keyOf = (id: string, picks: Picks) => `${id}#${Object.keys(picks).sort().map((k) => `${k}:${[...picks[k]].sort().join("+")}`).join("|")}`;
function merge(lines: Line[], id: string, qty: number, picks: Picks): Line[] {
  const key = keyOf(id, picks), hit = lines.find((l) => l.key === key);
  return hit ? lines.map((l) => (l === hit ? { ...l, qty: Math.min(30, l.qty + qty) } : l)) : [...lines, { key, id, qty, picks }];
}
export const useStore = create<S>()(persist((set, get) => ({
  lang: "nl", mode: "delivery", postcode: "", lines: [], lastLines: [], lastOrder: null,
  customer: { name: "", phone: "", email: "", street: "", houseNo: "", city: "Leidschendam" },
  cartOpen: false, aiOpen: false, aiSeed: "", queue: [], bump: 0,
  set: (p) => set(p),
  add: (id, qty, picks) => set((s) => ({ lines: merge(s.lines, id, qty, picks), bump: s.bump + 1 })),
  qty: (key, d) => set((s) => ({ lines: s.lines.map((l) => (l.key === key ? { ...l, qty: Math.min(30, l.qty + d) } : l)).filter((l) => l.qty > 0) })),
  /** Adds what needs no decision and opens the choice sheet, one by one, for the rest. */
  choose: (items) => {
    const ask: S["queue"] = [];
    for (const i of items) { const p = BY_ID.get(i.id); if (!p) continue; if (groupsFor(p).some((g) => g.required)) ask.push(i); else get().add(i.id, i.qty, {}); }
    set((s) => ({ queue: [...s.queue, ...ask] }));
  },
  shift: () => set((s) => ({ queue: s.queue.slice(1) })),
  placed: (orderId) => set((s) => ({ lastLines: s.lines, lines: [], lastOrder: orderId, cartOpen: false })),
  reorder: () => set((s) => ({ lines: s.lastLines.reduce((a, l) => merge(a, l.id, l.qty, l.picks), s.lines), bump: s.bump + 1, cartOpen: true })),
}), { name: "pronto", version: 1, skipHydration: true, partialize: ({ lang, mode, postcode, lines, lastLines, lastOrder, customer }) => ({ lang, mode, postcode, lines, lastLines, lastOrder, customer }) as S }));

export const useT = () => { const l = useStore((s) => s.lang); return (nl: string, en: string) => (l === "nl" ? nl : en); };
export function useHydrated() { const [h, set] = useState(false); useEffect(() => { void Promise.resolve(useStore.persist.rehydrate()).then(() => { set(true); document.documentElement.lang = useStore.getState().lang; }); }, []); return h; }
export function useCart() {
  const { lines, mode, postcode } = useStore();
  const rows = lines.flatMap((l) => { const p = BY_ID.get(l.id), pr = p && priceOf(p, l.picks); return p && pr ? [{ ...l, p, unit: pr.unit, labels: pr.labels }] : []; });
  const subtotal = rows.reduce((s, r) => s + r.unit * r.qty, 0), count = rows.reduce((s, r) => s + r.qty, 0);
  const tiers = mode === "delivery" ? zoneFor(postcode) : null, d = tiers ? deliveryFor(tiers, subtotal) : null;
  return { rows, subtotal, count, tiers, d, fee: mode === "delivery" ? (d?.fee ?? 0) : 0, total: subtotal + (mode === "delivery" ? (d?.fee ?? 0) : 0), short: d && !d.ok ? d.min - subtotal : 0 };
}
export function quickAdd(p: Product) { const s = useStore.getState(); if (needsChoice(p)) s.set({ queue: [{ id: p.id, qty: 1 }] }); else s.add(p.id, 1, {}); }
