"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Bike, Check, ChefHat, ClipboardCheck, Flame, PartyPopper, Phone, Store } from "lucide-react";
import { euro } from "@/lib/menu";
import { STATUSES, STATUS_LABEL, type PublicOrder } from "@/lib/order";
import { useStore, useT } from "@/lib/store";
import { PizzaLive } from "./Pizza";

const ICON = { received: ClipboardCheck, preparing: ChefHat, oven: Flame, onway: Bike, done: PartyPopper };
export function Track({ first, kitchen }: { first: PublicOrder; kitchen: string | null }) {
  const t = useT(), lang = useStore((s) => s.lang), [o, setO] = useState(first), done = useRef(false); done.current = o.status === "done";
  useEffect(() => { const id = setInterval(async () => { if (done.current || document.hidden) return; try { const r = await fetch(`/api/orders/${first.id}`); if (r.ok) setO(await r.json()); } catch {} }, 4000); return () => clearInterval(id); }, [first.id]);
  const step = STATUSES.indexOf(o.status), lab = (s: (typeof STATUSES)[number]) => { const l = STATUS_LABEL[s], pu = o.mode === "pickup"; return lang === "nl" ? (pu && l.pickupNl) || l.nl : (pu && l.pickupEn) || l.en; };
  const time = (at: number) => new Intl.DateTimeFormat("nl-NL", { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit" }).format(at);
  return (
    <><section className="overflow-hidden bg-coal text-white"><div className="wrap grid items-center gap-4 py-10 md:grid-cols-[1.3fr_1fr]"><div><p className="num font-semibold text-gold">{o.number}</p><motion.h1 key={o.status} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="disp mt-1 text-5xl md:text-7xl" aria-live="polite">{lab(o.status)}</motion.h1><p className="mt-3 text-lg text-white/80">{t("Bedankt", "Thanks")} {o.firstName}! {o.when === "asap" ? t("We gaan zo snel mogelijk aan de slag.", "We'll get going as soon as possible.") : `${t("Gepland om", "Planned for")} ${o.when}.`}</p></div>
      <motion.div animate={{ rotate: step * 72 }} transition={{ type: "spring", damping: 16, stiffness: 40 }} className="mx-auto -my-6 w-56 md:w-80"><PizzaLive recipe={{ sauce: "tomaat", toppings: step < 1 ? [] : step < 2 ? ["salami"] : ["salami", "champignon", "paprika", "basilicum"] }} seed="track" label="" className="h-auto w-full" /></motion.div></div></section>
      <div className="wrap grid gap-6 py-8 lg:grid-cols-[1.3fr_1fr]">
        <ol className="rounded-2xl bg-card p-5 md:p-8">{STATUSES.map((s, i) => { const I = s === "onway" && o.mode === "pickup" ? Store : ICON[s], on = i <= step, now = i === step, at = o.history.findLast((h) => h.s === s)?.at; return <li key={s} aria-current={now ? "step" : undefined} className="relative flex gap-4 pb-7 last:pb-0">{i < STATUSES.length - 1 && <span className="absolute left-[23px] top-12 h-[calc(100%-48px)] w-[3px] overflow-hidden rounded bg-line"><motion.span className="block w-full bg-tomato" initial={false} animate={{ height: i < step ? "100%" : "0%" }} transition={{ duration: 0.8 }} /></span>}<motion.span animate={now && s !== "done" ? { scale: [1, 1.1, 1] } : { scale: 1 }} transition={now ? { repeat: Infinity, duration: 1.8 } : {}} className={`grid size-12 shrink-0 place-items-center rounded-full ${on ? "bg-tomato text-white" : "bg-paper text-dim"}`}>{i < step ? <Check size={21} /> : <I size={21} />}</motion.span><div className="pt-2.5"><p className={`text-lg leading-tight ${now ? "font-bold" : on ? "font-semibold" : "text-dim"}`}>{lab(s)}</p>{at && on && <p className="num text-base text-dim">{time(at)}</p>}</div></li>; })}</ol>
        <div className="space-y-4"><div className="rounded-2xl bg-card p-5 md:p-6"><ul className="space-y-2">{o.lines.map((l, i) => <li key={i} className="flex gap-3"><b className="num">{l.qty}×</b><div className="min-w-0 flex-1"><p className="leading-snug">{l.name}</p>{l.labels.length > 0 && <p className="text-sm text-dim">{l.labels.join(", ")}</p>}</div><span className="num">{euro(l.unit * l.qty)}</span></li>)}</ul><p className="num mt-4 flex justify-between border-t border-line pt-3 text-xl font-bold"><span>{t("Totaal", "Total")}</span>{euro(o.total)}</p>{o.fee > 0 && <p className="num text-base text-dim">{t("Inclusief", "Including")} {euro(o.fee)} {t("bezorgkosten", "delivery")}</p>}</div>
          <a href="tel:+31703010101" className="btn btn-line w-full"><Phone size={18} />{t("Bel Pronto", "Call Pronto")}</a><Link href="/menu" className="btn btn-gold w-full">{t("Terug naar menu", "Back to menu")}</Link>
          {kitchen && <div className="rounded-2xl border-2 border-dashed border-golddeep p-5"><p className="font-bold">{t("Demo: speel zelf de keuken", "Demo: play the kitchen")}</p><p className="mb-3 text-base text-dim">{t("Zet de status om en zie deze pagina live meebewegen.", "Change the status and watch this page update live.")}</p><a href={kitchen} target="_blank" rel="noreferrer" className="btn min-h-11 w-full bg-coal text-white">{t("Open keukenscherm", "Open kitchen screen")}</a></div>}</div>
      </div></>
  );
}
