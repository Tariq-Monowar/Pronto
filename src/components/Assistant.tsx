"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Check, Flame, Mail, Mic, Plus, RotateCcw, Sparkles, Square } from "lucide-react";
import { BY_ID, euro, imageFor } from "@/lib/menu";
import { STARTERS, type Answer } from "@/lib/starters";
import { OWNER_Q } from "@/lib/brandable";
import { useStore, useT } from "@/lib/store";
import { Photo } from "./Photo";
import { PizzaStill } from "./Pizza";
import { Sheet } from "./Sheet";

type Msg = { role: "user" | "assistant"; content: string; mode?: Answer["mode"]; items?: Answer["items"]; followups?: string[]; added?: string[] };
function Thumb({ id }: { id: string }) {
  const p = BY_ID.get(id)!, img = imageFor(p);
  return <span className="relative grid size-[68px] shrink-0 place-items-center overflow-hidden rounded-xl bg-paper">{p.cat === "pizza" ? <PizzaStill {...p} px={200} className="size-[76px] max-w-none" /> : img ? <Photo src={img} className="absolute inset-0 h-full w-full object-cover" /> : <Flame size={22} className="text-golddeep" />}</span>;
}
export function Assistant() {
  const t = useT(), { aiOpen, aiSeed, set, lang, lines, choose } = useStore();
  const [msgs, setMsgs] = useState<Msg[]>([]), [text, setText] = useState(""), [busy, setBusy] = useState(false), [rec, setRec] = useState<"" | "on" | "wait">(""), [err, setErr] = useState("");
  const box = useRef<HTMLDivElement>(null), media = useRef<MediaRecorder | null>(null), ctrl = useRef<AbortController | null>(null);
  useEffect(() => { const b = box.current; if (b) b.scrollTo({ top: b.scrollHeight, behavior: "smooth" }); }, [msgs, busy]);
  const stop = () => { ctrl.current?.abort(); ctrl.current = null; setBusy(false); };
  const send = async (q: string) => {
    const content = q.trim().slice(0, 400); if (!content || ctrl.current) return;
    const ac = new AbortController(); ctrl.current = ac; setBusy(true); setErr(""); setText("");
    const hist: Msg[] = [...msgs, { role: "user", content }]; setMsgs(hist);
    const ans: Msg = { role: "assistant", content: "", items: [], followups: [], added: [] }; let live = true, begun = false;
    const show = () => { if (!live || ctrl.current !== ac) return; begun = true; const copy = { ...ans, items: [...ans.items!] }; setMsgs((ms) => [...hist, { ...copy, added: ms[hist.length]?.added ?? [] }]); };
    try {
      const r = await fetch("/api/assistant", { method: "POST", signal: ac.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang, cart: lines.slice(0, 20).map(({ id, qty }) => ({ id, qty })), shown: [...new Set(msgs.flatMap((m) => m.items?.map((i) => i.id) ?? []))].slice(-30), messages: hist.slice(-5).map((m) => ({ role: m.role, content: (m.content + (m.items?.length ? ` [${m.items.map((i) => BY_ID.get(i.id)?.name).join(", ")}]` : "")).slice(0, 400) || "-" })) }) });
      if (!r.ok || !r.body) throw new Error((await r.json().catch(() => ({}))).error);
      const rd = r.body.getReader(), dec = new TextDecoder(); let buf = "";
      for (;;) {
        const { done, value } = await rd.read(); if (done) break;
        buf += dec.decode(value, { stream: true }); const ls = buf.split("\n"); buf = ls.pop()!;
        for (const l of ls) { if (!l) continue; const o = JSON.parse(l); if (o.e) throw new Error("empty"); if (o.m) ans.mode = o.m; if (o.r) ans.content = o.r; if (o.i) ans.items!.push(o.i); if (o.f) ans.followups = o.f; }
        if (ans.content || ans.items!.length) show();
      }
    } catch (e) { if (!ac.signal.aborted) { if (!begun) setErr((e as Error).message === "rate" ? t("Even rustig aan, probeer het zo weer.", "A bit fast, try again in a moment.") : t("De hulp is even niet bereikbaar. Het menu werkt gewoon.", "The helper is unavailable right now. The menu works as usual.")); } }
    finally { live = false; if (ctrl.current === ac) { ctrl.current = null; setBusy(false); } }
  };
  useEffect(() => { if (aiOpen && aiSeed) { set({ aiSeed: "" }); void send(aiSeed); } /* eslint-disable-next-line */ }, [aiOpen, aiSeed]);
  useEffect(() => { if (!aiOpen && media.current?.state === "recording") { media.current.onstop = null; media.current.stream.getTracks().forEach((x) => x.stop()); media.current.stop(); setRec(""); } }, [aiOpen]);
  const voice = async () => {
    if (rec === "on") { media.current?.stop(); return; }
    setErr("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), m = new MediaRecorder(stream), chunks: Blob[] = []; media.current = m;
      m.ondataavailable = (e) => chunks.push(e.data);
      m.onstop = async () => {
        stream.getTracks().forEach((x) => x.stop()); setRec("wait");
        const type = m.mimeType || "audio/webm", f = new FormData(); f.set("audio", new File(chunks, `a.${type.includes("mp4") ? "mp4" : type.includes("ogg") ? "ogg" : "webm"}`, { type })); f.set("lang", lang);
        try { const r = await fetch("/api/voice", { method: "POST", body: f }), d = await r.json(); if (!r.ok) throw 0; setRec(""); void send(d.text); } catch { setRec(""); setErr(t("Ik kon je niet goed verstaan. Typ het anders even.", "I couldn't hear that well. Try typing it.")); }
      };
      m.start(); setRec("on"); setTimeout(() => m.state === "recording" && m.stop(), 20000);
    } catch { setErr(t("Geef toestemming voor je microfoon om te praten.", "Allow microphone access to speak.")); }
  };
  const take = (mi: number, items: Answer["items"]) => { choose(items); setMsgs((ms) => ms.map((x, k) => (k === mi ? { ...x, added: [...new Set([...(x.added ?? []), ...items.map((i) => i.id)])] } : x))); };
  const followups = msgs.at(-1)?.followups;
  return (
    <Sheet open={aiOpen} onClose={() => set({ aiOpen: false })} title={t("Keuzehulp", "Order helper")} side="right" z={70}>
      <div className="flex items-center gap-3 bg-coal px-4 pb-3.5 pt-4 text-white"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-tomato"><Flame size={22} /></span><div className="min-w-0"><h2 className="disp whitespace-nowrap text-[1.6rem] md:text-3xl">{t("Wat wordt het?", "What'll it be?")}</h2><p className="truncate text-sm text-white/70">{t("AI-keuzehulp uit ons eigen menu", "AI helper with our own menu")}</p></div>
        {msgs.length > 0 && <button onClick={() => { stop(); setMsgs([]); setErr(""); }} aria-label={t("Opnieuw beginnen", "Start over")} className="ml-auto mr-11 grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/10"><RotateCcw size={19} /></button>}</div>
      <div ref={box} className="min-h-[38dvh] flex-1 space-y-3.5 overflow-y-auto overscroll-contain px-4 py-4">
        {!msgs.length && <div><p className="mb-3 text-lg">{t("Vertel met hoeveel jullie zijn, waar je trek in hebt en wat het mag kosten.", "Tell me how many you are, what you crave and your budget.")}</p><div className="space-y-2">{STARTERS.map((s, k) => <motion.button initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * k }} key={s.q.nl} onClick={() => send(s.q[lang])} className="flex min-h-[68px] w-full items-center gap-3 rounded-2xl border border-line bg-white p-2 pr-4 text-left font-semibold leading-snug hover:border-golddeep"><Thumb id={s.items[0].id} />{s.q[lang]}</motion.button>)}<button onClick={() => send(OWNER_Q[lang])} className="flex min-h-[60px] w-full items-center gap-3 rounded-2xl bg-coal px-4 text-left font-semibold leading-snug text-white hover:bg-coal2"><Sparkles size={22} className="shrink-0 text-gold" />{OWNER_Q[lang]}</button></div></div>}
        {msgs.map((m, i) => { if (m.role === "user") return <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-coal px-4 py-2.5 text-white">{m.content}</motion.p>;
          const items = m.items ?? [], done = busy && i === msgs.length - 1 ? false : true, all = items.length > 0 && items.every((x) => m.added?.includes(x.id)), total = items.reduce((s, x) => s + BY_ID.get(x.id)!.price * x.qty, 0);
          return <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} key={i}>{m.content && <p aria-live={i === msgs.length - 1 ? "polite" : undefined} className={`w-fit max-w-[94%] rounded-2xl rounded-bl-md px-4 py-2.5 text-lg font-medium leading-snug ${m.mode === "info" ? "bg-coal text-white" : "bg-paper"}`}>{m.content}</p>}
            {m.mode === "info" && m.content && done && <div className="mt-2 flex flex-wrap gap-2"><a href={`mailto:info@brandablecode.com?subject=${encodeURIComponent("Pronto")}`} className="btn min-h-11 bg-coal px-4 text-white"><Mail size={17} />{t("Mail Tariq", "Email Tariq")}</a><a href="https://www.brandablecode.com/projects/restaurant" target="_blank" rel="noreferrer" className="btn btn-line min-h-11 px-4">{t("Ons restaurantwerk", "Our restaurant work")}</a></div>}
            {!!items.length && <div className="mt-2 overflow-hidden rounded-2xl border border-line bg-white"><ul className="divide-y divide-line">{items.map((it) => { const p = BY_ID.get(it.id)!, got = m.added?.includes(it.id); return <motion.li key={it.id} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ type: "spring", damping: 24, stiffness: 260 }} className="flex items-center gap-3 p-2 pr-2.5"><Thumb id={it.id} /><div className="min-w-0 flex-1"><p className="font-bold leading-tight">{it.qty > 1 && <span className="num text-tomatodeep">{it.qty}× </span>}{p.name}</p><p className="line-clamp-2 text-sm leading-snug text-dim">{it.why || p.desc}</p><p className="num text-base font-semibold">{euro(p.price * it.qty)}</p></div><button disabled={got} aria-label={got ? `${p.name}: ${t("toegevoegd", "added")}` : `${t("Voeg toe", "Add")}: ${p.name}`} onClick={() => take(i, [it])} className={`grid size-11 shrink-0 place-items-center rounded-full ${got ? "bg-leaf text-white" : "bg-tomato text-white hover:bg-tomatodeep"}`}>{got ? <Check size={19} /> : <Plus size={20} />}</button></motion.li>; })}</ul>
              {m.mode === "order" && done && <button disabled={all} onClick={() => take(i, items.filter((x) => !m.added?.includes(x.id)))} className={`btn w-full rounded-none ${all ? "bg-leaf text-white !opacity-100" : "btn-red"}`}>{all ? <><Check size={18} />{t("In je mand", "In your basket")}</> : <>{t("Alles toevoegen", "Add everything")} <span className="num">{euro(total)}</span></>}</button>}</div>}
          </motion.div>; })}
        {busy && msgs.at(-1)?.role === "user" && <div className="flex w-fit gap-1.5 rounded-2xl bg-paper px-4 py-4" role="status" aria-label={t("Denkt na", "Thinking")}>{[0, 1, 2].map((i) => <span key={i} className="dot" style={{ animationDelay: `${i * 0.15}s` }} />)}</div>}
        {!busy && !!followups?.length && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-wrap gap-2">{followups.map((f) => <button key={f} onClick={() => send(f)} className="min-h-11 rounded-full border border-golddeep px-4 text-base font-medium hover:bg-paper">{f}</button>)}</motion.div>}
        <AnimatePresence>{err && <motion.p role="alert" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="font-semibold text-tomatodeep">{err}</motion.p>}</AnimatePresence>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void send(text); }} className="border-t border-line p-3 pb-[calc(.75rem+env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-2"><button type="button" onClick={voice} disabled={busy || rec === "wait"} aria-label={rec === "on" ? t("Stop opname", "Stop recording") : t("Praat", "Speak")} className={`grid size-[52px] shrink-0 place-items-center rounded-xl ${rec === "on" ? "rec bg-tomato text-white" : "bg-paper"}`}>{rec === "on" ? <Square size={18} fill="currentColor" /> : <Mic size={21} />}</button>
          <input className="field min-w-0" value={text} maxLength={400} onChange={(e) => setText(e.target.value)} aria-label={t("Je vraag", "Your question")} placeholder={rec === "on" ? t("Ik luister…", "Listening…") : rec === "wait" ? t("Even verstaan…", "One moment…") : t("Waar heb je trek in?", "What do you crave?")} /><button disabled={!text.trim() || busy} aria-label={t("Verstuur", "Send")} className="grid size-[52px] shrink-0 place-items-center rounded-xl bg-tomato text-white disabled:opacity-40"><ArrowUp size={22} /></button></div>
        <p className="mt-2 text-center text-sm text-dim">{t("AI kan fouten maken. Bij allergie: bel 070 301 0101.", "AI can be wrong. Allergies: call 070 301 0101.")}</p>
      </form>
    </Sheet>
  );
}
