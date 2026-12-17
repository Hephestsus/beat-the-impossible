import type { AnswerResult } from "@prisma/client";

export interface PlayInput {
  text?: string;
  a?: string;
  b?: string;
}

export interface CustomRule {
  title: string;
  startItem: string;
  rule: string;
}

export interface EngineSession<S> {
  id: string;
  score: number;
  turnCount: number;
  startItem: string;
  currentItem: string;
  state: S;
}

export interface TurnOutcome<S> {
  result: AnswerResult;
  input: string;
  explanation: string;
  emoji: string;
  data?: Record<string, unknown>;
  scoreDelta: number;
  newCurrent?: string;
  state: S;
  gameOver?: "LOST" | "WON" | "FINISHED";
}

export interface InitResult<S> {
  startItem: string;
  state: S;
  /** Optional opening message stored as turn 0 (used by the RPG). */
  intro?: { explanation: string; emoji: string; data?: Record<string, unknown> };
}

export interface ModeEngine<S = any> {
  slug: string;
  init(opts: { options?: Record<string, unknown>; custom?: CustomRule | null }): Promise<InitResult<S>>;
  play(session: EngineSession<S>, input: PlayInput, custom?: CustomRule | null): Promise<TurnOutcome<S>>;
}
