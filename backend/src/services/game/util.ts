import { badRequest } from "../../utils/errors.js";
import { cleanInput } from "../../utils/text.js";

export function requireText(text: string | undefined, max: number, label = "answer"): string {
  const t = cleanInput(text ?? "");
  if (!t) throw badRequest(`Please type an ${label}.`);
  if (t.length > max) throw badRequest(`Keep it under ${max} characters.`);
  return t;
}

export function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
