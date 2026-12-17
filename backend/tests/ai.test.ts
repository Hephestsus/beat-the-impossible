import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { extractJson } from "../src/services/ai/provider.js";

describe("extractJson", () => {
  it("handles fenced and chatty replies", () => {
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJson('Sure! {"wins": true} hope that helps')).toEqual({ wins: true });
    expect(() => extractJson("no json here")).toThrow();
  });
});

describe("Gemini provider (mock server)", () => {
  let server: http.Server;
  const replies: string[] = [];
  const requests: any[] = [];

  beforeAll(async () => {
    server = http.createServer((req, res) => {
      let body = "";
      req.on("data", (c) => (body += c));
      req.on("end", () => {
        requests.push({ url: req.url, headers: req.headers, body: JSON.parse(body) });
        const text = replies.shift() ?? "{}";
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }));
      });
    });
    await new Promise<void>((r) => server.listen(0, r));
    process.env.AI_PROVIDER = "gemini";
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    vi.resetModules();
  });

  afterAll(() => {
    server.close();
    process.env.AI_PROVIDER = "offline";
  });

  it("sends the key in a header, validates JSON and retries on a bad reply", async () => {
    const { judgeClassic } = await import("../src/services/ai/judges.js");
    replies.push('{"wins": "maybe"}'); // invalid shape -> retry
    replies.push('{"valid":true,"invalidReason":"","wins":true,"name":"Paper","emoji":"📄","explanation":"Paper covers rock."}');
    const v = await judgeClassic({ previous: "Rock", input: "paper", used: ["Rock"] });
    expect(v).toMatchObject({ valid: true, wins: true, name: "Paper" });
    expect(requests).toHaveLength(2);
    expect(requests[0].headers["x-goog-api-key"]).toBe("test-key");
    expect(requests[0].url).not.toContain("test-key");
    expect(requests[0].body.contents[0].parts[0].text).toContain("<player>paper</player>");
    expect(requests[1].body.contents[0].parts[0].text).toContain("did not match");
  });

  it("fails with 503 when the model keeps returning garbage", async () => {
    const { judgeClassic } = await import("../src/services/ai/judges.js");
    replies.push("nope", "still nope");
    await expect(judgeClassic({ previous: "Rock", input: "x", used: [] })).rejects.toMatchObject({ status: 503 });
  });
});

describe("OpenRouter provider (mock server)", () => {
  let server: http.Server;
  const seen: any[] = [];

  beforeAll(async () => {
    server = http.createServer((req, res) => {
      let body = "";
      req.on("data", (c) => (body += c));
      req.on("end", () => {
        seen.push({ url: req.url, headers: req.headers, body: JSON.parse(body) });
        res.setHeader("content-type", "application/json");
        const content = '{"result":"Steam","emoji":"♨️","description":"Hot and cloudy."}';
        res.end(JSON.stringify({ choices: [{ message: { content } }] }));
      });
    });
    await new Promise<void>((r) => server.listen(0, r));
    process.env.AI_PROVIDER = "openrouter";
    process.env.OPENROUTER_API_KEY = "or-key";
    process.env.OPENROUTER_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    vi.resetModules();
  });

  afterAll(() => {
    server.close();
    process.env.AI_PROVIDER = "offline";
  });

  it("uses chat completions with JSON mode and a bearer token", async () => {
    const { craftCombine } = await import("../src/services/ai/judges.js");
    expect(await craftCombine("Water", "Fire")).toEqual({ result: "Steam", emoji: "♨️", description: "Hot and cloudy." });
    expect(seen[0].url).toBe("/chat/completions");
    expect(seen[0].headers.authorization).toBe("Bearer or-key");
    expect(seen[0].body.response_format).toEqual({ type: "json_object" });
    expect(seen[0].body.messages[0].role).toBe("system");
  });
});
