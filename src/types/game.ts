export interface Player {
  id: string;
  name: string;
  score: number;
  isDrawer?: boolean;
  avatar?: number[];
}

export interface ChatItem {
  id: string;
  name: string;
  msg: string;
}

export interface GameSettingsData {
  rounds: number;
  drawTime: number;
  wordCount: number;
  customWords: string;
  customWordProbability: number;
  maxPlayers: number;
}

export interface RoundResultsData {
  word: string;
  players: Array<{ id: string; name: string; score: number; avatar?: number[]; roundPoints?: number }>;
  correctGuessers: string[];
}

export interface WordSelectionScore {
  name: string;
  score: number;
  avatar?: number[];
}