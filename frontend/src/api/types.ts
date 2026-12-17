export type SessionStatus = "ACTIVE" | "LOST" | "WON" | "FINISHED";
export type AnswerResult = "WIN" | "LOSE" | "INVALID" | "CRAFT" | "STORY";

export interface User {
  id: string;
  username: string;
  email: string;
  bio: string;
  createdAt: string;
}

export interface GameMode {
  slug: string;
  name: string;
  description: string;
  rules: string;
}

export interface Personality {
  id: string;
  name: string;
  emoji: string;
  style: string;
}

export interface Answer {
  turn: number;
  input: string;
  previous: string;
  result: AnswerResult;
  explanation: string;
  emoji: string;
  data: Record<string, any> | null;
  createdAt?: string;
}

export interface GameSession {
  id: string;
  status: SessionStatus;
  score: number;
  turnCount: number;
  startItem: string;
  currentItem: string;
  state: Record<string, any>;
  startedAt: string;
  endedAt: string | null;
  mode: { slug: string; name: string; rules: string };
  customGame: { id: string; title: string; rule: string } | null;
  user: { username: string } | null;
  answers: Answer[];
  isOwner: boolean;
}

export interface CustomGame {
  id: string;
  title: string;
  description: string;
  startItem: string;
  rule: string;
  likesCount: number;
  playsCount: number;
  isPublic: boolean;
  createdAt: string;
  author: { username: string };
  likedByMe: boolean;
  isMine?: boolean;
}

export interface UserStatistics {
  gamesPlayed: number;
  gamesWon: number;
  totalScore: number;
  bestScore: number;
  totalAnswers: number;
  lastPlayedAt: string | null;
}

export interface Profile {
  id: string;
  username: string;
  bio: string;
  createdAt: string;
  isMe: boolean;
  statistics: UserStatistics | null;
  perMode: { slug: string; name: string; games: number; best: number }[];
  customGames: { id: string; title: string; likesCount: number; playsCount: number }[];
}

export interface HistoryItem {
  id: string;
  status: SessionStatus;
  score: number;
  turnCount: number;
  startItem: string;
  currentItem: string;
  startedAt: string;
  mode: { slug: string; name: string };
  customGame: { id: string; title: string } | null;
}
