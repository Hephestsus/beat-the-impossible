import { judgeBattle } from "../../ai/judges.js";
import { BATTLE_OPPONENTS } from "../../ai/offline/knowledge.js";
import { normalizeAnswer } from "../../../utils/text.js";
import type { ModeEngine } from "../types.js";
import { requireText } from "../util.js";

export interface BattleState {
  lives: number;
  round: number;
  opponent: { name: string; universe: string; emoji: string };
  used: string[];
}

export const BATTLE_LIVES = 3;

export const battleEngine: ModeEngine<BattleState> = {
  slug: "battle",
  async init() {
    const opponent = BATTLE_OPPONENTS[0];
    return { startItem: opponent.name, state: { lives: BATTLE_LIVES, round: 1, opponent, used: [] } };
  },
  async play(session, input) {
    const text = requireText(input.text, 60, "character");
    const s = session.state;
    if (s.used.some((u) => normalizeAnswer(u) === normalizeAnswer(text))) {
      return { result: "INVALID", input: text, explanation: `You already sent ${text} into battle. Pick someone else.`, emoji: "🔁", scoreDelta: 0, state: s };
    }
    const v = await judgeBattle({ opponent: s.opponent.name, universe: s.opponent.universe, input: text, used: s.used });
    if (!v.valid) {
      return { result: "INVALID", input: text, explanation: v.invalidReason || v.explanation, emoji: v.emoji || "🤔", scoreDelta: 0, state: s };
    }
    const used = [...s.used, v.name];
    const data = { fighter: v.name, universe: v.universe, opponent: s.opponent };
    if (!v.wins) {
      const lives = s.lives - 1;
      return {
        result: "LOSE",
        input: text,
        explanation: v.explanation,
        emoji: v.emoji,
        data: { ...data, lives },
        scoreDelta: 0,
        state: { ...s, lives, used },
        gameOver: lives <= 0 ? "LOST" : undefined,
      };
    }
    const nextIndex = s.round; // round is 1-based, so this is the next opponent
    if (nextIndex >= BATTLE_OPPONENTS.length) {
      return { result: "WIN", input: text, explanation: `${v.explanation} You defeated the entire ladder!`, emoji: "🏆", data, scoreDelta: 1, state: { ...s, used }, gameOver: "WON" };
    }
    const opponent = BATTLE_OPPONENTS[nextIndex];
    return {
      result: "WIN",
      input: text,
      explanation: v.explanation,
      emoji: v.emoji,
      data: { ...data, nextOpponent: opponent },
      scoreDelta: 1,
      newCurrent: opponent.name,
      state: { ...s, used, round: s.round + 1, opponent },
    };
  },
};
