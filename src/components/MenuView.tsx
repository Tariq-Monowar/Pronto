"use client";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Flame, Leaf, Search, SlidersHorizontal, X } from "lucide-react";
import { CATEGORIES, imageFor } from "@/lib/menu";
import { useStore, useT } from "@/lib/store";
import { ProductCard } from "./Card";
import { Photo } from "./Photo";
import { PizzaStill } from "./Pizza";
import { Sheet } from "./Sheet";
import { CartBody } from "./Cart";

const PIC: Record<string, string> = { sauzen: "/img/sauces.webp", pita: "/img/doner.webp" };
const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
export function MenuView() {
  const t = useT(), set = useStore((s) => s.set), [q, setQ] = useState(""), [veg, setVeg] = useState(false), [hot, setHot] = useState(false), [on, setOn] = useState(CATEGORIES[0].id), dq = useDeferredValue(q), bar = useRef<HTMLDivElement>(null), list = useRef<HTMLDivElement>(null), [all, setAll] = useState(false), [find, setFind] = useState(false);
  const shown = useMemo(() => { const ws = fold(dq).split(/\s+/).filter(Boolean); return CATEGORIES.map((c) => ({ ...c, items: c.items.filter((p) => (!veg || p.veg) && (!hot || p.spicy) && ws.every((w) => fold(`${p.name} ${p.desc} ${c.title}`).includes(w))) })).filter((c) => c.items.length); }, [dq, veg, hot]);
  useEffect(() => {
    const secs = [...document.querySelectorAll<HTMLElement>("section[data-cat]")];
    const io = new IntersectionObserver((es) => { const v = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]; if (v) setOn((v.target as HTMLElement).dataset.cat!); }, { rootMargin: "-90px 0px -70% 0px" });
    secs.forEach((s) => io.observe(s)); return () => io.disconnect();
  }, [shown]);
  const total = shown.reduce((s, c) => s + c.items.length, 0), clear = () => { setQ(""); setVeg(false); setHot(false); };
  // After filtering, start at the top of the results.
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } const l = list.current; if (l && l.getBoundingClientRect().top < 0) scrollTo({ top: l.getBoundingClientRect().top + scrollY - 140, behavior: "instant" }); }, [dq, veg, hot]);
  const cur = shown.find((c) => c.id === on) ?? shown[0];
  const go = (id: string) => { const el = document.getElementById(id); if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY - bar.current!.getBoundingClientRect().height - (matchMedia("(min-width:768px)").matches ? 68 : 0) - 14, behavior: "smooth" }); };
  useEffect(() => { const id = location.hash.slice(1); if (id) setTimeout(() => go(id), 250); /* eslint-disable-next-line */ }, []);
  const searchBox = (focus: boolean) => <div className="relative min-w-0 flex-1"><Search size={19} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-dim" /><input type="search" enterKeyHint="search" autoFocus={focus} className="field min-h-11 pl-11 pr-11 [&::-webkit-search-cancel-button]:hidden" value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("Zoek in het menu", "Search the menu")} placeholder={t("Zoek: kapsalon, kip…", "Search: kapsalon, kip…")} />{q && <button onClick={() => setQ("")} aria-label={t("Wis", "Clear")} className="absolute right-0 top-0 grid size-11 place-items-center text-dim"><X size={18} /></button>}</div>;
  const filters = ([[veg, setVeg, Leaf, t("Zonder vlees", "Meat-free")], [hot, setHot, Flame, t("Pittig", "Spicy")]] as const).map(([v, s, I, l]) => <button key={l} aria-pressed={v} onClick={() => s(!v)} className={`btn min-h-[46px] px-4 ${v ? "bg-gold text-ink" : "bg-coal2 text-white"}`}><I size={18} />{l}</button>);
  return (
    <>
      <div className="hidden bg-coal text-white md:block"><div className="wrap flex items-end justify-between gap-4 pb-3 pt-7"><h1 className="disp text-7xl">{t("Het menu", "The menu")}</h1><button onClick={() => set({ aiOpen: true })} className="btn btn-line min-h-11 text-gold"><Flame size={18} />{t("Help mij kiezen", "Help me choose")}</button></div></div>
      <div ref={bar} className="sticky top-0 z-30 bg-coal text-white md:top-[68px]">
        <h1 className="sr-only md:hidden">{t("Het menu", "The menu")}</h1>
        {/* phone and tablet: one slim row */}
        <div className="wrap flex h-[54px] items-center gap-1.5 lg:hidden">
          {find ? <>{searchBox(true)}<button onClick={() => { setFind(false); setQ(""); }} className="min-h-11 shrink-0 px-2 font-semibold">{t("Sluit", "Close")}</button></> : <>
            <button onClick={() => setAll(true)} aria-haspopup="dialog" className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left"><AnimatePresence mode="wait" initial={false}><motion.span key={cur?.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.16 }} className="disp truncate text-[1.75rem]">{cur?.title ?? t("Menu", "Menu")}</motion.span></AnimatePresence><ChevronDown size={22} className="shrink-0 text-gold" /><span className="sr-only">{t("Kies een categorie of filter", "Choose a category or filter")}</span></button>
            <button onClick={() => setFind(true)} aria-label={t("Zoeken", "Search")} className="grid size-11 shrink-0 place-items-center rounded-xl bg-coal2"><Search size={20} /></button>
            <button onClick={() => setAll(true)} aria-haspopup="dialog" aria-label={t("Filters", "Filters")} className={`relative grid size-11 shrink-0 place-items-center rounded-xl ${veg || hot ? "bg-gold text-ink" : "bg-coal2"}`}><SlidersHorizontal size={20} />{(veg || hot) && <span className="num absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-tomato text-xs font-bold text-white">{Number(veg) + Number(hot)}</span>}</button></>}
        </div>
        {/* desktop */}
        <div className="wrap hidden gap-2.5 pb-3 pt-2 lg:flex">{searchBox(false)}{filters}</div>
      </div>
      <Sheet open={all} onClose={() => setAll(false)} title={t("Categorieën en filters", "Categories and filters")}>
        <div className="overflow-y-auto overscroll-contain px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-5"><h2 className="disp pr-12 text-4xl">{t("Waar heb je trek in?", "What do you crave?")}</h2>
          <div className="mt-4 grid grid-cols-2 gap-2">{filters}</div>
          <div className="mt-3 grid grid-cols-3 gap-2 md:grid-cols-5">{CATEGORIES.map((c) => { const n = shown.find((x) => x.id === c.id)?.items.length ?? 0; return <button key={c.id} disabled={!n} onClick={() => { setAll(false); setTimeout(() => go(c.id), 320); }} aria-current={cur?.id === c.id ? "true" : undefined} className={`flex flex-col overflow-hidden rounded-xl text-left disabled:opacity-35 ${cur?.id === c.id ? "bg-coal text-gold" : "bg-paper"}`}><span className="relative grid aspect-[4/3] w-full shrink-0 place-items-center overflow-hidden bg-line">{c.id === "pizza" ? <PizzaStill {...c.items[5]} px={240} className="w-[108%] max-w-none" /> : <Photo eager src={PIC[c.id] ?? imageFor(c.items.find((x) => imageFor(x))!)!} className="absolute inset-0 h-full w-full object-cover" />}</span><span className="flex min-h-[52px] w-full flex-1 flex-col justify-center px-2 py-1.5 text-[15px] font-bold leading-tight">{c.title}<span className={`num text-sm font-medium ${cur?.id === c.id ? "" : "text-dim"}`}>{n}</span></span></button>; })}</div>
          <button onClick={() => setAll(false)} className="btn btn-red mt-4 w-full">{t("Toon", "Show")} <span className="num">{total}</span> {t("gerechten", "dishes")}</button>
        </div></Sheet>
      <div className="wrap grid gap-6 py-4 md:py-7 lg:grid-cols-[168px_1fr_320px] xl:grid-cols-[190px_1fr_340px]">
        <nav aria-label={t("Categorieën", "Categories")} className="hidden lg:block"><ul className="noscroll sticky top-[150px] max-h-[calc(100dvh-170px)] space-y-0.5 overflow-y-auto">{shown.map((c) => <li key={c.id}><button onClick={() => go(c.id)} aria-current={on === c.id ? "true" : undefined} className={`relative flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 text-left font-semibold leading-tight ${on === c.id ? "text-gold" : "hover:bg-line"}`}>{on === c.id && <motion.span layoutId="cat" className="absolute inset-0 rounded-lg bg-coal" transition={{ type: "spring", damping: 32, stiffness: 380 }} />}<span className="relative">{c.title}</span><span className={`num relative text-sm ${on === c.id ? "" : "text-dim"}`}>{c.items.length}</span></button></li>)}</ul></nav>
        <div ref={list} className="min-w-0 space-y-9 md:space-y-12"><p className="sr-only" aria-live="polite">{total} {t("gerechten", "dishes")}</p>
          {!shown.length && <div className="rounded-2xl bg-card p-8 text-center"><p className="disp text-3xl">{t("Niets gevonden", "Nothing found")}</p><button onClick={clear} className="btn btn-red mt-4">{t("Toon alles", "Show all")}</button></div>}
          {shown.map((c) => <section key={c.id} id={c.id} data-cat={c.id} className="scroll-mt-[72px] md:scroll-mt-[150px]"><h2 className="disp mb-4 text-4xl md:text-5xl">{c.title}</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">{c.items.map((p) => <ProductCard key={p.id} p={p} />)}</div></section>)}</div>
        <aside className="hidden lg:block"><div className="sticky top-[150px] flex max-h-[calc(100dvh-172px)] flex-col overflow-hidden rounded-2xl bg-card"><h2 className="disp px-5 pb-1 pt-5 text-3xl">{t("Je bestelling", "Your order")}</h2><CartBody /></div></aside>
      </div>
    </>
  );
}
