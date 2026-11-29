"use client";
import { useState } from "react";
import { Phone } from "lucide-react";
import { euro } from "@/lib/menu";
import { STATUSES, STATUS_LABEL, type PublicOrder, type Status } from "@/lib/order";
export function Kitchen({ o, token }: { o: PublicOrder & { name: string; phone: string; address: string; note: string }; token: string }) {
  const [s, setS] = useState<Status>(o.status), [err, setErr] = useState(false), [busy, setBusy] = useState(false);
  const go = async (status: Status) => { setBusy(true); setErr(false); try { const r = await fetch(`/api/kitchen/${o.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, status }) }); if (!r.ok) throw 0; setS(status); } catch { setErr(true); } finally { setBusy(false); } };
  return <main className="min-h-dvh bg-coal p-4 text-white"><div className="mx-auto max-w-xl py-4"><p className="font-semibold text-gold">Keukenscherm (demo)</p><h1 className="disp num text-5xl">{o.number}</h1><p className="mt-2 text-lg"><b>{o.mode === "delivery" ? "Bezorgen" : "Afhalen"}</b> · {o.when === "asap" ? "zo snel mogelijk" : o.when}</p><p className="text-lg">{o.name}{o.address && <><br />{o.address}</>}</p><a href={`tel:${o.phone.replace(/[^\d+]/g, "")}`} className="mt-1 inline-flex min-h-11 items-center gap-2 text-gold"><Phone size={18} />{o.phone}</a>{o.note && <p className="mt-2 rounded-xl bg-gold px-4 py-3 font-bold text-ink">{o.note}</p>}
    <ul className="my-5 space-y-3 rounded-2xl bg-card p-5 text-ink">{o.lines.map((l, i) => <li key={i} className="flex gap-3 text-xl"><b className="num">{l.qty}×</b><div><p className="font-semibold leading-tight">{l.name}</p>{l.labels.length > 0 && <p className="text-lg font-bold text-tomatodeep">{l.labels.join(", ")}</p>}</div></li>)}<li className="num flex justify-between border-t border-line pt-3 text-xl font-bold"><span>Contant</span>{euro(o.total)}</li></ul>
    <div className="space-y-2.5">{STATUSES.map((x) => <button key={x} disabled={busy} aria-pressed={x === s} onClick={() => go(x)} className={`btn w-full text-lg ${x === s ? "bg-tomato text-white" : "bg-coal2 text-white hover:bg-white/15"}`}>{(o.mode === "pickup" && STATUS_LABEL[x].pickupNl) || STATUS_LABEL[x].nl}</button>)}</div>{err && <p role="alert" className="mt-3 font-bold text-[#ffb3a5]">Opslaan lukte niet. Probeer het opnieuw.</p>}</div></main>;
}
