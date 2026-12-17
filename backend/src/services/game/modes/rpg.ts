import { rpgIntro, rpgTurnFor } from "../../ai/judges.js";
import type { ModeEngine } from "../types.js";
import { requireText } from "../util.js";

export interface RpgState {
  hp: number;
  maxHp: number;
  gold: number;
  inventory: string[];
  location: string;
  turn: number;
  maxTurns: number;
  choices: string[];
  log: string[];
}

export const RPG_MAX_TURNS = 25;
const MAX_ITEMS = 8;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(n)));

export function rpgScore(s: Pick<RpgState, "turn" | "gold">, victory: boolean): number {
  return s.turn + Math.floor(s.gold / 5) + (victory ? 25 : 0);
}

export const rpgEngine: ModeEngine<RpgState> = {
  slug: "rpg",
  async init() {
    const intro = await rpgIntro();
    const state: RpgState = {
      hp: 10,
      maxHp: 10,
      gold: 5,
      inventory: [],
      location: intro.location,
      turn: 0,
      maxTurns: RPG_MAX_TURNS,
      choices: intro.choices.slice(0, 3),
      log: [intro.narration.slice(0, 200)],
    };
    return { startItem: intro.location, state, intro: { explanation: intro.narration, emoji: intro.emoji, data: { choices: state.choices } } };
  },
  async play(session, input) {
    const action = requireText(input.text, 200, "action");
    const s = session.state;
    const t = await rpgTurnFor(
      { hp: s.hp, maxHp: s.maxHp, gold: s.gold, inventory: s.inventory, location: s.location, turn: s.turn, maxTurns: s.maxTurns, recent: s.log.slice(-6) },
      action,
    );
    const hpChange = clamp(t.hpChange, -4, 4);
    const goldChange = clamp(t.goldChange, -10, 15);
    const lost = new Set(t.itemsLost.map((i) => i.toLowerCase()));
    let inventory = s.inventory.filter((i) => !lost.has(i.toLowerCase()));
    for (const item of t.itemsGained) {
      if (inventory.length < MAX_ITEMS && !inventory.some((i) => i.toLowerCase() === item.toLowerCase())) inventory = [...inventory, item];
    }
    const next: RpgState = {
      ...s,
      hp: clamp(s.hp + hpChange, 0, s.maxHp),
      gold: Math.max(0, s.gold + goldChange),
      inventory,
      location: t.location,
      turn: s.turn + 1,
      choices: t.choices.slice(0, 3),
      log: [...s.log, `Player: ${action.slice(0, 80)} → ${t.narration.slice(0, 160)}`].slice(-10),
    };
    let gameOver: "LOST" | "WON" | "FINISHED" | undefined;
    let explanation = t.narration;
    if (next.hp <= 0) {
      gameOver = "LOST";
      explanation += " Your adventure ends here.";
    } else if (t.victory) {
      gameOver = "WON";
    } else if (next.turn >= next.maxTurns) {
      gameOver = "FINISHED";
      explanation += " The sun sets on your journey — you ran out of time.";
    }
    const newScore = rpgScore(next, gameOver === "WON");
    return {
      result: "STORY",
      input: action,
      explanation,
      emoji: t.emoji,
      data: { hpChange, goldChange, itemsGained: t.itemsGained, itemsLost: t.itemsLost, choices: next.choices },
      scoreDelta: newScore - session.score,
      newCurrent: next.location,
      state: next,
      gameOver,
    };
  },
};
