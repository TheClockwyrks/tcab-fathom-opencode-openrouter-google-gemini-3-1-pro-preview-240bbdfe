import { Direction } from './types';

export class Input {
  keys = new Set<string>();
  justPressed = new Set<string>();

  constructor() {
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      this.justPressed.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
  }

  isDown(code: string) {
    return this.keys.has(code);
  }

  isJustPressed(code: string) {
    return this.justPressed.has(code);
  }

  clearJustPressed() {
    this.justPressed.clear();
  }

  getDesiredDirection(): Direction | null {
    if (this.isDown('ArrowUp') || this.isDown('KeyW')) return Direction.Up;
    if (this.isDown('ArrowDown') || this.isDown('KeyS')) return Direction.Down;
    if (this.isDown('ArrowLeft') || this.isDown('KeyA')) return Direction.Left;
    if (this.isDown('ArrowRight') || this.isDown('KeyD')) return Direction.Right;
    return null;
  }
}
