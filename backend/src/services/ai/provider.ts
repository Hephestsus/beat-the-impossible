import type { ZodType } from "zod";
import { config } from "../../config.js";
import { HttpError } from "../../utils/errors.js";

export type ProviderName = "gemini" | "openrouter" | "offline";

export function activeProvider(): ProviderName {
  if (config.AI_PROVIDER === "gemini" && config.GEMINI_API_KEY) return "gemini";
  if (config.AI_PROVIDER === "openrouter" && config.OPENROUTER_API_KEY) return "openrouter";
  return "offline";
}

interface JsonRequest<T> {
  system: string;
  prompt: string;
  schema: ZodType<T, any, any>;
  temperature?: number;
}

/** Pulls the first JSON object out of a model reply (handles ```json fences and chatter). */
export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("No JSON object in model reply");
  return JSON.parse(candidate.slice(start, end + 1));
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), config.AI_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(system: string, prompt: string, temperature: number): Promise<string> {
  const url = `${config.GEMINI_BASE_URL}/models/${encodeURIComponent(config.GEMINI_MODEL)}:generateContent`;
  const res = await fetchWithTimeout(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": config.GEMINI_API_KEY! },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature, responseMimeType: "application/json", maxOutputTokens: 1024 },
    }),
  });
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text) throw new Error("Gemini returned an empty reply");
  return text;
}

async function callOpenRouter(system: string, prompt: string, temperature: number): Promise<string> {
  const res = await fetchWithTimeout(`${config.OPENROUTER_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.OPENROUTER_API_KEY}`,
      "X-Title": "Beat The Impossible",
    },
    body: JSON.stringify({
      model: config.OPENROUTER_MODEL,
      temperature,
      max_tokens: 1024,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: prompt },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenRouter HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = data.choices?.[0]?.message?.content ?? "";
  if (!text) throw new Error("OpenRouter returned an empty reply");
  return text;
}

/**
 * Asks the configured model for JSON matching `schema`.
 * Retries once with a corrective hint if the reply is malformed.
 */
export async function generateJson<T>({ system, prompt, schema, temperature = 0.4 }: JsonRequest<T>): Promise<T> {
  const provider = activeProvider();
  if (provider === "offline") throw new Error("generateJson called without an AI provider");
  const call = provider === "gemini" ? callGemini : callOpenRouter;

  let lastError: unknown;
  let currentPrompt = prompt;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const raw = await call(system, currentPrompt, temperature);
      const parsed = schema.safeParse(extractJson(raw));
      if (parsed.success) return parsed.data;
      lastError = parsed.error;
      currentPrompt = `${prompt}\n\nYour previous reply did not match the required JSON format (${parsed.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ")}). Reply again with ONLY the JSON object.`;
    } catch (err) {
      lastError = err;
    }
  }
  console.error("[ai] request failed:", lastError);
  throw new HttpError(503, "The AI judge is not responding right now. Please try again in a moment.");
}
