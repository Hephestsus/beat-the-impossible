import { judgeChaos, PERSONALITIES } from "../../ai/judges.js";
import { normalizeAnswer } from "../../../utils/text.js";
import { badRequest } from "../../../utils/errors.js";
import type { ModeEngine } from "../types.js";
import { pickRandom, requireText } from "../util.js";

export interface ChaosState {
  personality: string;
  lives: number;
  used: string[];
}

const STARTS = ["Rock", "Banana", "Toaster", "Rain", "Cat", "Pillow"];
export const CHAOS_LIVES = 3;

export const chaosEngine: ModeEngine<ChaosState> = {
  slug: "chaos",
  async init({ options }) {
    const personality = String(options?.personality ?? "professor");
    if (!PERSONALITIES[personality]) throw badRequest("Unknown judge personality");
    const startItem = pickRandom(STARTS);
    return { startItem, state: { personality, lives: CHAOS_LIVES, used: [startItem] } };
  },
  async play(session, input) {
    const text = requireText(input.text, 60);
    const s = session.state;
    if (s.used.some((u) => normalizeAnswer(u) === normalizeAnswer(text))) {
      return { result: "INVALID", input: text, explanation: `"${text}" was already played.`, emoji: "🔁", scoreDelta: 0, state: s };
    }
    const v = await judgeChaos({ personality: s.personality, previous: session.currentItem, input: text, used: s.used });
    if (!v.valid) {
      return { result: "INVALID", input: text, explanation: v.invalidReason || v.explanation, emoji: v.emoji || "🤔", scoreDelta: 0, state: s };
    }
    if (!v.wins) {
      const lives = s.lives - 1;
      return {
        result: "LOSE",
        input: text,
        explanation: v.explanation,
        emoji: v.emoji,
        data: { lives, stylePoints: 0 },
        scoreDelta: 0,
        state: { ...s, lives, used: [...s.used, v.name] },
        gameOver: lives <= 0 ? "LOST" : undefined,
      };
    }
    // Make sure the AI's counter is not a repeat; if it is, the player's answer stays current.
    const counter =
      v.counter && !s.used.some((u) => normalizeAnswer(u) === normalizeAnswer(v.counter!.name)) && normalizeAnswer(v.counter.name) !== normalizeAnswer(v.name)
        ? v.counter
        : null;
    const used = [...s.used, v.name, ...(counter ? [counter.name] : [])];
    return {
      result: "WIN",
      input: text,
      explanation: v.explanation,
      emoji: v.emoji,
      data: { stylePoints: v.stylePoints, counter },
      scoreDelta: 1 + v.stylePoints,
      newCurrent: counter ? counter.name : v.name,
      state: { ...s, used },
    };
  },
};
