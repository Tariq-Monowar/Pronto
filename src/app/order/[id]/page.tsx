import { notFound } from "next/navigation";
import { kitchenToken, load, toPublic } from "@/lib/server/orders";
import { Track } from "@/components/Track";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const o = await load((await params).id); if (!o) notFound();
  return <Track first={toPublic(o)} kitchen={process.env.DEMO_MODE === "1" ? `/keuken/${o.id}?t=${kitchenToken(o.id)}` : null} />;
}
