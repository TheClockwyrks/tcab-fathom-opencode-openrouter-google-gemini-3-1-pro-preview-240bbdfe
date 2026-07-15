import { Game } from './Game';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
ctx.imageSmoothingEnabled = false;

const game = new Game(ctx);

let lastTime = performance.now();
let accumulator = 0;
const FIXED_STEP = 1 / 120;

function loop(time: number) {
  const dt = (time - lastTime) / 1000;
  lastTime = time;

  accumulator += dt;
  // cap accumulator to avoid spiral of death
  if (accumulator > 0.1) accumulator = 0.1;

  while (accumulator >= FIXED_STEP) {
    game.update(FIXED_STEP);
    accumulator -= FIXED_STEP;
  }

  game.draw();

  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
