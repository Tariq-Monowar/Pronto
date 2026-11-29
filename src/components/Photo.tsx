"use client";
import { UtensilsCrossed } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** Photo that tries again when the connection drops, and never shows a broken-image icon. */
export function Photo({ src, className = "", eager }: { src: string; className?: string; eager?: boolean }) {
  const [n, setN] = useState(0), [ok, setOk] = useState(false), ref = useRef<HTMLImageElement>(null);
  const fail = () => { if (n < 4) setTimeout(() => setN((x) => x + 1), 600 * 2 ** n); };
  useEffect(() => { const i = ref.current; if (i?.complete) { if (i.naturalWidth) setOk(true); else fail(); } /* eslint-disable-next-line */ }, [n]);
  return <>{!ok && <span aria-hidden className="absolute inset-0 grid place-items-center bg-line/60 text-golddeep"><UtensilsCrossed size={24} /></span>}
    <img ref={ref} src={n ? `${src}?r=${n}` : src} alt="" loading={eager ? "eager" : "lazy"} decoding="async" onLoad={() => setOk(true)} onError={fail} className={`${className} ${ok ? "" : "opacity-0"}`} /></>;
}
