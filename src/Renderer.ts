import { Game } from './Game';
import { GameState, TILE_SIZE, MAZE_OFFSET_X, MAZE_OFFSET_Y, MAZE_COLS, MAZE_ROWS, Direction } from './types';
import { VisState } from './Maze';
import { computeVisibility } from './Visibility';

export class Renderer {
  ctx: CanvasRenderingContext2D;
  game: Game;

  constructor(ctx: CanvasRenderingContext2D, game: Game) {
    this.ctx = ctx;
    this.game = game;
  }

  draw() {
    this.ctx.fillStyle = '#03060c';
    this.ctx.fillRect(0, 0, 1280, 720);

    if (this.game.state === GameState.Menu) {
      this.drawMenu();
    } else if (this.game.state === GameState.InTrench || this.game.state === GameState.GameOver) {
      this.drawTrench();
      this.drawHUD();
      if (this.game.state === GameState.GameOver) {
        this.drawGameOver();
      }
    }
  }

  drawMenu() {
    this.ctx.fillStyle = '#e6edf3';
    this.ctx.font = '72px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('FATHOM', 640, 240);
    this.ctx.fillStyle = '#8a94a6';
    this.ctx.font = '24px monospace';
    this.ctx.fillText('HUNT IN THE DARK', 640, 280);

    this.ctx.fillStyle = '#e6edf3';
    this.ctx.font = '36px monospace';
    this.ctx.fillText('> DIVE', 640, 400);
    this.ctx.fillText('  HOW TO PLAY', 640, 450);
  }

  drawTrench() {
    const maze = this.game.maze;
    const loader = this.game.loader;

    computeVisibility(maze, this.game.forager, this.game.brightnessG, [{
      active: this.game.flarefish.isFlaring,
      phase: this.game.flarefish.flarePhase,
      x: this.game.flarefish.x,
      y: this.game.flarefish.y,
      tileR: this.game.flarefish.tileR,
      tileC: this.game.flarefish.tileC
    }]);

    for (let r = 0; r < MAZE_ROWS; r++) {
      for (let c = 0; c < MAZE_COLS; c++) {
        const vis = maze.currentVis[r][c];
        const x = MAZE_OFFSET_X + c * TILE_SIZE;
        const y = MAZE_OFFSET_Y + r * TILE_SIZE;

        if (vis === VisState.Unrevealed) {
          const img = loader.get('./assets/trench-walls/17.png');
          if (img) this.ctx.drawImage(img, x, y);
          continue;
        }

        if (maze.isSolid(r, c)) {
          const frame = maze.wallFrames[r][c];
          const img = loader.get(`./assets/trench-walls/${frame}.png`);
          if (img) {
            this.ctx.globalAlpha = vis === VisState.Remembered ? 0.3 : 1.0;
            this.ctx.drawImage(img, x, y);
            this.ctx.globalAlpha = 1.0;
          }
        } else if (maze.isGate(r, c)) {
          const img = loader.get('./assets/trench-walls/18.png');
          if (img) {
            this.ctx.globalAlpha = vis === VisState.Remembered ? 0.3 : 1.0;
            this.ctx.drawImage(img, x, y);
            this.ctx.globalAlpha = 1.0;
          }
        } else {
          const img = loader.get('./assets/trench-walls/16.png');
          if (img) {
            this.ctx.globalAlpha = vis === VisState.Remembered ? 0.3 : 1.0;
            this.ctx.drawImage(img, x, y);
            this.ctx.globalAlpha = 1.0;
          }
          if (this.game.plankton[r][c]) {
            this.ctx.fillStyle = '#b8f5c8';
            this.ctx.globalAlpha = vis === VisState.Remembered ? 0.3 : 1.0;
            this.ctx.beginPath();
            this.ctx.arc(x + TILE_SIZE/2, y + TILE_SIZE/2, 3, 0, Math.PI*2);
            this.ctx.fill();
            this.ctx.globalAlpha = 1.0;
          }
        }
      }
    }

    const R = 192 + 128 * this.game.brightnessG;
    this.ctx.fillStyle = '#03060c';
    this.ctx.beginPath();
    this.ctx.rect(0, 80, 1280, MAZE_ROWS * TILE_SIZE);
    this.ctx.arc(this.game.forager.x, this.game.forager.y, R, 0, Math.PI * 2, true);
    this.ctx.fill();

    this.drawPredators();
    this.drawForager();
    this.drawEffects();
  }

  drawEffects() {
    this.ctx.lineWidth = 4;
    for (let w of this.game.sonarWaves) {
      if (w.type === 'forager') this.ctx.strokeStyle = '#5ef2ff';
      else if (w.type === 'orange') this.ctx.strokeStyle = '#ff7a59';
      else this.ctx.strokeStyle = '#c46bff';

      this.ctx.beginPath();
      this.ctx.arc(w.x, w.y, w.dist, 0, Math.PI * 2);
      this.ctx.stroke();
    }

    for (let alert of this.game.alerts) {
      const p = alert.p;
      const alpha = alert.timer / 0.5;
      if (p === this.game.lanternjaw) this.ctx.fillStyle = `rgba(255, 209, 102, ${alpha})`;
      else if (p === this.game.gloamfin) this.ctx.fillStyle = `rgba(196, 107, 255, ${alpha})`;
      else this.ctx.fillStyle = `rgba(255, 122, 89, ${alpha})`;
      
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, 48 * (1 - alpha) + 24, 0, Math.PI * 2);
      this.ctx.fill();
    }

    if (this.game.inkCloud.active) {
      this.ctx.fillStyle = '#0b0a1f';
      this.ctx.beginPath();
      this.ctx.arc(this.game.inkCloud.x, this.game.inkCloud.y, 80, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  drawForager() {
    const f = this.game.forager;
    const base = f.dir * 2;
    const frame = base + Math.floor(f.animTimer * 10) % 2;
    const img = this.game.loader.get(`./assets/glimmerfin/${frame}.png`);
    if (img) {
      this.ctx.drawImage(img, f.x - 16, f.y - 16);
    }
    
    const V = 96 + 64 * this.game.brightnessG;
    const grad = this.ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, V);
    grad.addColorStop(0, 'rgba(70, 240, 224, 0.2)');
    grad.addColorStop(1, 'rgba(70, 240, 224, 0)');
    this.ctx.fillStyle = grad;
    this.ctx.beginPath();
    this.ctx.arc(f.x, f.y, V, 0, Math.PI*2);
    this.ctx.fill();
  }

  drawPredators() {
    const maze = this.game.maze;

    const lanternjaw = this.game.lanternjaw;
    if (lanternjaw.state !== 'den') {
      const vis = maze.currentVis[lanternjaw.tileR]?.[lanternjaw.tileC] === VisState.Lit || lanternjaw.markTimer > 0;
      // Body only drawn if lit.
      if (vis) {
        let frame = 0;
        if (lanternjaw.state === 'wander') {
          frame = 8 + Math.floor(lanternjaw.animTimer * 8) % 8;
        } else {
          frame = lanternjaw.dir * 2 + Math.floor(lanternjaw.animTimer * 8) % 2;
        }
        const img = this.game.loader.get(`./assets/lanternjaw/${frame}.png`);
        if (img) this.ctx.drawImage(img, lanternjaw.x - 16, lanternjaw.y - 16);
      }
      
      // Bulb is drawn if inside vision circle
      const distToForager = Math.hypot(lanternjaw.x - this.game.forager.x, lanternjaw.y - this.game.forager.y);
      const R = 192 + 128 * this.game.brightnessG;
      if (distToForager <= R) {
        this.ctx.fillStyle = '#ffd166';
        this.ctx.beginPath();
        this.ctx.arc(lanternjaw.x, lanternjaw.y - 8, 3, 0, Math.PI*2);
        this.ctx.fill();
        this.ctx.shadowColor = '#ffd166';
        this.ctx.shadowBlur = 10;
        this.ctx.fill();
        this.ctx.shadowBlur = 0;
      }
    }

    const gloamfin = this.game.gloamfin;
    if (gloamfin.state !== 'den') {
      const vis = maze.currentVis[gloamfin.tileR]?.[gloamfin.tileC] === VisState.Lit || gloamfin.markTimer > 0;
      if (vis) {
        let frame = gloamfin.dir * 2 + Math.floor(gloamfin.animTimer * 8) % 2;
        const img = this.game.loader.get(`./assets/gloamfin/${frame}.png`);
        if (img) this.ctx.drawImage(img, gloamfin.x - 16, gloamfin.y - 16);
      }
    }

    const flarefish = this.game.flarefish;
    if (flarefish.state !== 'den') {
      const vis = maze.currentVis[flarefish.tileR]?.[flarefish.tileC] === VisState.Lit || flarefish.markTimer > 0;
      if (vis) {
        let frame = flarefish.dir * 2 + Math.floor(flarefish.animTimer * 8) % 2;
        const img = this.game.loader.get(`./assets/flarefish/${frame}.png`);
        if (img) this.ctx.drawImage(img, flarefish.x - 16, flarefish.y - 16);
      }

      if (flarefish.isFlaring) {
        this.ctx.globalCompositeOperation = 'screen';
        let frame = 0;
        if (flarefish.flarePhase === 'charge') {
          frame = Math.floor((1 - flarefish.flareDuration / 0.5) * 3);
          frame = Math.min(2, Math.max(0, frame));
        } else if (flarefish.flarePhase === 'bloom') {
          frame = 3 + Math.floor((1 - flarefish.flareDuration / 1.0) * 3);
          frame = Math.min(5, Math.max(3, frame));
        } else {
          frame = 6 + Math.floor((1 - flarefish.flareDuration / 0.5) * 2);
          frame = Math.min(7, Math.max(6, frame));
        }
        const img = this.game.loader.get(`./assets/flare-bloom/${frame}.png`);
        if (img) {
          // Scale to roughly 192px radius => 384px diameter. Frame is 128x128.
          this.ctx.drawImage(img, flarefish.x - 192, flarefish.y - 192, 384, 384);
        }
        this.ctx.globalCompositeOperation = 'source-over';
      }
    }
  }

  drawHUD() {
    this.ctx.fillStyle = '#e6edf3';
    this.ctx.font = '48px monospace';
    this.ctx.textAlign = 'left';
    this.ctx.fillText(`SCORE ${this.game.score}`, 64, 60);

    this.ctx.fillStyle = '#8a94a6';
    this.ctx.font = '24px monospace';
    this.ctx.textAlign = 'right';
    this.ctx.fillText(this.game.modeLabel, 1216, 50);

    this.ctx.textAlign = 'left';
    this.ctx.fillText(`LIVES ${this.game.lives}`, 64, 700);

    this.ctx.textAlign = 'right';
    this.ctx.fillText(`DEPTH ${this.game.depth}`, 1216, 700);
  }

  drawGameOver() {
    this.ctx.fillStyle = 'rgba(3, 6, 12, 0.8)';
    this.ctx.fillRect(0, 0, 1280, 720);
    this.ctx.fillStyle = '#e6edf3';
    this.ctx.font = '72px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('GAME OVER', 640, 300);
    this.ctx.font = '36px monospace';
    this.ctx.fillText(`FINAL SCORE: ${this.game.score}`, 640, 380);
    this.ctx.fillText(`DEPTH REACHED: ${this.game.depth}`, 640, 430);
  }
}
