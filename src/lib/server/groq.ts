import "server-only";
const URL_ = "https://api.groq.com/openai/v1";
/** Streams the answer as text. Falls back to the smaller model, which has its own quota. Null when both refuse. */
export async function groqStream(messages: { role: string; content: string }[], signal: AbortSignal, temperature = 0.5): Promise<AsyncGenerator<string> | null> {
  for (const model of ["openai/gpt-oss-120b", "openai/gpt-oss-20b"]) {
    try {
      const r = await fetch(`${URL_}/chat/completions`, { method: "POST", signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]), headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model, messages, stream: true, temperature, max_completion_tokens: 600, reasoning_effort: "low" }) });
      if (!r.ok || !r.body) { console.error("groq", model, r.status, (await r.text()).slice(0, 160)); continue; }
      return read(r.body, model);
    } catch (e) { if (signal.aborted) return null; console.error("groq", model, (e as Error).message); }
  }
  return null;
}
async function* read(body: ReadableStream<Uint8Array>, model: string) {
  let buf = ""; const dec = new TextDecoder(), rd = body.getReader();
  for (;;) {
    const { done, value } = await rd.read(); if (done) return;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split("\n"); buf = lines.pop()!;
    for (const l of lines) {
      if (!l.startsWith("data: ") || l === "data: [DONE]") continue;
      const j = JSON.parse(l.slice(6)); const u = j.x_groq?.usage ?? j.usage;
      if (u) console.log(`ai ${model} in=${u.prompt_tokens} out=${u.completion_tokens} total=${u.total_tokens}`);
      const t = j.choices?.[0]?.delta?.content; if (t) yield t as string;
    }
  }
}
export async function groqTranscribe(file: File, language: string) {
  const f = new FormData();
  f.set("file", file, file.name || "audio.webm"); f.set("model", "whisper-large-v3-turbo"); f.set("language", language);
  f.set("prompt", "Pronto Leidschendam: pizza margherita, kapsalon, dürüm, lamsshoarma, kipdöner, knoflooksaus, Turkse pizza.");
  const r = await fetch(`${URL_}/audio/transcriptions`, { method: "POST", signal: AbortSignal.timeout(25000), headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` }, body: f });
  if (!r.ok) { console.error("groq voice", r.status, (await r.text()).slice(0, 200)); return null; }
  return String((await r.json()).text ?? "").trim();
}
