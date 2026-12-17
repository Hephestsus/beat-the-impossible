/** Normalize a player answer for repeat detection: lowercase, trim, no articles/punctuation. */
export function normalizeAnswer(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\b(a|an|the)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(?<=\w{3})s$/, ""); // naive plural strip: "rocks" -> "rock"
}

/** Clean user input before it is shown or sent to the AI. */
export function cleanInput(input: string): string {
  return input.replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
}

export function titleCase(s: string): string {
  return s.replace(/\b\p{L}/gu, (c) => c.toUpperCase());
}
