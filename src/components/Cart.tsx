"use client";
import Link from "next/link";
import { useId } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bike, ShoppingBag, Store } from "lucide-react";
import { BY_ID, euro, zoneFor } from "@/lib/menu";
import { quickAdd, useCart, useStore, useT } from "@/lib/store";
import { Sheet } from "./Sheet";
import { Stepper } from "./ProductSheet";

export function ModeSwitch() {
  const t = useT(), mode = useStore((s) => s.mode), set = useStore((s) => s.set);
  return <div className="grid grid-cols-2 gap-1 rounded-xl bg-paper p-1" role="group" aria-label={t("Bezorgen of afhalen", "Delivery or pickup")}>{([["delivery", Bike, t("Bezorgen", "Delivery")], ["pickup", Store, t("Afhalen", "Pickup")]] as const).map(([m, I, l]) => <button key={m} aria-pressed={mode === m} onClick={() => set({ mode: m })} className={`flex min-h-11 items-center justify-center gap-2 rounded-lg font-semibold transition-colors ${mode === m ? "bg-coal text-gold" : "text-dim hover:text-ink"}`}><I size={18} />{l}</button>)}</div>;
}
export function PostcodeField({ dark }: { dark?: boolean }) {
  const t = useT(), pc = useStore((s) => s.postcode), set = useStore((s) => s.set), z = zoneFor(pc), id = useId(), full = pc.replace(/\s/g, "").length >= 4;
  return <div>
    <label className={`mb-1.5 block font-semibold ${dark ? "text-white" : ""}`} htmlFor={id}>{t("Je postcode", "Your postcode")}</label>
    <input id={id} data-postcode className="field num uppercase" value={pc} maxLength={7} autoComplete="postal-code" placeholder="2263 HP" onChange={(e) => set({ postcode: e.target.value })} aria-describedby={id + "m"} />
    <p id={id + "m"} aria-live="polite" className={`mt-1.5 min-h-6 text-base font-medium ${!full ? (dark ? "text-white/70" : "text-dim") : z ? (dark ? "text-[#a8dd8c]" : "text-leaf") : dark ? "text-[#ffb3a5]" : "text-tomatodeep"}`}>
      {!full ? t("Zie direct wat bezorgen kost.", "See delivery cost right away.") : z ? `${t("We bezorgen bij jou: vanaf", "We deliver to you: from")} ${euro(z[0].min)}, ${z[0].fee ? `${euro(z[0].fee)} ${t("bezorgkosten", "delivery")}${z[1] ? ` (${z[1].fee ? euro(z[1].fee) : t("gratis", "free")} ${t("vanaf", "from")} ${euro(z[1].min)})` : ""}` : t("gratis bezorgd", "free delivery")}.` : t("Hier bezorgen we niet. Afhalen kan wel.", "We don't deliver here. Pickup is fine.")}</p>
  </div>;
}
export function Totals() {
  const t = useT(), c = useCart(), mode = useStore((s) => s.mode);
  return <dl className="num space-y-1"><div className="flex justify-between text-dim"><dt>{t("Subtotaal", "Subtotal")}</dt><dd>{euro(c.subtotal)}</dd></div>{mode === "delivery" && <div className="flex justify-between text-dim"><dt>{t("Bezorgen", "Delivery")}</dt><dd>{c.d ? (c.fee ? euro(c.fee) : t("Gratis", "Free")) : t("vul postcode in", "enter postcode")}</dd></div>}<div className="flex justify-between text-xl font-bold"><dt>{t("Totaal", "Total")}</dt><dd>{euro(c.total)}</dd></div></dl>;
}
/** Nudges based on what is missing from this basket. */
function Nudge() {
  const t = useT(), { rows } = useCart(), has = (f: (c: string) => boolean) => rows.some((r) => f(r.p.cat)); if (!rows.length) return null;
  const ids: string[] = [];
  if (has((c) => ["pizza", "kapsalon", "durum", "schotels", "pita", "snacks"].includes(c)) && !has((c) => c === "sauzen")) ids.push("bakje-knoflooksaus", "bakje-uiensaus");
  if (!has((c) => c === "dranken")) ids.push("coca-cola-original-taste-330-ml"); if (!has((c) => c === "desserts")) ids.push("tiramisu");
  const ps = ids.flatMap((i) => BY_ID.get(i) ?? []).slice(0, 3); if (!ps.length) return null;
  return <div className="border-t border-line pt-4"><p className="mb-2 font-bold">{t("Niets vergeten?", "Forgot anything?")}</p><div className="space-y-2">{ps.map((p) => <button key={p.id} onClick={() => quickAdd(p)} className="flex min-h-12 w-full items-center justify-between gap-2 rounded-xl border border-line bg-white px-3.5 text-left hover:border-golddeep"><span>{p.name}</span><b className="num shrink-0 text-tomatodeep">+ {euro(p.price)}</b></button>)}</div></div>;
}
export function CartBody({ close }: { close?: () => void }) {
  const t = useT(), c = useCart(), { qty, mode, lastLines, reorder } = useStore();
  if (!c.rows.length) return <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-14 text-center"><ShoppingBag size={42} className="text-golddeep" /><p className="disp text-3xl">{t("Nog niets gekozen", "Nothing here yet")}</p><p className="text-dim">{t("Kies iets lekkers uit het menu.", "Pick something tasty from the menu.")}</p>{lastLines.length > 0 && <button className="btn btn-gold mt-2" onClick={reorder}>{t("Zelfde als vorige keer", "Same as last time")}</button>}</div>;
  const ok = mode === "pickup" || (c.d && c.d.ok);
  return <>
    <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 pb-5">
      <ul className="divide-y divide-line"><AnimatePresence initial={false}>{c.rows.map((r) => <motion.li key={r.key} layout exit={{ opacity: 0, x: 60 }} className="flex items-center gap-3 py-3"><div className="min-w-0 flex-1"><p className="font-semibold leading-snug">{r.p.name}</p>{r.labels.length > 0 && <p className="text-sm leading-snug text-dim">{r.labels.join(", ")}</p>}<p className="num mt-0.5 text-base">{euro(r.unit * r.qty)}</p></div><Stepper small qty={r.qty} minus={() => qty(r.key, -1)} plus={() => qty(r.key, 1)} /></motion.li>)}</AnimatePresence></ul>
      <Nudge />
      <ModeSwitch />{mode === "delivery" && <PostcodeField />}
    </div>
    <div className="border-t border-line bg-card p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
      {c.short > 0 && <div className="mb-3"><p className="mb-1.5 text-base">{t("Nog", "Add")} <b className="num">{euro(c.short)}</b> {t("tot het minimum voor jouw postcode.", "to reach the minimum for your postcode.")}</p><div className="h-2 overflow-hidden rounded-full bg-line"><motion.div className="h-full bg-tomato" animate={{ width: `${Math.min(100, (c.subtotal / c.d!.min) * 100)}%` }} /></div></div>}
      <Totals />
      {ok ? <Link href="/checkout" onClick={close} className="btn btn-red mt-3 w-full">{t("Bestellen", "Checkout")}</Link> : <button disabled className="btn btn-red mt-3 w-full">{c.short > 0 ? t("Minimum nog niet bereikt", "Below the minimum") : t("Vul je postcode in", "Enter your postcode")}</button>}
    </div></>;
}
export function CartSheet() {
  const t = useT(), open = useStore((s) => s.cartOpen), set = useStore((s) => s.set);
  return <Sheet open={open} onClose={() => set({ cartOpen: false })} title={t("Winkelmand", "Basket")} side="right"><h2 className="disp px-5 pb-2 pt-6 text-4xl">{t("Je bestelling", "Your order")}</h2><CartBody close={() => set({ cartOpen: false })} /></Sheet>;
}
