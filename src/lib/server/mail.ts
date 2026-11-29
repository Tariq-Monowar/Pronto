import "server-only";
import nodemailer from "nodemailer";
import { euro } from "@/lib/menu";
import { kitchenToken, type Order } from "./orders";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const site = () => process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) || "http://localhost:3400";
function rows(o: Order) {
  return o.lines.map((l) => `<tr><td style="padding:8px 0;border-bottom:1px solid #eadfc8;vertical-align:top;font-weight:700">${l.qty}×</td><td style="padding:8px 10px;border-bottom:1px solid #eadfc8">${esc(l.name)}${l.labels.length ? `<br><span style="color:#7a6a4a;font-size:13px">${l.labels.map(esc).join(", ")}</span>` : ""}${l.note ? `<br><em>${esc(l.note)}</em>` : ""}</td><td style="padding:8px 0;border-bottom:1px solid #eadfc8;text-align:right;white-space:nowrap">${euro(l.unit * l.qty)}</td></tr>`).join("");
}
function shell(title: string, body: string) {
  return `<div style="background:#f3e7cf;padding:24px 12px;font-family:Arial,sans-serif;color:#181a1e"><div style="max-width:560px;margin:auto;background:#fffaf0;border-radius:14px;overflow:hidden"><div style="background:#181a1e;color:#e0b64c;padding:18px 24px;font-weight:800;font-size:20px">PRONTO <span style="font-weight:400;font-size:13px;color:#cbb98c">Pizza Grillroom, sinds 1994</span></div><div style="padding:24px"><h1 style="font-size:22px;margin:0 0 14px">${title}</h1>${body}</div><div style="padding:14px 24px;background:#efe2c6;font-size:12px;color:#6d5d3d">Voorbeeld (demo) door Brandable Code. Deze bestelling gaat niet naar de keuken van Pronto.</div></div></div>`;
}
const totals = (o: Order) => `<table style="width:100%;border-collapse:collapse">${rows(o)}<tr><td></td><td style="padding:8px 10px">Bezorgkosten</td><td style="text-align:right">${o.fee ? euro(o.fee) : "Gratis"}</td></tr><tr><td></td><td style="padding:4px 10px;font-weight:800;font-size:18px">Totaal</td><td style="text-align:right;font-weight:800;font-size:18px">${euro(o.total)}</td></tr></table>`;
const btn = (href: string, t: string) => `<p style="margin:20px 0 0"><a href="${href}" style="background:#d8412f;color:#fff;text-decoration:none;font-weight:800;padding:13px 22px;border-radius:10px;display:inline-block">${t}</a></p>`;

export async function sendOrderMails(o: Order) {
  const user = process.env.GMAIL_IMAP_USER, pass = process.env.GMAIL_IMAP_PASSWORD?.replace(/\s/g, "");
  if (!user || !pass) return false;
  const tx = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass }, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000 });
  const from = { name: "Pronto (demo)", address: user };
  const when = o.when === "asap" ? "Zo snel mogelijk" : `Om ${o.when}`;
  const jobs = [tx.sendMail({ from, to: process.env.ORDER_NOTIFY_EMAIL || user, subject: `[DEMO] Nieuwe bestelling ${o.number} · ${euro(o.total)} · ${o.mode === "delivery" ? "Bezorgen" : "Afhalen"}`,
    html: shell(`Bestelling ${o.number}`, `<p style="line-height:1.6;margin:0 0 14px"><b>${o.mode === "delivery" ? "Bezorgen" : "Afhalen"} · ${when}</b><br>${esc(o.name)}, ${esc(o.phone)}${o.address ? `<br>${esc(o.address)}` : ""}${o.note ? `<br><em>${esc(o.note)}</em>` : ""}<br>Betaling: contant</p>${totals(o)}${btn(`${site()}/keuken/${o.id}?t=${kitchenToken(o.id)}`, "Status bijwerken")}`) })];
  if (o.email) jobs.push(tx.sendMail({ from, to: o.email, subject: `[DEMO] Bedankt ${o.firstName}, bestelling ${o.number} is binnen`,
    html: shell(`Bedankt, ${esc(o.firstName)}!`, `<p style="line-height:1.6;margin:0 0 14px">We hebben je bestelling ontvangen. ${when}.</p>${totals(o)}${btn(`${site()}/order/${o.id}`, "Volg je bestelling live")}`) }));
  const res = await Promise.allSettled(jobs);
  for (const r of res) if (r.status === "rejected") console.error("order mail failed:", r.reason?.message);
  return res[0].status === "fulfilled";
}
