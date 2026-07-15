import { MAZE_LAYOUT } from './mazeLayout';
import { TILE_SIZE, MAZE_COLS, MAZE_ROWS, MAZE_OFFSET_X, MAZE_OFFSET_Y } from './types';

export enum VisState {
  Unrevealed = 0,
  Remembered = 1,
  Lit = 2
}

export class Maze {
  grid: string[][] = [];
  wallFrames: number[][] = [];
  memory: number[][] = [];
  currentVis: number[][] = [];

  constructor() {
    for (let r = 0; r < MAZE_ROWS; r++) {
      this.grid[r] = MAZE_LAYOUT[r].split('');
      this.wallFrames[r] = new Array(MAZE_COLS).fill(0);
      this.memory[r] = new Array(MAZE_COLS).fill(0);
      this.currentVis[r] = new Array(MAZE_COLS).fill(0);
    }
    this.computeWallFrames();
  }

  isSolid(r: number, c: number): boolean {
    if (r < 0 || r >= MAZE_ROWS) return true; // wrap tunnel is left/right
    // Wrap tunnel check
    if (r === 12 && (c < 0 || c >= MAZE_COLS)) return false;
    
    if (c < 0 || c >= MAZE_COLS) return true;
    return this.grid[r][c] === '#';
  }

  isDen(r: number, c: number): boolean {
    if (r < 0 || r >= MAZE_ROWS || c < 0 || c >= MAZE_COLS) return false;
    return this.grid[r][c] === 'D';
  }

  isGate(r: number, c: number): boolean {
    if (r < 0 || r >= MAZE_ROWS || c < 0 || c >= MAZE_COLS) return false;
    return this.grid[r][c] === 'G';
  }

  computeWallFrames() {
    // N=1, E=2, S=4, W=8
    for (let r = 0; r < MAZE_ROWS; r++) {
      for (let c = 0; c < MAZE_COLS; c++) {
        if (this.isSolid(r, c)) {
          let mask = 0;
          if (this.isSolid(r - 1, c)) mask |= 1;
          if (this.isSolid(r, c + 1)) mask |= 2;
          if (this.isSolid(r + 1, c)) mask |= 4;
          if (this.isSolid(r, c - 1)) mask |= 8;
          this.wallFrames[r][c] = mask;
        }
      }
    }
  }

  resetFog() {
    for (let r = 0; r < MAZE_ROWS; r++) {
      this.memory[r] = new Array(MAZE_COLS).fill(VisState.Unrevealed);
      this.currentVis[r] = new Array(MAZE_COLS).fill(VisState.Unrevealed);
    }
  }

  clearCurrentVis() {
    for (let r = 0; r < MAZE_ROWS; r++) {
      for (let c = 0; c < MAZE_COLS; c++) {
        this.currentVis[r][c] = this.memory[r][c];
      }
    }
  }

  markLit(r: number, c: number) {
    if (r < 0 || r >= MAZE_ROWS || c < 0 || c >= MAZE_COLS) return;
    this.memory[r][c] = VisState.Remembered;
    this.currentVis[r][c] = VisState.Lit;
  }
}
