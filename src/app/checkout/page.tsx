"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowLeft, Banknote } from "lucide-react";
import { euro } from "@/lib/menu";
import { useCart, useStore, useT } from "@/lib/store";
import { ModeSwitch, PostcodeField, Totals } from "@/components/Cart";

function slots() { const f = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date()), [h, m] = f.split(":").map(Number), out: string[] = []; for (let x = Math.max(16 * 60 + 30, Math.ceil((h * 60 + m + 45) / 15) * 15); x <= 22 * 60; x += 15) out.push(`${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`); return out; }
export default function Checkout() {
  const t = useT(), router = useRouter(), c = useCart(), { mode, postcode, customer, set, lines, placed } = useStore();
  const [when, setWhen] = useState("asap"), [note, setNote] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState<{ f: string; m: string } | null>(null), lock = useRef(false), [times] = useState(slots);
  const up = (k: keyof typeof customer) => (e: React.ChangeEvent<HTMLInputElement>) => { if (err?.f === k) setErr(null); set({ customer: { ...customer, [k]: e.target.value } }); };
  const MSG: Record<string, string> = { name: t("Vul je naam in.", "Enter your name."), phone: t("Vul een geldig telefoonnummer in.", "Enter a valid phone number."), email: t("Dit e-mailadres klopt niet.", "This email looks wrong."), street: t("Vul je straat in.", "Enter your street."), houseNo: t("Vul je huisnummer in.", "Enter your house number."), postcode: t("Vul je volledige postcode in, zoals 2263 HP.", "Enter your full postcode, like 2263 HP."), zone: t("Op deze postcode bezorgen we niet.", "We don't deliver to this postcode."), minimum: t("Je zit nog onder het minimumbedrag.", "You are below the minimum order."), rate: t("Te veel pogingen. Wacht even.", "Too many tries. Please wait."), item: t("Een product is gewijzigd. Controleer je mand.", "A product changed. Check your basket.") };
  const fail = (f: string) => { setErr({ f, m: MSG[f] ?? t("Er ging iets mis. Probeer het opnieuw.", "Something went wrong. Please retry.") }); setTimeout(() => document.querySelector<HTMLElement>(f === "postcode" || f === "zone" ? "form [data-postcode]" : `#f-${f}`)?.focus(), 40); };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); if (lock.current) return; lock.current = true; setBusy(true); setErr(null);
    try {
      const r = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lines: lines.map(({ id, qty, picks }) => ({ id, qty, picks })), mode, when, ...customer, postcode, note }) }), d = await r.json();
      if (!r.ok) { fail(String(d.error).replace("field:", "")); return; }
      router.push(`/order/${d.id}`); setTimeout(() => placed(d.id), 400);
    } catch { fail("net"); } finally { lock.current = false; setBusy(false); }
  };
  const F = (k: keyof typeof customer, label: string, p: React.InputHTMLAttributes<HTMLInputElement> = {}) => <div><label htmlFor={`f-${k}`} className="mb-1.5 block font-semibold">{label}</label><input id={`f-${k}`} className="field" value={customer[k]} onChange={up(k)} aria-invalid={err?.f === k} aria-describedby={err?.f === k ? "e" + k : undefined} {...p} />{err?.f === k && <p id={"e" + k} role="alert" className="mt-1 font-medium text-tomatodeep">{err.m}</p>}</div>;
  if (!c.rows.length) return <div className="wrap py-24 text-center"><h1 className="disp text-5xl">{t("Je mand is leeg", "Your basket is empty")}</h1><Link href="/menu" className="btn btn-red mt-6">{t("Naar het menu", "To the menu")}</Link></div>;
  return (
    <div className="wrap py-6 md:py-10"><Link href="/menu" className="mb-3 inline-flex min-h-11 items-center gap-2 font-semibold text-dim hover:text-ink"><ArrowLeft size={18} />{t("Terug naar menu", "Back to menu")}</Link><h1 className="disp mb-6 text-5xl md:text-6xl">{t("Bijna klaar", "Almost there")}</h1>
      <form onSubmit={submit} noValidate className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-7">
          <section className="space-y-4 rounded-2xl bg-card p-5 md:p-7"><h2 className="disp text-3xl">{t("Hoe wil je het?", "How do you want it?")}</h2><ModeSwitch />{mode === "delivery" ? <><PostcodeField /><div className="grid grid-cols-[1fr_110px] gap-3">{F("street", t("Straat", "Street"), { autoComplete: "address-line1" })}{F("houseNo", t("Nr.", "No."), { autoComplete: "address-line2" })}</div>{F("city", t("Plaats", "City"), { autoComplete: "address-level2" })}</> : <p>Prins Frederiklaan 488, 2263 HP Leidschendam</p>}
            <div><label htmlFor="when" className="mb-1.5 block font-semibold">{t("Wanneer?", "When?")}</label><select id="when" className="field" value={when} onChange={(e) => setWhen(e.target.value)}><option value="asap">{t("Zo snel mogelijk", "As soon as possible")}</option>{times.map((x) => <option key={x} value={x}>{x}</option>)}</select></div></section>
          <section className="space-y-4 rounded-2xl bg-card p-5 md:p-7"><h2 className="disp text-3xl">{t("Je gegevens", "Your details")}</h2>{F("name", t("Naam", "Name"), { autoComplete: "name" })}<div className="grid gap-4 sm:grid-cols-2">{F("phone", t("Telefoon", "Phone"), { type: "tel", autoComplete: "tel", inputMode: "tel" })}{F("email", t("E-mail (optioneel)", "Email (optional)"), { type: "email", autoComplete: "email", inputMode: "email" })}</div><div><label htmlFor="note" className="mb-1.5 block font-semibold">{t("Opmerking", "Note")}</label><textarea id="note" rows={2} maxLength={240} className="field" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("Bijv. bel kapot, graag kloppen", "E.g. doorbell broken, please knock")} /></div></section>
          <section className="rounded-2xl bg-card p-5 md:p-7"><h2 className="disp mb-3 text-3xl">{t("Betalen", "Payment")}</h2><p className="flex items-center gap-3 font-semibold"><Banknote className="text-leaf" />{mode === "delivery" ? t("Contant bij de bezorger", "Cash to the driver") : t("Contant bij afhalen", "Cash at pickup")}</p><p className="mt-2 text-base text-dim">{t("iDEAL wordt aangesloten op de rekening van het restaurant.", "iDEAL gets connected to the restaurant's account.")}</p></section>
        </div>
        <aside><div className="rounded-2xl bg-card p-5 md:p-6 lg:sticky lg:top-24"><h2 className="disp mb-3 text-3xl">{t("Je bestelling", "Your order")}</h2><ul className="mb-4 space-y-2.5">{c.rows.map((r) => <li key={r.key} className="flex gap-3"><b className="num">{r.qty}×</b><div className="min-w-0 flex-1"><p className="leading-snug">{r.p.name}</p>{r.labels.length > 0 && <p className="text-sm leading-snug text-dim">{r.labels.join(", ")}</p>}</div><span className="num">{euro(r.unit * r.qty)}</span></li>)}</ul><div className="border-t border-line pt-3"><Totals /></div>
          <p className="mt-3 rounded-xl bg-gold px-4 py-3 text-base font-semibold text-ink">{t("Dit is een proefbestelling: er wordt niets bezorgd en je betaalt niets.", "This is a test order: nothing is delivered or charged.")}</p>
          {err && <p role="alert" className="mt-3 rounded-xl bg-tomatodeep px-4 py-3 font-semibold text-white">{err.m}</p>}
          {c.short > 0 && <p className="mt-3 font-semibold text-tomatodeep">{t("Nog", "Add")} {euro(c.short)} {t("tot het minimum.", "to the minimum.")}</p>}
          <button disabled={busy || c.short > 0} className="btn btn-red mt-4 w-full text-lg">{busy ? t("Versturen…", "Sending…") : <>{t("Bestelling plaatsen", "Place order")} <span className="num">{euro(c.total)}</span></>}</button></div></aside>
      </form></div>
  );
}
