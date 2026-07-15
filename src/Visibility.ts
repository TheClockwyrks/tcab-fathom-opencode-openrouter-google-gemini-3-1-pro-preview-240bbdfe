import { MAZE_COLS, MAZE_ROWS, TILE_SIZE, MAZE_OFFSET_X, MAZE_OFFSET_Y } from './types';
import { Maze, VisState } from './Maze';
import { Entity } from './Entities';

export function computeVisibility(maze: Maze, forager: Entity, foragerG: number, flares: any[]) {
  maze.clearCurrentVis();

  const V = 96 + 64 * foragerG; // 3 to 5 tiles
  
  // Raycast from forager center to all tiles within V
  const fr = forager.tileR;
  const fc = forager.tileC;
  
  // A simple way to compute FoV is to check every tile within radius
  const maxTiles = Math.ceil(V / TILE_SIZE);
  
  for (let r = fr - maxTiles; r <= fr + maxTiles; r++) {
    for (let c = fc - maxTiles; c <= fc + maxTiles; c++) {
      if (r < 0 || r >= MAZE_ROWS || c < 0 || c >= MAZE_COLS) continue;
      
      const cx = MAZE_OFFSET_X + c * TILE_SIZE + TILE_SIZE / 2;
      const cy = MAZE_OFFSET_Y + r * TILE_SIZE + TILE_SIZE / 2;
      
      const dist = Math.hypot(cx - forager.x, cy - forager.y);
      if (dist <= V) {
        // Line of sight check
        let hasLoS = true;
        
        let x0 = fc, y0 = fr, x1 = c, y1 = r;
        let dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
        let dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
        let err = dx + dy, e2;
        
        while (true) {
          if (x0 === x1 && y0 === y1) break;
          // If the *current* tile is a wall, we can light *this* wall tile but it blocks further vision.
          // Wait, Bresenham visits tiles. If we hit a wall, that wall is visible, but subsequent tiles are not.
          if (maze.isSolid(y0, x0)) {
            if (y0 === r && x0 === c) {
              // The target tile itself is a wall, it is lit!
            } else {
              hasLoS = false;
            }
            break;
          }
          
          e2 = 2 * err;
          if (e2 >= dy) { err += dy; x0 += sx; }
          if (e2 <= dx) { err += dx; y0 += sy; }
        }
        
        if (hasLoS) {
          maze.markLit(r, c);
        }
      }
    }
  }

  // Also apply flares (radius 192, through walls)
  for (let flare of flares) {
    if (flare.active && (flare.phase === 'bloom' || flare.phase === 'fade')) {
      const maxT = Math.ceil(192 / TILE_SIZE);
      for (let r = flare.tileR - maxT; r <= flare.tileR + maxT; r++) {
        for (let c = flare.tileC - maxT; c <= flare.tileC + maxT; c++) {
          if (r < 0 || r >= MAZE_ROWS || c < 0 || c >= MAZE_COLS) continue;
          const cx = MAZE_OFFSET_X + c * TILE_SIZE + TILE_SIZE / 2;
          const cy = MAZE_OFFSET_Y + r * TILE_SIZE + TILE_SIZE / 2;
          if (Math.hypot(cx - flare.x, cy - flare.y) <= 192) {
            maze.markLit(r, c);
          }
        }
      }
    }
  }
}
