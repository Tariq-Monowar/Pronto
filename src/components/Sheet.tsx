"use client";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { useT } from "@/lib/store";

const stack: object[] = [];
export function Sheet({ open, onClose, title, children, side = "center", z = 60 }: { open: boolean; onClose: () => void; title: string; children: ReactNode; side?: "center" | "right"; z?: number }) {
  const t = useT(), box = useRef<HTMLDivElement>(null), close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const me = {}; stack.push(me);
    const before = document.activeElement as HTMLElement | null, sc = document.body.style.overflow;
    document.body.style.overflow = "hidden"; setTimeout(() => box.current?.focus(), 30);
    const key = (e: KeyboardEvent) => {
      if (stack.at(-1) !== me) return;
      if (e.key === "Escape") { e.stopImmediatePropagation(); close.current(); }
      if (e.key === "Tab" && box.current) {
        const f = [...box.current.querySelectorAll<HTMLElement>("button:not(:disabled),a[href],input,textarea,select")].filter((x) => x.offsetParent); if (!f.length) return;
        if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === box.current)) { e.preventDefault(); f.at(-1)!.focus(); }
        else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
      }
    };
    addEventListener("keydown", key); return () => { setTimeout(() => stack.splice(stack.indexOf(me), 1)); removeEventListener("keydown", key); document.body.style.overflow = sc; before?.focus?.(); };
  }, [open]);
  const right = side === "right";
  return (
    <AnimatePresence>
      {open && (
        <div className={`fixed inset-0 flex items-end ${right ? "md:items-stretch md:justify-end" : "justify-center md:items-center md:p-6"}`} style={{ zIndex: z }}>
          <motion.div className="absolute inset-0 bg-black/65" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 34, stiffness: 340 }}
            drag="y" dragListener={false}
            className={`relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-card text-ink outline-none ${right ? "md:max-h-none md:w-[440px] md:rounded-none" : "md:max-h-[88dvh] md:max-w-[860px] md:rounded-3xl"}`}>
            <button onClick={onClose} aria-label={t("Sluiten", "Close")} className="absolute right-3 top-3 z-20 grid size-11 place-items-center rounded-full bg-coal text-white"><X size={20} /></button>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
