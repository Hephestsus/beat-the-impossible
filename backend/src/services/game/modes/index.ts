import type { ModeEngine } from "../types.js";
import { battleEngine } from "./battle.js";
import { chaosEngine } from "./chaos.js";
import { classicEngine } from "./classic.js";
import { craftEngine } from "./craft.js";
import { rpgEngine } from "./rpg.js";
import { scaleEngine } from "./scale.js";

export const ENGINES: Record<string, ModeEngine> = {
  classic: classicEngine,
  craft: craftEngine,
  scale: scaleEngine,
  battle: battleEngine,
  chaos: chaosEngine,
  rpg: rpgEngine,
};
