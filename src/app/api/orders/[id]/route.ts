import { load, toPublic } from "@/lib/server/orders";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const o = await load((await params).id);
  return o ? Response.json(toPublic(o), { headers: { "Cache-Control": "no-store" } }) : Response.json({ error: "missing" }, { status: 404 });
}
