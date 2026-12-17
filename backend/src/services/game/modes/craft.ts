import { prisma } from "../../../db.js";
import { craftCombine } from "../../ai/judges.js";
import { badRequest } from "../../../utils/errors.js";
import { titleCase } from "../../../utils/text.js";
import type { ModeEngine } from "../types.js";

export interface CraftState {
  inventory: { name: string; emoji: string }[];
}

export const CRAFT_START = [
  { name: "Water", emoji: "💧" },
  { name: "Fire", emoji: "🔥" },
  { name: "Earth", emoji: "🌍" },
  { name: "Air", emoji: "🌬️" },
];
const MAX_INVENTORY = 300;

export const craftEngine: ModeEngine<CraftState> = {
  slug: "craft",
  async init() {
    return { startItem: "Water, Fire, Earth, Air", state: { inventory: CRAFT_START } };
  },
  async play(session, input) {
    const inv = session.state.inventory;
    const find = (n?: string) => inv.find((i) => i.name.toLowerCase() === (n ?? "").trim().toLowerCase());
    const a = find(input.a);
    const b = find(input.b);
    if (!a || !b) throw badRequest("Pick two elements from your inventory.");
    if (inv.length >= MAX_INVENTORY) throw badRequest("Your inventory is full. Finish the game to save your score.");

    const pairKey = [a.name, b.name].map((s) => s.toLowerCase()).sort().join("+");
    let recipe = await prisma.craftRecipe.findUnique({ where: { pairKey } });
    let worldFirst = false;
    if (!recipe) {
      const made = await craftCombine(a.name, b.name);
      const result = titleCase(made.result.trim());
      recipe = await prisma.craftRecipe.upsert({
        where: { pairKey },
        create: { pairKey, result, emoji: made.emoji, description: made.description },
        update: {},
      });
      worldFirst = recipe.result === result;
    }
    const label = `${a.name} + ${b.name}`;
    const already = inv.some((i) => i.name.toLowerCase() === recipe!.result.toLowerCase());
    if (already) {
      return {
        result: "CRAFT",
        input: label,
        explanation: `${recipe.result} — you already have it. ${recipe.description}`,
        emoji: recipe.emoji,
        data: { result: recipe.result, isNew: false, worldFirst: false },
        scoreDelta: 0,
        newCurrent: recipe.result,
        state: session.state,
      };
    }
    return {
      result: "CRAFT",
      input: label,
      explanation: recipe.description,
      emoji: recipe.emoji,
      data: { result: recipe.result, isNew: true, worldFirst },
      scoreDelta: worldFirst ? 3 : 1,
      newCurrent: recipe.result,
      state: { inventory: [...inv, { name: recipe.result, emoji: recipe.emoji }] },
    };
  },
};
