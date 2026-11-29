"use client";
import { useEffect, useMemo, useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { BY_ID, euro, groupsFor, imageFor, priceOf, type Picks, type Product } from "@/lib/menu";
import { recipeFor, type Topping } from "@/lib/pizza";
import { useStore, useT } from "@/lib/store";
import { Photo } from "./Photo";
import { PizzaLive } from "./Pizza";
import { Sheet } from "./Sheet";

export function ProductSheet() {
  const head = useStore((s) => s.queue[0]), shift = useStore((s) => s.shift), set = useStore((s) => s.set);
  const p = head ? BY_ID.get(head.id) : undefined;
  return <Sheet open={!!p} onClose={() => set({ queue: [] })} title={p?.name ?? ""} z={80}>{p && <Body key={head!.id} p={p} start={head!.qty} done={shift} />}</Sheet>;
}
function Body({ p, start, done }: { p: Product; start: number; done: () => void }) {
  const t = useT(), lang = useStore((s) => s.lang), add = useStore((s) => s.add), groups = useMemo(() => groupsFor(p), [p]);
  const [picks, setPicks] = useState<Picks>({}), [qty, setQty] = useState(start), [tried, setTried] = useState(false), img = imageFor(p);
  useEffect(() => setTried(false), [p]);
  const priced = priceOf(p, picks), est = p.price + groups.flatMap((g) => g.choices.filter((c) => picks[g.key]?.includes(c.id))).reduce((s, c) => s + c.price, 0);
  const recipe = useMemo(() => { const r = recipeFor(p.name, p.desc), g = groups.find((x) => x.nl === "Extra toppings"); const extra = (g ? picks[g.key] ?? [] : []) as Topping[]; return { ...r, toppings: [...new Set([...r.toppings, ...extra])] }; }, [p, groups, picks]);
  const toggle = (k: string, id: string, multi: boolean, max: number) => setPicks((s) => { const cur = s[k] ?? []; const n = !multi ? [id] : cur.includes(id) ? cur.filter((x) => x !== id) : cur.length < max ? [...cur, id] : cur; const { [k]: _, ...rest } = s; return n.length ? { ...rest, [k]: n } : rest; });
  const submit = () => {
    if (!priced) { setTried(true); const g = groups.find((x) => x.required && !picks[x.key]?.length); document.getElementById(`grp-${g?.key}`)?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    add(p.id, qty, picks); done();
  };
  return (
    <>
      <div className="noscroll overflow-y-auto overscroll-contain">
        <div className={p.cat === "pizza" || img ? `relative flex h-60 items-center justify-center overflow-hidden md:h-72 ${p.cat === "pizza" ? "rays" : "bg-paper"}` : "h-12"}>
          {p.cat === "pizza" ? <PizzaLive recipe={recipe} seed={p.id} label={p.name} className="absolute left-1/2 top-1 h-auto w-[min(108%,500px)] max-w-none -translate-x-1/2 md:top-2" /> : img && <Photo src={img} eager className="absolute inset-0 h-full w-full object-cover" />}
        </div>
        <div className="px-5 pb-6 pt-5 md:px-8">
          <div className="flex items-baseline justify-between gap-4"><h2 className="disp text-4xl">{p.name}</h2><b className="num text-xl">{euro(p.price)}</b></div>
          {p.desc && <p className="mt-2 text-dim">{p.desc}</p>}
          {groups.map((g) => { const miss = tried && g.required && !picks[g.key]?.length; return (
            <fieldset key={g.key} id={`grp-${g.key}`} className="mt-6">
              <legend className="mb-2 flex w-full items-center gap-2 text-lg font-bold">{lang === "nl" ? g.nl : g.en}
                <span className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ${miss ? "bg-tomato text-white" : g.required ? "bg-coal text-gold" : "bg-paper text-dim"}`}>{g.required ? t("Verplicht", "Required") : t("Optioneel", "Optional")}</span></legend>
              {miss && <p role="alert" className="mb-2 font-semibold text-tomatodeep">{t("Maak hier nog een keuze.", "Please choose one.")}</p>}
              <div className="flex flex-wrap gap-2">{g.choices.map((c) => { const on = !!picks[g.key]?.includes(c.id); return (
                <button type="button" key={c.id} aria-pressed={on} onClick={() => toggle(g.key, c.id, g.multi, g.max)} className={`flex min-h-11 items-center gap-1.5 rounded-xl border-[1.5px] px-3.5 text-base transition-colors ${on ? "border-coal bg-coal text-white" : "border-line bg-white hover:border-golddeep"}`}>
                  {on && <Check size={16} className="text-gold" />}{lang === "nl" ? c.nl : c.en}{c.price > 0 && <span className={`num text-sm ${on ? "text-gold" : "text-dim"}`}>+{euro(c.price)}</span>}</button>); })}</div>
              {g.nl === "Extra toppings" && <p className="mt-2 text-sm text-dim">{t("Toppingprijs is een voorbeeldprijs.", "Topping price is an example price.")}</p>}
            </fieldset>); })}
          <p className="mt-6 text-sm text-dim">{t("Allergie? Bel ons vóór je bestelt: ", "Allergy? Call us before ordering: ")}<a className="font-semibold underline" href="tel:+31703010101">070 301 0101</a></p>
        </div>
      </div>
      <div className="flex items-center gap-3 border-t border-line bg-card p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:px-8">
        <Stepper qty={qty} minus={() => setQty((q) => Math.max(1, q - 1))} plus={() => setQty((q) => Math.min(30, q + 1))} />
        <button onClick={submit} className="btn btn-red min-w-0 flex-1 px-3">{t("Toevoegen", "Add")} <span className="num">{euro(est * qty)}</span></button>
      </div>
    </>
  );
}
export function Stepper({ qty, minus, plus, small }: { qty: number; minus: () => void; plus: () => void; small?: boolean }) {
  const t = useT(), s = small ? "size-11" : "size-12";
  return <div className="flex shrink-0 items-center rounded-xl border-[1.5px] border-line bg-white"><button onClick={minus} aria-label={t("Minder", "Less")} className={`grid place-items-center ${s}`}><Minus size={18} /></button><b className="num w-6 text-center" aria-live="polite">{qty}</b><button onClick={plus} aria-label={t("Meer", "More")} className={`grid place-items-center ${s}`}><Plus size={18} /></button></div>;
}
