"use client";
import { useEffect, useRef } from "react";
import { drawBase, drawDrizzle, drawTopping, paint, place, recipeFor, type Placed, type Recipe } from "@/lib/pizza";

/** Still pizza for the menu: drawn once, when it scrolls into view. */
export function PizzaStill({ id, name, desc, px = 360, className }: { id: string; name: string; desc: string; px?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { paint(el, px, recipeFor(name, desc), id); io.disconnect(); } }, { rootMargin: "300px" });
    io.observe(el); return () => io.disconnect();
  }, [id, name, desc, px]);
  return <canvas ref={ref} className={className} role="img" aria-label={name} />;
}

/** Live pizza: new toppings drop in, the rest stays where it was. */
export function PizzaLive({ recipe, seed, className, label }: { recipe: Recipe; seed: string; className?: string; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null), born = useRef(new Map<string, number>()), raf = useRef(0);
  const sig = `${recipe.sauce}/${recipe.toppings.join()}/${recipe.drizzle ?? ""}`;
  useEffect(() => {
    const el = ref.current!, px = 900, R = px * 0.46; el.width = el.height = px;
    const c = el.getContext("2d")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const base = document.createElement("canvas"); base.width = base.height = px; const bc = base.getContext("2d")!; bc.translate(px / 2, px / 2); drawBase(bc, R, recipe, seed);
    const parts = place(recipe, seed, 0.78), now = performance.now(), old = born.current, next = new Map<string, number>();
    const fresh: Record<string, number> = {};
    for (const p of parts) { const t = old.get(p.seed); if (t !== undefined) next.set(p.seed, t); else { fresh[p.k] = (fresh[p.k] ?? 0) + 1; next.set(p.seed, calm ? 0 : now + 120 + fresh[p.k] * 34 + Object.keys(fresh).indexOf(p.k) * 260); } }
    born.current = next; cancelAnimationFrame(raf.current);
    const ease = (t: number) => { const u = t - 1; return 1 + 2.2 * u * u * u + 1.2 * u * u; };
    const frame = (t: number) => {
      let busy = false; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, px, px); c.drawImage(base, 0, 0); c.translate(px / 2, px / 2);
      const air: [Placed, number][] = [];
      for (const p of parts) { const k = (t - next.get(p.seed)!) / 380; if (k <= 0) { busy = true; continue; } if (k < 1) { busy = true; air.push([p, ease(k)]); } else drawTopping(c, R, p); }
      for (const [p, k] of air) drawTopping(c, R, p, Math.min(1, Math.max(0.01, k)));
      if (recipe.drizzle && !busy) drawDrizzle(c, R, recipe.drizzle, seed);
      if (busy) raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, seed]);
  return <canvas ref={ref} className={className} role="img" aria-label={label} />;
}
