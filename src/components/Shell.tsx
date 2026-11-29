"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Flame, Home, Pizza, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { euro } from "@/lib/menu";
import { useCart, useHydrated, useStore, useT } from "@/lib/store";
import { Assistant } from "./Assistant";
import { CartSheet } from "./Cart";
import { ProductSheet } from "./ProductSheet";

export function Shell({ children }: { children: React.ReactNode }) {
  const ready = useHydrated(), t = useT(), path = usePathname(), { lang, set, bump } = useStore(), c = useCart();
  const count = ready ? c.count : 0, kitchen = path.startsWith("/keuken"), bare = kitchen || path === "/checkout";
  const nav = [["/menu", t("Menu", "Menu")], ["/maker", t("Pizzamaker", "Pizza maker")], ["/#contact", t("Contact", "Contact")]] as const;
  if (kitchen) return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
  return (
    <MotionConfig reducedMotion="user">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[99] focus:rounded-lg focus:bg-white focus:p-3">{t("Naar inhoud", "Skip to content")}</a>
      <header className="relative z-40 bg-coal text-white md:sticky md:top-0"><div className="wrap flex h-[60px] items-center gap-5 md:h-[68px]">
        <Link href="/" aria-label="Pronto home" className="relative block h-11 w-[150px] shrink-0 overflow-hidden"><img src="/img/logo.png" alt="Pronto Pizza Grillroom" className="absolute left-1/2 top-1/2 w-[186px] max-w-none -translate-x-1/2 -translate-y-1/2" /></Link>
        <nav className="ml-auto hidden items-center gap-5 lg:gap-7 md:flex" aria-label={t("Hoofdmenu", "Main")}>{nav.map(([h, l]) => <Link key={h} href={h} className={`font-semibold hover:text-gold ${path === h ? "text-gold" : ""}`}>{l}</Link>)}</nav>
        <button onClick={() => { const l = lang === "nl" ? "en" : "nl"; set({ lang: l }); document.documentElement.lang = l; }} className="ml-auto min-h-11 rounded-lg px-3 font-bold hover:text-gold md:ml-0" aria-label={lang === "nl" ? "Switch to English" : "Wissel naar Nederlands"}>{lang === "nl" ? "EN" : "NL"}</button>
        <button onClick={() => set({ aiOpen: true })} className="btn btn-line hidden min-h-11 px-4 text-gold lg:inline-flex"><Flame size={18} />{t("Keuzehulp", "Help me choose")}</button>
        <button onClick={() => set({ cartOpen: true })} className="btn btn-gold hidden min-h-11 px-4 md:inline-flex"><ShoppingBag size={18} /><span className="num">{count ? `${count} · ${euro(c.subtotal)}` : t("Mand", "Basket")}</span></button>
      </div></header>
      <main id="main" className={bare ? "" : "pb-24 md:pb-0"}>{children}</main>
      {!bare && <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-coal pb-[env(safe-area-inset-bottom)] text-white md:hidden" aria-label={t("Snelmenu", "Quick menu")}><div className="mx-auto grid h-[60px] max-w-md grid-cols-5 items-center">
        <Tab href="/" on={path === "/"} I={Home} l="Home" /><Tab href="/menu" on={path === "/menu"} I={UtensilsCrossed} l="Menu" />
        <button onClick={() => set({ aiOpen: true })} className="relative flex flex-col items-center text-sm font-semibold"><span className="absolute -top-8 grid size-[54px] place-items-center rounded-full border-4 border-coal bg-tomato"><Flame size={25} /></span><span className="mt-6">{t("Hulp", "Help")}</span></button>
        <Tab href="/maker" on={path === "/maker"} I={Pizza} l={t("Maker", "Maker")} />
        <button id="basket-tab" onClick={() => set({ cartOpen: true })} className="relative flex flex-col items-center gap-0.5 text-sm font-semibold"><ShoppingBag size={22} /><span className="num">{count ? euro(c.subtotal) : t("Mand", "Basket")}</span><AnimatePresence>{count > 0 && <motion.span key={bump} initial={{ scale: 1.7 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="num absolute -top-2 right-3 grid size-5 place-items-center rounded-full bg-gold text-xs font-bold text-ink">{count}</motion.span>}</AnimatePresence></button>
      </div></nav>}
      <CartSheet /><Assistant /><ProductSheet />
    </MotionConfig>
  );
}
function Tab({ href, on, I, l }: { href: string; on: boolean; I: typeof Home; l: string }) { return <Link href={href} aria-current={on ? "page" : undefined} className={`flex flex-col items-center gap-0.5 text-sm font-semibold ${on ? "text-gold" : "text-white/80"}`}><I size={22} />{l}</Link>; }
