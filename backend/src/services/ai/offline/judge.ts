/**
 * Offline judge: deterministic rules over a small knowledge base.
 * Used only when no AI key is configured, so the game stays playable in development.
 */
import { normalizeAnswer, titleCase } from "../../../utils/text.js";
import type {
  BattleVerdict,
  ChaosVerdict,
  ClassicVerdict,
  CraftResult,
  RpgTurn,
  ScaleVerdict,
} from "../schemas.js";
import { CHARACTERS, COUNTERS, ITEMS, POWER_WORDS, RECIPES, type Character, type KbItem } from "./knowledge.js";

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function findIn<T extends { name: string; aliases: string[] }>(list: T[], input: string): T | undefined {
  const n = normalizeAnswer(input);
  const exact = list.find((i) => normalizeAnswer(i.name) === n || i.aliases.some((a) => normalizeAnswer(a) === n));
  if (exact) return exact;
  // "a big angry bear" -> bear (longest name contained as a whole word)
  const candidates = list
    .flatMap((i) => [i.name, ...i.aliases].map((label) => ({ item: i, label: normalizeAnswer(label) })))
    .filter(({ label }) => label.length > 2 && new RegExp(`\\b${label.replace(/[-]/g, "\\-")}\\b`).test(n))
    .sort((a, b) => b.label.length - a.label.length);
  return candidates[0]?.item;
}

export const findItem = (input: string) => findIn(ITEMS, input);
export const findCharacter = (input: string) => findIn(CHARACTERS, input);

interface Resolved {
  name: string;
  emoji: string;
  power: number;
  tags: string[];
  known: boolean;
}

function resolve(input: string): Resolved | null {
  const n = normalizeAnswer(input);
  const item = findItem(input);
  let bonus = 0;
  for (const [re, add] of POWER_WORDS) if (re.test(n)) bonus += add;
  if (item) {
    const isExact = normalizeAnswer(item.name) === n || item.aliases.some((a) => normalizeAnswer(a) === n);
    return {
      name: isExact ? titleCase(item.name) : titleCase(input),
      emoji: item.emoji,
      power: Math.min(100, Math.max(1, item.power + (isExact ? 0 : bonus))),
      tags: item.tags,
      known: true,
    };
  }
  if (bonus !== 0) {
    return { name: titleCase(input), emoji: "✨", power: Math.min(100, Math.max(1, 25 + bonus)), tags: [], known: false };
  }
  return null;
}

function counterReason(attacker: Resolved, defender: Resolved): string | null {
  for (const [a, d, verb] of COUNTERS) {
    if (attacker.tags.includes(a) && defender.tags.includes(d)) return verb;
  }
  return null;
}

const unknownReason = (input: string) =>
  `The offline judge doesn't know "${input}". Try something more common — or set up an AI key for the full game.`;

export function offlineClassic(previous: string, input: string, houseRule?: string): ClassicVerdict {
  const next = resolve(input);
  const prev = resolve(previous) ?? { name: previous, emoji: "❓", power: 20, tags: [], known: false };
  if (!next) return { valid: false, invalidReason: unknownReason(input), wins: false, name: input, emoji: "🤔", explanation: unknownReason(input) };
  if (houseRule) {
    // Offline mode cannot interpret free-text rules; it only checks simple "only X" category rules.
    const m = houseRule.toLowerCase().match(/only (animals|food|weapons?|vehicles?|space)/);
    const tagFor: Record<string, string> = { animals: "animal", food: "food", weapon: "weapon", weapons: "weapon", vehicle: "vehicle", vehicles: "vehicle", space: "space" };
    if (m && !next.tags.includes(tagFor[m[1]])) {
      return { valid: false, invalidReason: `House rule: ${houseRule}`, wins: false, name: next.name, emoji: next.emoji, explanation: `That breaks the house rule: "${houseRule}".` };
    }
  }

  const win = counterReason(next, prev);
  const lose = counterReason(prev, next);
  let wins: boolean;
  let explanation: string;
  if (win && !lose) {
    wins = true;
    explanation = `${next.name} ${win} ${prev.name.toLowerCase()}. Classic.`;
  } else if (lose && !win) {
    wins = false;
    explanation = `Bad matchup: ${prev.name.toLowerCase()} ${lose} ${next.name.toLowerCase()}.`;
  } else if (next.power > prev.power) {
    wins = true;
    explanation = `${next.name} is simply more powerful than ${prev.name.toLowerCase()} and overwhelms it.`;
  } else if (next.power === prev.power) {
    wins = false;
    explanation = `${next.name} and ${prev.name.toLowerCase()} are an even match — a tie is not a win.`;
  } else {
    wins = false;
    explanation = `${next.name} is no match for ${prev.name.toLowerCase()}. It bounces right off.`;
  }
  return { valid: true, invalidReason: "", wins, name: next.name, emoji: next.emoji, explanation };
}

export function offlineScale(input: string): ScaleVerdict {
  const item = findItem(input);
  if (!item) return { valid: false, invalidReason: unknownReason(input), name: input, emoji: "🤔", sizeMeters: 0, explanation: unknownReason(input) };
  if (item.tags.includes("abstract")) {
    return { valid: false, invalidReason: `${titleCase(item.name)} has no physical size.`, name: titleCase(item.name), emoji: item.emoji, sizeMeters: 0, explanation: "Abstract ideas can't be measured." };
  }
  return {
    valid: true,
    invalidReason: "",
    name: titleCase(item.name),
    emoji: item.emoji,
    sizeMeters: item.size,
    explanation: `A typical ${item.name} is about ${formatSize(item.size)} across.`,
  };
}

export function formatSize(m: number): string {
  if (m === 0) return "0 m";
  if (m < 1e-6) return `${(m * 1e9).toPrecision(2)} nm`;
  if (m < 1e-3) return `${(m * 1e6).toPrecision(2)} µm`;
  if (m < 1) return `${+(m * 100).toPrecision(3)} cm`;
  if (m < 1000) return `${+m.toPrecision(3)} m`;
  if (m < 1e9) return `${+(m / 1000).toPrecision(3)} km`;
  if (m < 9.46e15) return `${(m / 1000).toExponential(1)} km`;
  return `${(m / 9.46e15).toExponential(1)} light-years`;
}

export function offlineBattle(opponent: string, input: string): BattleVerdict {
  const hero = findCharacter(input);
  if (!hero) {
    return { valid: false, invalidReason: `The offline judge doesn't recognise "${input}" as a fictional character.`, name: input, universe: "", emoji: "🤔", wins: false, explanation: "Pick a well-known fictional character." };
  }
  const foe: Character = findCharacter(opponent) ?? { name: opponent, aliases: [], universe: "", emoji: "❓", power: 40 };
  if (normalizeAnswer(hero.name) === normalizeAnswer(foe.name)) {
    return { valid: false, invalidReason: "A character can't fight themselves.", name: hero.name, universe: hero.universe, emoji: hero.emoji, wins: false, explanation: "Mirror matches are not allowed." };
  }
  const wins = hero.power > foe.power;
  const explanation = wins
    ? `${hero.name} out-powers ${foe.name} — ${foe.name} doesn't stand a chance against ${hero.universe} levels of strength.`
    : `${foe.name} is too strong; ${hero.name} gets sent flying back to ${hero.universe}.`;
  return { valid: true, invalidReason: "", name: hero.name, universe: hero.universe, emoji: hero.emoji, wins, explanation };
}

const PERSONALITY_LINES: Record<string, { win: string; lose: string }> = {
  professor: { win: "Logically sound. I'll allow it.", lose: "Your reasoning fails peer review." },
  gremlin: { win: "HEHEHE chaos approves!", lose: "Boring! The gremlin eats your answer." },
  poet: { win: "Like dawn devouring night, thy word prevails.", lose: "Alas, thy verse doth wither on the vine." },
  pirate: { win: "Arr, that be a worthy blow!", lose: "Ha! Ye'd not survive a day at sea, landlubber." },
  toddler: { win: "Yay!! That's SO strong!!", lose: "Nuh-uh! That's silly. You lose!" },
};

export function offlineChaos(personality: string, previous: string, input: string, used: string[]): ChaosVerdict {
  const base = offlineClassic(previous, input);
  if (!base.valid) return { ...base, stylePoints: 0, counter: null };
  let wins = base.wins;
  let quirk = "";
  const h = hash(input.toLowerCase() + previous.toLowerCase());
  const next = resolve(input)!;
  const prev = resolve(previous);
  const prevMighty = prev ? prev.tags.some((t) => ["cosmic", "divine"].includes(t)) : false;
  if (personality === "gremlin" && h % 5 === 0) {
    wins = !wins; // the gremlin is unpredictable
    quirk = wins ? "Logic says no, but the gremlin says YES because it's funnier." : "Logic says yes, but the gremlin is bored of it. Denied!";
  } else if (personality === "professor" && wins && prev && next.power - prev.power < 5 && !counterReason(next, prev)) {
    wins = false;
    quirk = `The margin between ${next.name.toLowerCase()} and ${prev.name.toLowerCase()} is statistically insignificant.`;
  } else if (personality === "toddler" && !wins && !prevMighty && next.tags.some((t) => ["food", "animal", "cute", "love"].includes(t))) {
    wins = true;
    quirk = `${next.name} is the BEST so it wins. Duh!`;
  } else if (personality === "pirate" && !wins && next.tags.includes("water") && h % 2 === 0) {
    wins = true;
    quirk = `The sea always wins, matey. ${next.name} drags it to Davy Jones' locker.`;
  }

  const words = input.trim().split(/\s+/);
  let style = 1;
  if (personality === "poet") style = words.length >= 2 ? 3 : 1;
  else if (personality === "gremlin") style = 1 + (h % 3);
  else if (counterReason(next, prev ?? next)) style = 2;
  if (!wins) style = 0;

  const line = PERSONALITY_LINES[personality] ?? PERSONALITY_LINES.professor;
  const explanation = `${wins ? line.win : line.lose} ${quirk || base.explanation}`;

  let counter: ChaosVerdict["counter"] = null;
  if (wins) {
    const usedSet = new Set(used.map(normalizeAnswer));
    const options = ITEMS.filter(
      (i: KbItem) => i.power > next.power && i.power <= next.power + 25 && !usedSet.has(normalizeAnswer(i.name)) && normalizeAnswer(i.name) !== normalizeAnswer(input),
    );
    // Pick among the closest stronger answers so the duel escalates gradually.
    const closest = options.sort((x, y) => x.power - y.power).slice(0, 5);
    const pick = closest[h % Math.max(1, closest.length)] ?? ITEMS.find((i) => i.name === "nothing")!;
    counter = { name: titleCase(pick.name), emoji: pick.emoji, line: `I play ${titleCase(pick.name)}. Beat THAT.` };
  }
  return { ...base, wins, explanation, stylePoints: style, counter };
}

export function offlineCraft(a: string, b: string): CraftResult {
  const key = [a, b].map((s) => s.toLowerCase().trim()).sort().join("+");
  const known = RECIPES.get(key);
  if (known) return known;
  const [x, y] = [titleCase(a), titleCase(b)];
  if (x === y) return { result: `Giant ${x}`, emoji: "🔆", description: `Two ${x.toLowerCase()}s merged into something bigger.` };
  const prefixes: Record<string, string> = { Fire: "Burning", Water: "Soggy", Earth: "Stone", Air: "Flying", Life: "Living", Lightning: "Electric", Time: "Ancient" };
  if (prefixes[x]) return { result: `${prefixes[x]} ${y}`, emoji: "✨", description: `${y}, but ${prefixes[x].toLowerCase()}.` };
  if (prefixes[y]) return { result: `${prefixes[y]} ${x}`, emoji: "✨", description: `${x}, but ${prefixes[y].toLowerCase()}.` };
  return { result: `${x}-${y}`, emoji: "🧪", description: `A strange hybrid of ${x.toLowerCase()} and ${y.toLowerCase()}.` };
}

interface RpgSnapshot {
  hp: number;
  gold: number;
  inventory: string[];
  location: string;
  turn: number;
}

const RPG_PLACES = ["Whispering Woods", "Goblin Bridge", "Old Mine", "Foggy Swamp", "Ruined Tower", "Crystal Cave", "Dragon's Gate"];

export function offlineRpg(state: RpgSnapshot, action: string): RpgTurn {
  const a = action.toLowerCase();
  const h = hash(a + state.turn);
  const nextPlace = RPG_PLACES[Math.min(RPG_PLACES.length - 1, Math.floor((state.turn + 1) / 3))];
  if (nextPlace === "Dragon's Gate" && /(fight|attack|sword|slay|kill)/.test(a) && state.inventory.some((i) => /sword|amulet/i.test(i))) {
    return { narration: "You raise your weapon at the gate. The stone dragon cracks, crumbles, and the Impossible Stone rolls to your feet. You win!", emoji: "🏆", hpChange: 0, goldChange: 50, itemsGained: ["Impossible Stone"], itemsLost: [], location: nextPlace, choices: ["Celebrate"], victory: true };
  }
  if (/(fight|attack|punch|stab|kill)/.test(a)) {
    const won = h % 3 !== 0;
    return won
      ? { narration: "You charge at a snarling goblin and knock it out cold. It drops a pouch of coins.", emoji: "⚔️", hpChange: -1, goldChange: 6, itemsGained: [], itemsLost: [], location: nextPlace, choices: ["Search the area", "Keep walking", "Rest for a bit"], victory: false }
      : { narration: "The goblin was a decoy. Three more jump out of the bushes and pummel you before you escape.", emoji: "🤕", hpChange: -3, goldChange: 0, itemsGained: [], itemsLost: [], location: nextPlace, choices: ["Run away", "Fight back", "Drink something"], victory: false };
  }
  if (/(search|look|explore|loot|open)/.test(a)) {
    const loot = ["Rusty Sword", "Healing Herb", "Old Map", "Lucky Amulet"][h % 4];
    return { narration: `You poke around carefully and find a ${loot.toLowerCase()} hidden under some leaves.`, emoji: "🔍", hpChange: 0, goldChange: h % 4, itemsGained: [loot], itemsLost: [], location: state.location, choices: ["Move on", "Search again", "Rest"], victory: false };
  }
  if (/(rest|sleep|heal|eat|drink|herb)/.test(a)) {
    const usesHerb = state.inventory.includes("Healing Herb");
    return { narration: usesHerb ? "You chew the bitter healing herb. Warmth spreads through your body." : "You rest by a tree. A squirrel judges you silently.", emoji: "🛌", hpChange: usesHerb ? 4 : 1, goldChange: 0, itemsGained: [], itemsLost: usesHerb ? ["Healing Herb"] : [], location: state.location, choices: ["Continue the quest", "Search the area", "Talk to the squirrel"], victory: false };
  }
  if (/(talk|ask|greet|trade|buy)/.test(a)) {
    return { narration: "A travelling merchant appears out of nowhere. \"Swords, 10 gold. Advice, free: the dragon at the gate is made of stone.\"", emoji: "🧙", hpChange: 0, goldChange: 0, itemsGained: state.gold >= 10 && /buy|trade/.test(a) ? ["Merchant's Sword"] : [], itemsLost: [], location: state.location, choices: ["Buy a sword", "Head to the gate", "Search the area"], victory: false };
  }
  if (/(run|flee|escape|hide)/.test(a)) {
    return { narration: "You sprint away and trip over a root. Embarrassing, but you are safe.", emoji: "🏃", hpChange: -1, goldChange: 0, itemsGained: [], itemsLost: [], location: nextPlace, choices: ["Catch your breath", "Look around", "Keep going"], victory: false };
  }
  return { narration: `You decide to "${action}". The world shrugs. A cold wind pushes you further down the path.`, emoji: "🌫️", hpChange: 0, goldChange: 0, itemsGained: [], itemsLost: [], location: nextPlace, choices: ["Search the area", "Fight whatever is watching you", "Rest"], victory: false };
}

export function offlineRpgIntro(): RpgTurn {
  return {
    narration: "You wake up at the edge of the Whispering Woods with a note in your pocket: \"Bring back the Impossible Stone from Dragon's Gate.\" Somewhere, a goblin giggles.",
    emoji: "🌲",
    hpChange: 0,
    goldChange: 0,
    itemsGained: [],
    itemsLost: [],
    location: "Whispering Woods",
    choices: ["Search the area", "Follow the giggling", "Walk towards the mountains"],
    victory: false,
  };
}
