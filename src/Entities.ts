import { Direction, Vec2, TILE_SIZE, MAZE_OFFSET_X, MAZE_OFFSET_Y, MAZE_COLS } from './types';
import { Maze } from './Maze';

export abstract class Entity {
  x: number = 0;
  y: number = 0;
  dir: Direction = Direction.Down;
  speed: number = 0;
  
  // For animation
  animTimer: number = 0;
  frame: number = 0;

  get center(): Vec2 {
    return { x: this.x, y: this.y };
  }

  get tileC(): number {
    return Math.floor((this.x - MAZE_OFFSET_X) / TILE_SIZE);
  }

  get tileR(): number {
    return Math.floor((this.y - MAZE_OFFSET_Y) / TILE_SIZE);
  }

  setTile(r: number, c: number) {
    this.x = MAZE_OFFSET_X + c * TILE_SIZE + TILE_SIZE / 2;
    this.y = MAZE_OFFSET_Y + r * TILE_SIZE + TILE_SIZE / 2;
  }

  move(dt: number, maze: Maze, desiredDir: Direction | null, canReverseAnywhere: boolean = false): { wrapped: boolean, hitCenter: boolean, hitWall: boolean } {
    const prevR = this.tileR;
    const prevC = this.tileC;

    // Allowed to reverse at any time
    if (desiredDir !== null) {
      if (
        (this.dir === Direction.Up && desiredDir === Direction.Down) ||
        (this.dir === Direction.Down && desiredDir === Direction.Up) ||
        (this.dir === Direction.Left && desiredDir === Direction.Right) ||
        (this.dir === Direction.Right && desiredDir === Direction.Left)
      ) {
        this.dir = desiredDir;
      }
    }

    let dx = 0, dy = 0;
    if (this.dir === Direction.Up) dy = -1;
    if (this.dir === Direction.Down) dy = 1;
    if (this.dir === Direction.Left) dx = -1;
    if (this.dir === Direction.Right) dx = 1;

    let moveDist = this.speed * dt;
    
    // We move continuously. But turning happens at tile centers.
    // distance to current tile center
    const cx = MAZE_OFFSET_X + this.tileC * TILE_SIZE + TILE_SIZE / 2;
    const cy = MAZE_OFFSET_Y + this.tileR * TILE_SIZE + TILE_SIZE / 2;
    
    // if we are moving towards the center, or we just crossed it
    const toCenter = (cx - this.x) * dx + (cy - this.y) * dy;
    
    let wrapped = false;

    let hitCenter = false;

    if (toCenter > 0 && toCenter <= moveDist) {
      hitCenter = true;
      this.x = cx;
      this.y = cy;
    }

    let hitWall = false;

    if (hitCenter) {
      moveDist -= toCenter;
      
      // At center, try to turn to desiredDir
      if (desiredDir !== null && desiredDir !== this.dir) {
        let ndx = 0, ndy = 0;
        if (desiredDir === Direction.Up) ndy = -1;
        if (desiredDir === Direction.Down) ndy = 1;
        if (desiredDir === Direction.Left) ndx = -1;
        if (desiredDir === Direction.Right) ndx = 1;
        
        let nr = this.tileR + ndy;
        let nc = this.tileC + ndx;
        if (nr === 12 && nc === -1) nc = MAZE_COLS - 1;
        if (nr === 12 && nc === MAZE_COLS) nc = 0;
        
        if (!maze.isSolid(nr, nc)) {
          this.dir = desiredDir;
          dx = ndx; dy = ndy;
        }
      }
      
      // Now check if we can continue in current direction
      let nr = this.tileR + dy;
      let nc = this.tileC + dx;
      if (nr === 12 && nc === -1) nc = MAZE_COLS - 1;
      if (nr === 12 && nc === MAZE_COLS) nc = 0;
      
      if (!maze.isSolid(nr, nc)) {
        this.x += dx * moveDist;
        this.y += dy * moveDist;
      } else {
        hitWall = true;
      }
    } else {
      this.x += dx * moveDist;
      this.y += dy * moveDist;
    }

    if (this.tileR === 12) {
      if (this.x < MAZE_OFFSET_X) {
        this.x += MAZE_COLS * TILE_SIZE;
        wrapped = true;
      } else if (this.x >= MAZE_OFFSET_X + MAZE_COLS * TILE_SIZE) {
        this.x -= MAZE_COLS * TILE_SIZE;
        wrapped = true;
      }
    }

    return { wrapped, hitCenter, hitWall };
  }
}
