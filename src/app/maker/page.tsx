"use client";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Lightbulb, Shuffle } from "lucide-react";
import { BY_ID, CATEGORIES, EXTRA_TOPPING_PRICE, TOPPINGS, euro, groupsFor } from "@/lib/menu";
import { recipeFor, type Topping } from "@/lib/pizza";
import { useStore, useT } from "@/lib/store";
import { PizzaLive } from "@/components/Pizza";

const BASE = BY_ID.get("pizza-margherita")!, KEY = groupsFor(BASE).find((g) => g.nl === "Extra toppings")!.key, MAX = 8;
const KNOWN = CATEGORIES[0].items.map((p) => ({ p, r: recipeFor(p.name, p.desc) })).filter(({ p, r }) => r.sauce === "tomaat" && !r.drizzle && p.id !== BASE.id).map(({ p, r }) => ({ p, sig: [...r.toppings].sort().join() }));
export default function Maker() {
  const t = useT(), { lang, add, set } = useStore(), [on, setOn] = useState<string[]>(["salami", "champignon"]), [done, setDone] = useState(false);
  const price = BASE.price + on.length * EXTRA_TOPPING_PRICE, match = useMemo(() => { const s = [...on].sort().join(); return KNOWN.filter((k) => k.sig === s).sort((a, b) => a.p.price - b.p.price)[0]?.p; }, [on]);
  const cheaper = match && match.price < price ? match : null;
  const toggle = (id: string) => { setDone(false); setOn((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length < MAX ? [...s, id] : s)); };
  const surprise = () => { setDone(false); const n = 3 + Math.floor(Math.random() * 3); setOn([...TOPPINGS].sort(() => Math.random() - 0.5).slice(0, n).map((x) => x.id)); };
  const put = (id: string, picks: Record<string, string[]>) => { add(id, 1, picks); setDone(true); setTimeout(() => set({ cartOpen: true }), 650); };
  return (
    <div className="bg-coal text-white"><div className="wrap grid gap-6 pb-10 pt-6 lg:min-h-[calc(100dvh-68px)] lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-12">
      <div className="lg:sticky lg:top-24"><h1 className="disp text-5xl md:text-7xl">{t("Pizzamaker", "Pizza maker")}</h1><div className="relative mx-auto max-w-[min(78vw,620px)]"><motion.div animate={{ rotate: on.length * 9 }} transition={{ type: "spring", damping: 18, stiffness: 60 }}><PizzaLive recipe={{ sauce: "tomaat", toppings: on as Topping[] }} seed="maker" label={t("Jouw pizza", "Your pizza")} className="h-auto w-full" /></motion.div></div></div>
      <div className="rounded-3xl bg-paper p-5 text-ink md:p-7">
        <div className="mb-3 flex items-center justify-between gap-3"><p className="text-lg font-bold">{t("Toppings", "Toppings")} <span className="num font-medium text-dim">{on.length}/{MAX}</span></p><button onClick={surprise} className="flex min-h-11 items-center gap-2 font-bold text-tomatodeep"><Shuffle size={18} />{t("Verras me", "Surprise me")}</button></div>
        <div className="flex flex-wrap gap-2">{TOPPINGS.map((x) => { const a = on.includes(x.id); return <motion.button whileTap={{ scale: 0.93 }} key={x.id} aria-pressed={a} disabled={!a && on.length >= MAX} onClick={() => toggle(x.id)} className={`flex min-h-11 items-center gap-1.5 rounded-xl border-[1.5px] px-3.5 font-medium transition-colors disabled:opacity-40 ${a ? "border-tomato bg-tomato text-white" : "border-line bg-card hover:border-golddeep"}`}>{a && <Check size={16} />}{lang === "nl" ? x.nl : x.en}</motion.button>; })}</div>
        <AnimatePresence>{cheaper && <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden"><div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl bg-gold p-4"><Lightbulb className="shrink-0" /><p className="min-w-0 flex-1 font-semibold">{t("Tip: dit is onze", "Tip: this is our")} {cheaper.name} {t("voor", "for")} <span className="num">{euro(cheaper.price)}</span>. {t("Scheelt", "Saves")} <span className="num">{euro(price - cheaper.price)}</span>.</p><button onClick={() => put(cheaper.id, {})} className="btn min-h-11 bg-coal px-4 text-white">{t("Neem deze", "Take it")}</button></div></motion.div>}</AnimatePresence>
        <dl className="num mt-6 space-y-1 border-t border-line pt-4"><div className="flex justify-between text-dim"><dt>{t("Margherita als basis", "Margherita base")}</dt><dd>{euro(BASE.price)}</dd></div><div className="flex justify-between text-dim"><dt>{on.length} × topping</dt><dd>{euro(on.length * EXTRA_TOPPING_PRICE)}</dd></div><div className="flex justify-between text-2xl font-bold"><dt>{t("Totaal", "Total")}</dt><dd><motion.span key={price} initial={{ scale: 1.25 }} animate={{ scale: 1 }} className="inline-block">{euro(price)}</motion.span></dd></div></dl>
        <button onClick={() => put(BASE.id, on.length ? { [KEY]: on } : {})} disabled={done} className="btn btn-red mt-4 w-full text-lg">{done ? <><Check />{t("In je mand", "In your basket")}</> : t("In mijn mand", "Add to basket")}</button>
        <p className="mt-3 text-sm text-dim">{t("Toppingprijs is een voorbeeldprijs.", "Topping price is an example price.")}</p>
      </div></div></div>
  );
}
