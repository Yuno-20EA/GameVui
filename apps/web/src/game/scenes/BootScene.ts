import * as Phaser from 'phaser';
import { generateAllPixelTextures } from '../sprites/CharacterRig.js';

export class BootScene extends Phaser.Scene {
  public constructor() {
    super({ key: 'BootScene' });
  }

  public create(): void {
    generateAllPixelTextures(this);
    this.scene.start('ArenaScene');
  }
}
