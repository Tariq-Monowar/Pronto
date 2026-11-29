import { notFound } from "next/navigation";
import { checkToken, load } from "@/lib/server/orders";
import { Kitchen } from "@/components/Kitchen";
export const dynamic = "force-dynamic";
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string }> }) {
  const { id } = await params, { t } = await searchParams; if (!checkToken(id, t)) notFound();
  const o = await load(id); if (!o) notFound();
  return <Kitchen o={o} token={t!} />;
}
