/** Static description of the six game modes. Seeded into the GameMode table. */
export const MODE_CATALOG = [
  {
    slug: "classic",
    name: "Classic",
    description: "What beats rock? Keep the chain going as long as you can.",
    rules: "Type something that beats the current thing. If the AI agrees, your answer becomes the new thing to beat. No repeats. One wrong answer and it's over. Score = length of your chain.",
    sortOrder: 1,
  },
  {
    slug: "craft",
    name: "Infinite Craft",
    description: "Combine two elements to discover new ones.",
    rules: "Start with Water, Fire, Earth and Air. Pick any two of your elements to combine them into something new. +1 point for every new element, +2 bonus if nobody has ever made it before. Finish whenever you like.",
    sortOrder: 2,
  },
  {
    slug: "scale",
    name: "Small to Large",
    description: "Every answer must be bigger than the last.",
    rules: "Start from a grain of sand. Name a physical thing that is bigger than the previous one. The AI estimates real-world sizes; at least 5% bigger to count. Abstract ideas are not allowed. One wrong answer ends the run.",
    sortOrder: 3,
  },
  {
    slug: "battle",
    name: "Character Battle",
    description: "Pick fictional fighters to defeat a ladder of opponents.",
    rules: "Each round you face a fictional opponent. Name a character from any game, movie, anime, comic or book who would win the fight. Each character can be used once. You have 3 lives. Beat all 20 opponents to win.",
    sortOrder: 4,
  },
  {
    slug: "chaos",
    name: "AI Chaos",
    description: "Duel an AI with a strange personality and taste.",
    rules: "Choose your judge. Beat the current thing, then the AI strikes back with its own answer you must beat next. The judge's personality decides what counts and awards up to 3 style points. 3 lives. Score = wins + style points.",
    sortOrder: 5,
  },
  {
    slug: "rpg",
    name: "WBR RPG",
    description: "A tiny text adventure with an AI game master.",
    rules: "Find the Impossible Stone at Dragon's Gate. Type anything you want to do or pick a suggestion. The AI game master decides what happens. Watch your HP: at 0 you lose. You have 25 turns. Score = turns survived + gold/5 + 25 for victory.",
    sortOrder: 6,
  },
] as const;

export type ModeSlug = (typeof MODE_CATALOG)[number]["slug"];
