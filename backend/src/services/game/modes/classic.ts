import { judgeClassic } from "../../ai/judges.js";
import { normalizeAnswer } from "../../../utils/text.js";
import type { ModeEngine } from "../types.js";
import { requireText } from "../util.js";

export interface ClassicState {
  used: string[];
}

export const classicEngine: ModeEngine<ClassicState> = {
  slug: "classic",
  async init({ custom }) {
    const startItem = custom?.startItem || "Rock";
    return { startItem, state: { used: [startItem] } };
  },
  async play(session, input, custom) {
    const text = requireText(input.text, 60);
    const used = session.state.used;
    const norm = normalizeAnswer(text);
    if (used.some((u) => normalizeAnswer(u) === norm)) {
      return { result: "INVALID", input: text, explanation: `"${text}" was already used. Try something new.`, emoji: "🔁", scoreDelta: 0, state: session.state };
    }
    const v = await judgeClassic({ previous: session.currentItem, input: text, used, houseRule: custom?.rule || undefined });
    if (!v.valid) {
      return { result: "INVALID", input: text, explanation: v.invalidReason || v.explanation, emoji: v.emoji || "🤔", scoreDelta: 0, state: session.state };
    }
    if (!v.wins) {
      return { result: "LOSE", input: text, explanation: v.explanation, emoji: v.emoji, scoreDelta: 0, state: session.state, gameOver: "LOST" };
    }
    const nextUsed = [...used, v.name];
    if (normalizeAnswer(v.name) !== norm) nextUsed.push(text);
    return { result: "WIN", input: text, explanation: v.explanation, emoji: v.emoji, scoreDelta: 1, newCurrent: v.name, state: { used: nextUsed } };
  },
};
