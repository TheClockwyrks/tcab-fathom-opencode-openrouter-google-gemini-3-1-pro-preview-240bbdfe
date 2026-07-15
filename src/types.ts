export type Vec2 = { x: number; y: number };
export enum GameState {
  Menu,
  HowToPlay,
  InTrench,
  Countdown,
  Paused,
  TrenchCleared,
  GameOver
}

export enum Direction {
  Up = 0,
  Down = 1,
  Left = 2,
  Right = 3
}

export const TILE_SIZE = 32;
export const MAZE_OFFSET_X = 64;
export const MAZE_OFFSET_Y = 80;
export const MAZE_COLS = 36;
export const MAZE_ROWS = 18;
