"use client";
import { Flame, Leaf, Plus } from "lucide-react";
import { euro, imageFor, needsChoice, type Product } from "@/lib/menu";
import { quickAdd, useStore, useT } from "@/lib/store";
import { Photo } from "./Photo";
import { PizzaStill } from "./Pizza";

/** A copy of the dish flies to the basket. */
function fly(from: HTMLElement) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const src = from.closest("article")?.querySelector<HTMLElement>("canvas,img"), tab = document.getElementById("basket-tab"), a = (src ?? from).getBoundingClientRect();
  const b = tab?.offsetParent ? tab.getBoundingClientRect() : { left: innerWidth - 150, top: 14, width: 60, height: 40 };
  const g = document.createElement("div"); Object.assign(g.style, { position: "fixed", zIndex: "90", left: `${a.left + a.width / 2 - 32}px`, top: `${a.top + a.height / 2 - 32}px`, width: "64px", height: "64px", borderRadius: "50%", overflow: "hidden", pointerEvents: "none", background: "#cf3a27" });
  if (src instanceof HTMLCanvasElement) { const i = new Image(); i.src = src.toDataURL(); i.style.cssText = "width:100%;height:100%"; g.style.background = "none"; g.append(i); } else if (src instanceof HTMLImageElement) { const i = src.cloneNode() as HTMLImageElement; i.className = ""; i.style.cssText = "width:100%;height:100%;object-fit:cover"; g.append(i); }
  document.body.append(g); const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  g.animate([{ transform: "none" }, { transform: `translate(${dx * 0.45}px,${Math.min(dy * 0.3, -40) - 30}px) scale(1.1) rotate(120deg)`, offset: 0.45 }, { transform: `translate(${dx}px,${dy}px) scale(.2) rotate(360deg)`, opacity: 0.4 }], { duration: 620, easing: "cubic-bezier(.4,0,.2,1)" }).onfinish = () => g.remove();
}
export function ProductCard({ p, onDark }: { p: Product; onDark?: boolean }) {
  const t = useT(), set = useStore((s) => s.set), img = imageFor(p), pizza = p.cat === "pizza", choice = needsChoice(p), compact = !img && !pizza;
  const open = () => set({ queue: [{ id: p.id, qty: 1 }] });
  return (
    <article className={`group relative flex overflow-hidden rounded-2xl ${onDark ? "bg-coal2 text-white" : "bg-card"}`}>
      <div className="flex min-w-0 flex-1 flex-col py-4 pl-4 pr-1">
        <h3 className="text-lg font-bold leading-tight"><button onClick={open} className="text-left after:absolute after:inset-0">{p.name}</button></h3>
        {p.desc && <p className={`mt-1 line-clamp-2 text-base leading-snug ${onDark ? "text-white/70" : "text-dim"}`}>{p.desc}</p>}
        <div className="mt-auto flex items-center gap-2 pt-3"><b className="num text-lg">{euro(p.price)}</b>{p.spicy && <span className={`flex items-center gap-1 text-sm ${onDark ? "text-[#ffb3a5]" : "text-tomatodeep"}`}><Flame size={15} className="shrink-0" /><span className="sr-only">{t("Pittig", "Spicy")}</span></span>}{p.veg && !["sauzen", "dranken", "desserts"].includes(p.cat) && <span className={`flex items-center gap-1 text-sm ${onDark ? "text-[#a8dd8c]" : "text-leaf"}`}><Leaf size={15} className="shrink-0" /><span className="sr-only">{t("Zonder vlees", "Meat-free")}</span></span>}</div>
      </div>
      <div className={`relative m-3 shrink-0 self-center ${compact ? "size-11 self-end" : "size-[116px] sm:size-[124px]"}`}>
        {!compact && <div className={`absolute inset-0 grid place-items-center overflow-hidden rounded-xl ${onDark ? "bg-coal" : "bg-paper"}`}>{pizza ? <PizzaStill {...p} className="size-[96%] transition-transform duration-700 ease-out group-hover:rotate-[28deg]" /> : img && <Photo src={img} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />}</div>}
        <button aria-label={`${choice ? t("Kies opties", "Choose options") : t("Voeg toe", "Add")}: ${p.name}`} onClick={(e) => { if (!choice) fly(e.currentTarget); quickAdd(p); }} className={`absolute z-10 grid size-11 place-items-center rounded-full bg-tomato text-white transition-colors hover:bg-tomatodeep ${compact ? "bottom-0 right-0" : `-bottom-1.5 -right-1.5 ring-4 ${onDark ? "ring-coal2" : "ring-card"}`}`}><Plus size={21} /></button>
      </div>
    </article>
  );
}
