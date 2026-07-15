import { Entity } from './Entities';
import { Direction, Vec2, TILE_SIZE, MAZE_OFFSET_X, MAZE_OFFSET_Y, MAZE_COLS } from './types';
import { Maze } from './Maze';
import { bfsNextStep } from './Pathfinding';

export abstract class Predator extends Entity {
  state: 'den' | 'wander' | 'chase' | 'linger' = 'den';
  fixR: number = -1;
  fixC: number = -1;
  lingerTimer: number = 0;
  releaseTimer: number = 0;
  
  // Base properties
  wanderSpeed: number = 116;
  chaseSpeed: number = 116;

  // Next junction choice
  nextR: number = -1;
  nextC: number = -1;

  markTimer: number = 0;

  abstract updateAI(dt: number, maze: Maze, forager: Entity, foragerG: number, inkCloud: {x:number, y:number, active:boolean}): void;

  pickRandomWander(maze: Maze) {
    let r = this.tileR, c = this.tileC;
    let dirs: Direction[] = [];
    
    const check = (dr: number, dc: number, dir: Direction) => {
      let nr = r + dr, nc = c + dc;
      if (nr === 12 && nc === -1) nc = MAZE_COLS - 1;
      if (nr === 12 && nc === MAZE_COLS) nc = 0;
      if (!maze.isSolid(nr, nc)) dirs.push(dir);
    };
    check(-1, 0, Direction.Up);
    check(1, 0, Direction.Down);
    check(0, -1, Direction.Left);
    check(0, 1, Direction.Right);

    // Don't reverse unless it's a dead end
    let backDir = this.getReverseDir();
    if (dirs.length > 1) {
      dirs = dirs.filter(d => d !== backDir);
    }
    if (dirs.length > 0) {
      const choice = dirs[Math.floor(Math.random() * dirs.length)];
      this.dir = choice;
    }
  }

  getReverseDir(): Direction {
    if (this.dir === Direction.Up) return Direction.Down;
    if (this.dir === Direction.Down) return Direction.Up;
    if (this.dir === Direction.Left) return Direction.Right;
    return Direction.Left;
  }

  updateMovement(dt: number, maze: Maze): {hitCenter: boolean, hitWall: boolean} {
    if (this.state === 'den') return {hitCenter: false, hitWall: false};
    
    let desiredDir: Direction | null = null;
    if (this.state === 'chase' || this.state === 'linger') {
      const nextStep = bfsNextStep(maze, this.tileR, this.tileC, this.fixR, this.fixC);
      if (nextStep) {
        if (nextStep.r === this.tileR - 1) desiredDir = Direction.Up;
        if (nextStep.r === this.tileR + 1) desiredDir = Direction.Down;
        if (nextStep.c === this.tileC - 1 || (this.tileC === 0 && nextStep.c === MAZE_COLS-1)) desiredDir = Direction.Left;
        if (nextStep.c === this.tileC + 1 || (this.tileC === MAZE_COLS-1 && nextStep.c === 0)) desiredDir = Direction.Right;
      }
    }

    const res = this.move(dt, maze, desiredDir, true);

    // If wander and hit center, we might need to pick a new direction
    if (this.state === 'wander' && res.hitCenter) {
      this.pickRandomWander(maze);
    }
    
    return res;
  }

  // Raycast for light/sight
  hasLineOfSight(maze: Maze, r1: number, c1: number, r2: number, c2: number): boolean {
    // Bresenham's line algorithm on tile grid
    let x0 = c1, y0 = r1, x1 = c2, y1 = r2;
    let dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    let dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy, e2;
    
    while (true) {
      if (maze.isSolid(y0, x0)) return false; // hit wall
      if (x0 === x1 && y0 === y1) break;
      e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
    return true;
  }
}
