import { Predator } from './Predators';
import { Entity } from './Entities';
import { Maze } from './Maze';

export class Lanternjaw extends Predator {
  constructor() {
    super();
    this.speed = 64; 
    this.wanderSpeed = 64;
    this.chaseSpeed = 116;
  }

  updateAI(dt: number, maze: Maze, forager: Entity, foragerG: number, inkCloud: {x:number, y:number, active:boolean}) {
    const range = 128 + 192 * foragerG;
    const dist = Math.hypot(forager.x - this.x, forager.y - this.y);

    let canSee = dist <= range && this.hasLineOfSight(maze, this.tileR, this.tileC, forager.tileR, forager.tileC);
    
    if (inkCloud.active) {
      if (Math.hypot(this.x - inkCloud.x, this.y - inkCloud.y) <= 80) canSee = false;
      const lineLen = dist;
      if (lineLen > 0) {
        const dot = (((inkCloud.x - this.x) * (forager.x - this.x)) + ((inkCloud.y - this.y) * (forager.y - this.y))) / (lineLen * lineLen);
        const closestX = this.x + dot * (forager.x - this.x);
        const closestY = this.y + dot * (forager.y - this.y);
        if (dot >= 0 && dot <= 1) {
          if (Math.hypot(inkCloud.x - closestX, inkCloud.y - closestY) <= 80) canSee = false;
        }
      }
    }

    if (canSee) {
      this.state = 'chase';
      this.speed = this.chaseSpeed;
      this.fixR = forager.tileR;
      this.fixC = forager.tileC;
      this.lingerTimer = 2.0;
    } else {
      if (this.state === 'chase') {
        this.state = 'linger';
      }
      if (this.state === 'linger') {
        if (this.tileR === this.fixR && this.tileC === this.fixC) {
          this.lingerTimer -= dt;
          if (this.lingerTimer <= 0) {
            this.state = 'wander';
            this.speed = this.wanderSpeed;
          }
        }
      }
    }
  }
}

export class Gloamfin extends Predator {
  pingTimer: number = 4.0;
  lostPingCast: boolean = false;
  cornerRamp: number = 0;
  
  constructor() {
    super();
    this.speed = 116;
    this.wanderSpeed = 116;
    this.chaseSpeed = 134;
  }

  updateAI(dt: number, maze: Maze, forager: Entity, foragerG: number, inkCloud: {x:number, y:number, active:boolean}) {
    // Hearing: about 2 tiles
    const dist = Math.hypot(forager.x - this.x, forager.y - this.y);
    const hearingDist = 2 * 32;

    if (dist <= hearingDist) {
      if (this.state !== 'chase') {
        // detection alert fires on fresh acquisition
        (window as any).fireDetectionAlert(this);
      }
      this.state = 'chase';
      this.fixR = forager.tileR;
      this.fixC = forager.tileC;
      this.lostPingCast = false;
    }

    if (this.state === 'chase') {
      // Speed ramp: 115 px/s on corner, ramp to 134 over 2s
      this.cornerRamp = Math.min(2.0, this.cornerRamp + dt);
      this.speed = 115 + (134 - 115) * (this.cornerRamp / 2.0);

      if (this.tileR === this.fixR && this.tileC === this.fixC && dist > hearingDist) {
        this.state = 'linger';
        this.lingerTimer = 1.2;
        this.speed = 116;
      }
    } else if (this.state === 'linger') {
      this.lingerTimer -= dt;
      if (this.lingerTimer <= 0 && !this.lostPingCast) {
        // Fire guaranteed lost you ping
        (window as any).fireGloamfinPing(this, true); // orange ping
        this.pingTimer = 4.0; // reset
        this.lostPingCast = true;
        this.lingerTimer = 5.0; // wait 5s to give up
      } else if (this.lingerTimer <= 0 && this.lostPingCast) {
        this.state = 'wander';
      }
    } else if (this.state === 'wander') {
      this.speed = 116;
      this.pingTimer -= dt;
      if (this.pingTimer <= 0 && dist > hearingDist) {
        (window as any).fireGloamfinPing(this, false); // normal ping
        this.pingTimer = 4.0;
      }
    }
  }

  handleTurn() {
    this.cornerRamp = 0;
  }
}

export class Flarefish extends Predator {
  flareTimer: number = 7.0;
  isFlaring: boolean = false;
  flarePhase: 'charge' | 'bloom' | 'fade' = 'charge';
  flareDuration: number = 0;
  
  constructor() {
    super();
    this.speed = 116;
    this.wanderSpeed = 116;
    this.chaseSpeed = 116;
  }

  updateAI(dt: number, maze: Maze, forager: Entity, foragerG: number, inkCloud: {x:number, y:number, active:boolean}) {
    let dist = Math.hypot(forager.x - this.x, forager.y - this.y);
    
    // Flare logic
    if (this.state === 'wander' || this.state === 'linger') {
      this.flareTimer -= dt;
      if (this.flareTimer <= 0 && !this.isFlaring) {
        this.isFlaring = true;
        this.flarePhase = 'charge';
        this.flareDuration = 0.5; // 0.5s charge
      }
      
      if (this.isFlaring) {
        this.flareDuration -= dt;
        if (this.flarePhase === 'charge' && this.flareDuration <= 0) {
          this.flarePhase = 'bloom';
          this.flareDuration = 1.0;
        } else if (this.flarePhase === 'bloom' && this.flareDuration <= 0) {
          this.flarePhase = 'fade';
          this.flareDuration = 0.5;
        } else if (this.flarePhase === 'fade' && this.flareDuration <= 0) {
          this.isFlaring = false;
          this.flareTimer = 7.0;
        }
      }
    }

    // Sense like Lanternjaw
    const range = 128 + 192 * foragerG;
    let canSeeLight = dist <= range && this.hasLineOfSight(maze, this.tileR, this.tileC, forager.tileR, forager.tileC);
    let caughtByFlare = this.isFlaring && (this.flarePhase === 'bloom' || this.flarePhase === 'fade') && dist <= 192;
    
    if (inkCloud.active) {
      if (Math.hypot(this.x - inkCloud.x, this.y - inkCloud.y) <= 80) {
        canSeeLight = false;
        caughtByFlare = false;
      }
      const lineLen = dist;
      if (lineLen > 0) {
        const dot = (((inkCloud.x - this.x) * (forager.x - this.x)) + ((inkCloud.y - this.y) * (forager.y - this.y))) / (lineLen * lineLen);
        const closestX = this.x + dot * (forager.x - this.x);
        const closestY = this.y + dot * (forager.y - this.y);
        if (dot >= 0 && dot <= 1) {
          if (Math.hypot(inkCloud.x - closestX, inkCloud.y - closestY) <= 80) {
            canSeeLight = false;
            caughtByFlare = false;
          }
        }
      }
    }

    if (canSeeLight || caughtByFlare) {
      if (this.state !== 'chase') {
        (window as any).fireDetectionAlert(this);
      }
      this.state = 'chase';
      this.isFlaring = false; // stops flaring
      this.fixR = forager.tileR;
      this.fixC = forager.tileC;
      this.lingerTimer = 2.0;
    } else {
      if (this.state === 'chase') {
        this.state = 'linger';
      }
      if (this.state === 'linger') {
        if (this.tileR === this.fixR && this.tileC === this.fixC) {
          this.lingerTimer -= dt;
          if (this.lingerTimer <= 0) {
            this.state = 'wander';
            this.flareTimer = 7.0; // re-arm flare
          }
        }
      }
    }
  }
}
