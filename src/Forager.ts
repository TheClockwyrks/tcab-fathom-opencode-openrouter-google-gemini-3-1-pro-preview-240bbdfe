import { Entity } from './Entities';
import { Direction } from './types';

export class Forager extends Entity {
  constructor() {
    super();
    this.speed = 128;
  }
}
