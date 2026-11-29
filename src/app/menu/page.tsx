import type { Metadata } from "next"; import { MenuView } from "@/components/MenuView";
export const metadata: Metadata = { title: "Menu" };
export default function Page() { return <MenuView />; }
