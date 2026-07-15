import { MAZE_COLS, MAZE_ROWS } from './types';
import { Maze } from './Maze';

export function bfsNextStep(maze: Maze, startR: number, startC: number, targetR: number, targetC: number): { r: number, c: number } | null {
  if (startR === targetR && startC === targetC) return null;

  // BFS from target back to start
  const dist: number[][] = Array(MAZE_ROWS).fill(0).map(() => Array(MAZE_COLS).fill(999999));
  dist[targetR][targetC] = 0;
  const q: [number, number][] = [[targetR, targetC]];

  let head = 0;
  while(head < q.length) {
    const [r, c] = q[head++];
    const d = dist[r][c];

    if (r === startR && c === startC) break;

    const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      if (nr === 12 && nc === -1) nc = MAZE_COLS - 1;
      if (nr === 12 && nc === MAZE_COLS) nc = 0;

      if (nr >= 0 && nr < MAZE_ROWS && nc >= 0 && nc < MAZE_COLS) {
        if (!maze.isSolid(nr, nc) && dist[nr][nc] > d + 1) {
          dist[nr][nc] = d + 1;
          q.push([nr, nc]);
        }
      }
    }
  }

  // Find neighbor of start that has dist = dist[start] - 1
  let minD = dist[startR][startC];
  if (minD >= 999999) return null; // No path

  let bestNR = -1, bestNC = -1;
  const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
  for (const [dr, dc] of dirs) {
    let nr = startR + dr;
    let nc = startC + dc;
    if (nr === 12 && nc === -1) nc = MAZE_COLS - 1;
    if (nr === 12 && nc === MAZE_COLS) nc = 0;
    
    if (nr >= 0 && nr < MAZE_ROWS && nc >= 0 && nc < MAZE_COLS) {
      if (dist[nr][nc] < minD) {
        minD = dist[nr][nc];
        bestNR = nr;
        bestNC = nc;
      }
    }
  }

  if (bestNR !== -1) return { r: bestNR, c: bestNC };
  return null;
}
