import { allow } from "@/lib/server/limit";
import { groqTranscribe } from "@/lib/server/groq";
export async function POST(req: Request) {
  if (!allow(req, "voice", 12, 5 * 60_000)) return Response.json({ error: "rate" }, { status: 429 });
  const f = await req.formData().catch(() => null), audio = f?.get("audio");
  if (!(audio instanceof File) || audio.size < 800 || audio.size > 4_000_000) return Response.json({ error: "audio" }, { status: 400 });
  const text = await groqTranscribe(audio, f?.get("lang") === "en" ? "en" : "nl").catch(() => null);
  return text ? Response.json({ text: text.slice(0, 400) }) : Response.json({ error: "unavailable" }, { status: 503 });
}
