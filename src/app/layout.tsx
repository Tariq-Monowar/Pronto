import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { Shell } from "@/components/Shell";
import "./globals.css";
const b = Barlow({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-b" });
const d = Barlow_Condensed({ subsets: ["latin"], weight: ["800"], variable: "--font-d" });
export const metadata: Metadata = { title: { default: "Pronto Leidschendam · concept", template: "%s · Pronto concept" }, description: "Pizza, kapsalon, shoarma en pasta van Pizza Grillroom Pronto in Leidschendam. Voorbeeldsite door Brandable Code.", robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#16171a", viewportFit: "cover" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="nl" className={`${b.variable} ${d.variable}`} data-scroll-behavior="smooth"><body><Shell>{children}</Shell></body></html>;
}
