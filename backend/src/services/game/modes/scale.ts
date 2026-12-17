import { judgeScale } from "../../ai/judges.js";
import { formatSize } from "../../ai/offline/judge.js";
import { normalizeAnswer } from "../../../utils/text.js";
import type { ModeEngine } from "../types.js";
import { pickRandom, requireText } from "../util.js";

export interface ScaleState {
  used: string[];
  currentSize: number;
}

const STARTS = [
  { name: "Grain of Sand", size: 0.001 },
  { name: "Ant", size: 0.005 },
  { name: "Pebble", size: 0.02 },
];

/** Required growth factor so near-identical sizes don't count. */
export const MIN_GROWTH = 1.05;

export const scaleEngine: ModeEngine<ScaleState> = {
  slug: "scale",
  async init() {
    const s = pickRandom(STARTS);
    return { startItem: s.name, state: { used: [s.name], currentSize: s.size } };
  },
  async play(session, input) {
    const text = requireText(input.text, 60);
    const { used, currentSize } = session.state;
    if (used.some((u) => normalizeAnswer(u) === normalizeAnswer(text))) {
      return { result: "INVALID", input: text, explanation: `"${text}" was already used.`, emoji: "🔁", scoreDelta: 0, state: session.state };
    }
    const v = await judgeScale({ previous: session.currentItem, previousSize: currentSize, input: text, used });
    if (!v.valid || !(v.sizeMeters > 0)) {
      return { result: "INVALID", input: text, explanation: v.invalidReason || "That has no measurable size.", emoji: v.emoji || "🤔", scoreDelta: 0, state: session.state };
    }
    const data = { sizeMeters: v.sizeMeters, sizeLabel: formatSize(v.sizeMeters), previousSize: currentSize, previousLabel: formatSize(currentSize) };
    if (v.sizeMeters < currentSize * MIN_GROWTH) {
      const same = v.sizeMeters >= currentSize / MIN_GROWTH;
      return {
        result: "LOSE",
        input: text,
        explanation: `${v.name} (~${data.sizeLabel}) is ${same ? "about the same size as" : "smaller than"} ${session.currentItem} (~${data.previousLabel}). ${v.explanation}`,
        emoji: v.emoji,
        data,
        scoreDelta: 0,
        state: session.state,
        gameOver: "LOST",
      };
    }
    return {
      result: "WIN",
      input: text,
      explanation: `${v.name} (~${data.sizeLabel}) is bigger than ${session.currentItem} (~${data.previousLabel}). ${v.explanation}`,
      emoji: v.emoji,
      data,
      scoreDelta: 1,
      newCurrent: v.name,
      state: { used: [...used, v.name, text], currentSize: v.sizeMeters },
    };
  },
};
