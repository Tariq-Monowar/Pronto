"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { ArrowRight, Flame, MapPin, Phone, RotateCcw, Sparkles, Star, Wallet } from "lucide-react";
import { BY_ID, CATEGORIES, PRODUCTS, euro, imageFor } from "@/lib/menu";
import { OWNER_Q } from "@/lib/brandable";
import { STARTERS } from "@/lib/starters";
import { recipeFor } from "@/lib/pizza";
import { useStore, useT } from "@/lib/store";
import { Photo } from "@/components/Photo";
import { PizzaLive } from "@/components/Pizza";
import { ProductCard } from "@/components/Card";
import { ModeSwitch, PostcodeField } from "@/components/Cart";

const SHOW = ["pizza-pronto", "pizza-hawai", "pizza-pepperoni", "pizza-inferno", "pizza-leidschendam"];
const rise = { initial: { opacity: 0, y: 28 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-60px" }, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const } };

export default function Home() {
  const t = useT(), { set, mode, lang, lastLines, reorder } = useStore(), [i, setI] = useState(0), hero = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: hero, offset: ["start start", "end start"] }), rot = useTransform(scrollYProgress, [0, 1], [0, 110]);
  const p = BY_ID.get(SHOW[i])!, popular = PRODUCTS.filter((x) => x.popular).slice(1);
  useEffect(() => { const id = setInterval(() => { if (!document.hidden) setI((x) => (x + 1) % SHOW.length); }, 5200); return () => clearInterval(id); }, []);
  const cats = ["pizza", "kapsalon", "durum", "schotels", "pasta", "turks", "calzone", "burgers"].map((id) => CATEGORIES.find((c) => c.id === id)!);
  return (
    <>
      <section ref={hero} className="relative overflow-clip bg-coal text-white">
        <div className="wrap grid items-center gap-4 pb-12 pt-2 md:min-h-[calc(100dvh-68px)] md:max-h-[860px] md:grid-cols-[1fr_1.05fr] md:py-10">
          <div className="relative z-10 order-2 md:order-1">
            <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="disp text-[clamp(3.2rem,7.2vw,6.6rem)]">{t("Verse pizza,", "Fresh pizza,")}<br /><span className="whitespace-nowrap text-gold">{t("pronto thuis.", "home pronto.")}</span></motion.h1>
            <p className="mt-4 max-w-[34ch] text-lg text-white/80">{t("Pizza, kapsalon en grill uit Leidschendam, sinds 1994.", "Pizza, kapsalon and grill from Leidschendam, since 1994.")}</p>
            <div className="mt-6 max-w-md rounded-2xl bg-coal2 p-4"><div className="[&_button:not([aria-pressed=true])]:text-dim"><ModeSwitch /></div><div className="mt-4">{mode === "delivery" ? <PostcodeField dark /> : <p className="flex items-center gap-2 font-medium"><MapPin size={19} className="text-gold" />Prins Frederiklaan 488, Leidschendam</p>}</div>
              <Link href="/menu" className="btn btn-red mt-3 w-full text-lg">{t("Bekijk het menu", "See the menu")}<ArrowRight size={20} /></Link>
              {lastLines.length > 0 && <button onClick={reorder} className="btn mt-2 w-full text-gold hover:text-white"><RotateCcw size={18} />{t("Zelfde als vorige keer", "Same as last time")}</button>}</div>
            <button onClick={() => set({ aiOpen: true, aiSeed: OWNER_Q[lang] })} className="mt-3 flex min-h-11 items-center gap-2 text-left text-base text-white/75 hover:text-gold"><Sparkles size={17} className="shrink-0 text-gold" />{t("Concept voor Pronto, door Brandable Code", "Concept for Pronto, by Brandable Code")}</button>
          </div>
          <div className="relative order-1 mx-auto w-[min(68vw,300px)] pb-7 md:order-2 md:w-full md:max-w-[620px] md:pb-0">
            <div><motion.div style={{ rotate: rot }}><motion.div initial={{ scale: 0.7, rotate: -70, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}><PizzaLive recipe={recipeFor(p.name, p.desc)} seed={p.id} label={p.name} className="h-auto w-full" /></motion.div></motion.div></div>
            <AnimatePresence mode="wait"><motion.button key={p.id} onClick={() => set({ queue: [{ id: p.id, qty: 1 }] })} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="absolute inset-x-0 bottom-0 mx-auto flex min-h-11 w-fit items-center gap-3 whitespace-nowrap rounded-xl bg-gold px-4 font-bold text-ink md:bottom-1">{p.name}<span className="num">{euro(p.price)}</span></motion.button></AnimatePresence>
          </div>
        </div>
      </section>

      <section className="wrap py-14 md:py-20">
        <motion.div {...rise} className="mb-6 flex items-end justify-between gap-4"><h2 className="disp text-5xl md:text-6xl">{t("Populair", "Popular")}</h2><Link href="/menu" className="flex min-h-11 items-center gap-1.5 font-bold text-tomatodeep hover:underline">{t("Hele menu", "Full menu")}<ArrowRight size={18} /></Link></motion.div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{popular.map((x, k) => <motion.div key={x.id} {...rise} transition={{ ...rise.transition, delay: (k % 3) * 0.08 }} className="grid"><ProductCard p={x} /></motion.div>)}</div>
      </section>

      <section className="relative overflow-hidden bg-tomatodeep text-white"><div className="wrap grid gap-8 py-14 md:grid-cols-[1.1fr_1fr] md:items-center md:py-20">
        <motion.div {...rise}><h2 className="disp text-5xl md:text-7xl">{t("Geen idee wat je wilt?", "Can't decide?")}</h2><p className="mt-4 max-w-[44ch] text-lg text-white/90">{t("Vertel het onze AI-keuzehulp, typend of met je stem. Je krijgt een kant-en-klare bestelling uit ons echte menu, binnen je budget.", "Tell our AI helper, by typing or speaking. You get a ready order from our real menu, within your budget.")}</p><button onClick={() => set({ aiOpen: true })} className="btn btn-gold mt-6"><Flame size={19} />{t("Help mij kiezen", "Help me choose")}</button></motion.div>
        <motion.div {...rise} className="space-y-2.5">{STARTERS.filter((x) => x.home).map((x) => [x.q.nl, x.q.en]).map(([nl, en]) => <button key={nl} onClick={() => set({ aiOpen: true, aiSeed: t(nl, en) })} className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl bg-white px-5 text-left text-lg font-semibold text-ink transition-transform hover:translate-x-1">{t(nl, en)}<ArrowRight size={20} className="shrink-0 text-tomato" /></button>)}</motion.div>
      </div></section>

      <section className="wrap py-14 md:py-20"><motion.h2 {...rise} className="disp mb-6 text-5xl md:text-6xl">{t("Waar heb je trek in?", "What do you crave?")}</motion.h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">{cats.map((c, k) => { const img = c.id === "pizza" ? "/img/oven.webp" : imageFor(c.items.find((x) => imageFor(x))!); return <motion.div key={c.id} {...rise} transition={{ ...rise.transition, delay: (k % 4) * 0.06 }}><Link href={`/menu#${c.id}`} className="group relative block aspect-[4/3.4] overflow-hidden rounded-2xl bg-coal"><Photo src={img!} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" /><div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/20 to-transparent" /><div className="absolute inset-x-4 bottom-3 text-white"><p className="disp text-3xl">{c.title}</p><p className="text-base text-white/85">{c.items.length} {t("keuzes", "choices")}</p></div></Link></motion.div>; })}</div></section>

      <section className="relative overflow-hidden bg-coal text-white"><img src="/img/oven.webp" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-55" /><div className="absolute inset-0 bg-linear-to-r from-coal via-coal/75 to-transparent" />
        {Array.from({ length: 16 }, (_, k) => <span key={k} className="ember" style={{ left: `${40 + ((k * 37) % 58)}%`, animationDuration: `${3.5 + (k % 5) * 0.9}s`, animationDelay: `${-(k * 0.7)}s`, ["--dx" as string]: `${((k * 53) % 120) - 60}px` }} />)}
        <div className="wrap relative py-20 md:py-32"><motion.div {...rise} className="max-w-xl"><h2 className="disp text-5xl md:text-7xl">{t("Bouw je eigen pizza", "Build your own pizza")}</h2><p className="mt-4 text-lg text-white/85">{t("Kies je toppings en zie ze op je pizza vallen. Bestaat hij al op de kaart voor minder? Dan zeggen we het.", "Pick toppings and watch them land. If it is cheaper on the menu, we tell you.")}</p><Link href="/maker" className="btn btn-gold mt-6">{t("Start de pizzamaker", "Open the pizza maker")}<ArrowRight size={19} /></Link></motion.div></div></section>

      <section className="wrap grid gap-4 py-14 md:grid-cols-3 md:py-20">
        <motion.div {...rise} className="rounded-2xl bg-card p-6"><Star className="text-golddeep" fill="currentColor" /><p className="disp num mt-3 text-5xl">4,1 / 5</p><p className="mt-2 text-dim">{t("Gemiddelde van 206 beoordelingen op prontoleidschendam.nl (29 november 2026).", "Average of 206 ratings on prontoleidschendam.nl (29 November 2026).")}</p></motion.div>
        <motion.div {...rise} className="rounded-2xl bg-card p-6"><MapPin className="text-golddeep" /><p className="disp mt-3 text-5xl">{t("64 zones", "64 zones")}</p><p className="mt-2 text-dim">{t("Van Leidschendam tot Den Haag en Leiden. Je ziet het minimum en de kosten vooraf.", "From Leidschendam to The Hague and Leiden. Minimum and cost shown upfront.")}</p></motion.div>
        <motion.div {...rise} className="rounded-2xl bg-card p-6"><Wallet className="text-golddeep" /><p className="disp mt-3 text-5xl">{t("Geen verrassing", "No surprises")}</p><p className="mt-2 text-dim">{t("De prijs in je mand is de prijs aan de deur.", "The price in your basket is the price at the door.")}</p></motion.div>
      </section>

      <footer id="contact" className="bg-coal text-white"><div className="wrap grid gap-8 py-14 md:grid-cols-[1.2fr_1fr]"><div><h2 className="disp text-5xl">{t("Kom langs of bel", "Visit or call")}</h2><p className="mt-4 text-lg">Prins Frederiklaan 488<br />2263 HP Leidschendam</p><div className="mt-5 flex flex-wrap gap-3"><a href="tel:+31703010101" className="btn btn-gold"><Phone size={18} />070 301 0101</a><a href="https://www.google.com/maps/search/?api=1&query=Prins+Frederiklaan+488+Leidschendam" target="_blank" rel="noreferrer" className="btn btn-line"><MapPin size={18} />{t("Route", "Directions")}</a></div></div>
        <p className="self-end text-base text-white/65">{t("Voorbeeldsite gemaakt door Brandable Code, niet de officiële site van Pronto. Foto's en pizzatekeningen zijn ter illustratie. Menu en prijzen overgenomen van een openbare bestelpagina, november 2026.", "Preview made by Brandable Code, not Pronto's official site. Photos and pizza drawings are illustrative. Menu and prices taken from a public ordering page, November 2026.")}</p></div></footer>
    </>
  );
}
