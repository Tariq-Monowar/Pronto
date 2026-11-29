import { STATUSES, type Status } from "@/lib/order";
import { checkToken, load, save, toPublic } from "@/lib/server/orders";
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = await req.json().catch(() => null);
  if (!checkToken(id, b?.token)) return Response.json({ error: "forbidden" }, { status: 403 });
  const o = await load(id);
  if (!o) return Response.json({ error: "missing" }, { status: 404 });
  if (!STATUSES.includes(b.status)) return Response.json({ error: "status" }, { status: 400 });
  const status = b.status as Status;
  if (status !== o.status) { o.status = status; o.history.push({ s: status, at: Date.now() }); await save(o); }
  return Response.json(toPublic(o));
}
