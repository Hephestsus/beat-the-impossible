import { z } from "zod";

const emoji = z.string().max(16).catch("❓");
const reason = z.string().max(300).catch("");
const explanation = z.string().min(1).max(500);
const shortName = z.string().min(1).max(80);

export const classicVerdict = z.object({
  valid: z.boolean(),
  invalidReason: reason,
  wins: z.boolean(),
  name: shortName,
  emoji,
  explanation,
});
export type ClassicVerdict = z.infer<typeof classicVerdict>;

export const scaleVerdict = z.object({
  valid: z.boolean(),
  invalidReason: reason,
  name: shortName,
  emoji,
  sizeMeters: z.coerce.number().nonnegative(),
  explanation,
});
export type ScaleVerdict = z.infer<typeof scaleVerdict>;

export const battleVerdict = z.object({
  valid: z.boolean(),
  invalidReason: reason,
  name: shortName,
  universe: z.string().max(80).catch(""),
  emoji,
  wins: z.boolean(),
  explanation,
});
export type BattleVerdict = z.infer<typeof battleVerdict>;

export const chaosVerdict = z.object({
  valid: z.boolean(),
  invalidReason: reason,
  wins: z.boolean(),
  name: shortName,
  emoji,
  explanation,
  stylePoints: z.coerce.number().int().min(0).max(3).catch(1),
  counter: z
    .object({ name: shortName, emoji, line: z.string().max(300).catch("") })
    .nullable()
    .catch(null),
});
export type ChaosVerdict = z.infer<typeof chaosVerdict>;

export const craftResult = z.object({
  result: z.string().min(1).max(50),
  emoji,
  description: z.string().min(1).max(300),
});
export type CraftResult = z.infer<typeof craftResult>;

export const rpgTurn = z.object({
  narration: z.string().min(1).max(1200),
  emoji,
  hpChange: z.coerce.number().int().catch(0),
  goldChange: z.coerce.number().int().catch(0),
  itemsGained: z.array(z.string().max(40)).max(3).catch([]),
  itemsLost: z.array(z.string().max(40)).max(3).catch([]),
  location: z.string().min(1).max(60).catch("Unknown place"),
  choices: z.array(z.string().max(120)).min(1).max(4),
  victory: z.boolean().catch(false),
});
export type RpgTurn = z.infer<typeof rpgTurn>;
