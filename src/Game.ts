import { GameState, Direction, TILE_SIZE, MAZE_OFFSET_X, MAZE_OFFSET_Y, MAZE_COLS, MAZE_ROWS } from './types';
import { Input } from './Input';
import { AudioSys } from './Audio';
import { Loader } from './Loader';
import { Maze, VisState } from './Maze';
import { Forager } from './Forager';
import { Lanternjaw, Gloamfin, Flarefish } from './PredatorsImpl';

import { Renderer } from './Renderer';

export class Game {
  ctx: CanvasRenderingContext2D;
  input = new Input();
  audio = new AudioSys();
  loader = new Loader();
  state = GameState.Menu;
  
  maze = new Maze();
  forager = new Forager();
  lanternjaw = new Lanternjaw();
  gloamfin = new Gloamfin();
  flarefish = new Flarefish();
  
  renderer: Renderer;

  // Mode label
  modeLabel = 'KINDLE';

  // Stats
  score = 0;
  lives = 3;
  depth = 1;
  
  // Plankton map
  plankton: boolean[][] = [];
  planktonCount = 0;

  // Timers
  brightnessTimer = 0;
  brightnessHold = 0;
  brightnessG = 0;

  sonarCooldown = 0;
  inkCooldown = 0;
  inkCloud = { x: 0, y: 0, active: false, timer: 0 };

  sonarWaves: any[] = [];
  alerts: any[] = [];

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
    this.renderer = new Renderer(ctx, this);
    (window as any).fireDetectionAlert = (p: any) => this.alerts.push({ p, timer: 0.5 });
    (window as any).fireGloamfinPing = (p: any, orange: boolean) => {
      this.sonarWaves.push({ r: p.tileR, c: p.tileC, x: p.x, y: p.y, dist: 0, maxDist: 9 * 32, type: orange ? 'orange' : 'violet' });
      this.audio.play('predator_pulse');
    };
    (window as any).forceDie = () => this.die();
    this.init();
  }

  async init() {
    await this.loader.loadAll();
    this.resetMaze();
  }

  resetMaze() {
    this.maze.resetFog();
    this.planktonCount = 0;
    for (let r = 0; r < MAZE_ROWS; r++) {
      this.plankton[r] = [];
      for (let c = 0; c < MAZE_COLS; c++) {
        if (!this.maze.isSolid(r, c) && !this.maze.isDen(r, c) && r !== 12) {
          this.plankton[r][c] = true;
          this.planktonCount++;
        } else {
          this.plankton[r][c] = false;
        }
      }
    }
    this.resetPositions();
  }

  die() {
    this.audio.play('caught');
    this.lives--;
    if (this.lives <= 0) {
      this.state = GameState.GameOver;
    } else {
      this.resetPositions();
      this.state = GameState.Countdown;
    }
  }

  resetPositions() {
    // Forager start: lower half, center line
    this.forager.setTile(15, 17);
    this.forager.dir = Direction.Up;

    // Predators in den
    this.lanternjaw.state = 'den';
    this.lanternjaw.setTile(8, 15);
    this.lanternjaw.releaseTimer = 0;

    this.gloamfin.state = 'den';
    this.gloamfin.setTile(8, 16);
    this.gloamfin.releaseTimer = 5;

    this.flarefish.state = 'den';
    this.flarefish.setTile(8, 17);
    this.flarefish.releaseTimer = 10;
  }

  update(dt: number) {
    if (this.state === GameState.Menu) {
      if (this.input.isJustPressed('Enter') || this.input.isJustPressed('Space')) {
        this.input.clearJustPressed();
        this.audio.init();
        this.state = GameState.Countdown;
      }
    } else if (this.state === GameState.Countdown) {
      // simplified countdown
      this.state = GameState.InTrench;
    } else if (this.state === GameState.InTrench) {
      this.updateTrench(dt);
    }
  }

  updateTrench(dt: number) {
    // Brightness decay
    if (this.brightnessHold > 0) {
      this.brightnessHold -= dt;
    } else if (this.brightnessG > 0) {
      this.brightnessG *= Math.pow(0.5, dt / 0.9);
      if (this.brightnessG < 0.01) this.brightnessG = 0;
    }

    // Move forager
    const desiredDir = this.input.getDesiredDirection();
    this.forager.move(dt, this.maze, desiredDir, true);
    this.forager.animTimer += dt;

    if (this.sonarCooldown > 0) this.sonarCooldown -= dt;
    if (this.input.isJustPressed('Space') && this.sonarCooldown <= 0) {
      this.sonarCooldown = 1.5;
      this.audio.play('pulse');
      this.sonarWaves.push({ r: this.forager.tileR, c: this.forager.tileC, x: this.forager.x, y: this.forager.y, dist: 0, maxDist: 9 * 32, type: 'forager' });
    }

    if (this.inkCooldown > 0) this.inkCooldown -= dt;
    if ((this.input.isJustPressed('ShiftLeft') || this.input.isJustPressed('ShiftRight')) && this.inkCooldown <= 0) {
      this.inkCooldown = 8.0;
      this.audio.play('ink');
      this.inkCloud = { x: this.forager.x, y: this.forager.y, active: true, timer: 3.0 };
    }

    if (this.inkCloud.active) {
      this.inkCloud.timer -= dt;
      if (this.inkCloud.timer <= 0) this.inkCloud.active = false;
    }

    // Update sonar waves
    const predators = [this.lanternjaw, this.gloamfin, this.flarefish];
    for (let w of this.sonarWaves) {
      const oldDist = w.dist;
      w.dist += 300 * dt; // speed of sound
      
      if (w.type === 'forager') {
        for (let p of predators) {
          if (p.state !== 'den') {
            const d = Math.hypot(p.x - w.x, p.y - w.y);
            if (d >= oldDist && d < w.dist) {
              if (p === this.gloamfin) {
                // Hand Gloamfin a fix
                (window as any).fireDetectionAlert(this.gloamfin);
                this.gloamfin.state = 'chase';
                this.gloamfin.fixR = this.forager.tileR;
                this.gloamfin.fixC = this.forager.tileC;
              } else {
                // Mark predator for 1.5s
                (p as any).markTimer = 1.5;
              }
            }
          }
        }
      } else {
        // Gloamfin ping
        const d = Math.hypot(this.forager.x - w.x, this.forager.y - w.y);
        if (d >= oldDist && d < w.dist) {
          (window as any).fireDetectionAlert(this.gloamfin);
          this.gloamfin.state = 'chase';
          this.gloamfin.fixR = this.forager.tileR;
          this.gloamfin.fixC = this.forager.tileC;
        }
      }
    }
    this.sonarWaves = this.sonarWaves.filter(w => w.dist < w.maxDist);

    // Eat plankton
    if (this.plankton[this.forager.tileR] && this.plankton[this.forager.tileR][this.forager.tileC]) {
      this.plankton[this.forager.tileR][this.forager.tileC] = false;
      this.planktonCount--;
      this.score += 10;
      this.brightnessG = Math.min(1.0, this.brightnessG + 0.34);
      this.brightnessHold = 1.0;
      this.audio.play('eat');

      if (this.planktonCount === 0) {
        this.score += 500;
        this.depth++;
        this.resetMaze();
        // apply depth speed scaling
        const scale = Math.min(1.40, 1 + 0.08 * (this.depth - 1));
        this.lanternjaw.chaseSpeed = 116 * scale;
        this.gloamfin.chaseSpeed = 134 * scale;
        this.flarefish.chaseSpeed = 116 * scale;
      }
    }

    // Update predators
    for (let p of predators) {
      if (p.state === 'den') {
        p.releaseTimer -= dt;
        if (p.releaseTimer <= 0) {
          p.state = 'wander';
          p.setTile(6, 17); // Gate
        }
      } else {
        const oldDir = p.dir;
        p.updateMovement(dt, this.maze);
        if (p === this.gloamfin && oldDir !== p.dir) {
          this.gloamfin.handleTurn();
        }
      }
      p.updateAI(dt, this.maze, this.forager, this.brightnessG, this.inkCloud);
      if (p.markTimer > 0) p.markTimer -= dt;
      
      // Contact
      if (Math.hypot(p.x - this.forager.x, p.y - this.forager.y) < 24) {
        this.die();
        return; // Stop update
      }
    }
  }

  draw() {
    this.renderer.draw();
  }
}
