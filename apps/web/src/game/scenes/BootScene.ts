import * as Phaser from 'phaser';
import { useGameStore } from '../../stores/useGameStore.js';
import { generateAllPixelTextures } from '../sprites/CharacterRig.js';

const HERO_IDS = ['lexi', 'veritus', 'echo'] as const;
const GUARDIAN_IDS = ['imp', 'golem', 'phantom', 'titan'] as const;

export class BootScene extends Phaser.Scene {
  public constructor() {
    super({ key: 'BootScene' });
  }

  public preload(): void {
    this.load.atlas(
      'characters',
      '/assets/sprites/characters_atlas.png',
      '/assets/sprites/characters_atlas.json'
    );
    this.load.image('arena-library-bg', '/assets/backgrounds/arena_library_bg.jpg');
  }

  public create(): void {
    generateAllPixelTextures(this);
    this.registerAtlasAnimations();
    const state = useGameStore.getState();
    const isReadingSim =
      state.screen === 'arena' &&
      state.activeSpec?.skill === 'reading' &&
      state.readingPhase === 'story' &&
      !state.focusMode;
    this.scene.start(isReadingSim ? 'ReadingSituationScene' : 'ArenaScene');
  }

  private registerAtlasAnimations(): void {
    if (!this.textures.exists('characters')) {
      return;
    }

    const atlas = this.textures.get('characters');

    const registerIfReady = (
      key: string,
      frameNames: readonly string[],
      frameRate: number,
      repeat: number
    ): void => {
      if (this.anims.exists(key)) return;
      const validFrames = frameNames
        .filter((name) => atlas.has(name))
        .map((frame) => ({ key: 'characters', frame }));
      if (validFrames.length === 0) return;

      this.anims.create({
        key,
        frames: validFrames,
        frameRate,
        repeat,
      });
    };

    for (const id of HERO_IDS) {
      registerIfReady(
        `hero-${id}-idle`,
        [`hero-${id}-idle-0`, `hero-${id}-idle-1`, `hero-${id}-idle-2`, `hero-${id}-idle-3`],
        5,
        -1
      );
      registerIfReady(
        `hero-${id}-cast`,
        [`hero-${id}-cast-0`, `hero-${id}-cast-1`, `hero-${id}-cast-2`],
        12,
        0
      );
      registerIfReady(
        `hero-${id}-hurt`,
        [`hero-${id}-hurt-0`, `hero-${id}-hurt-1`],
        9,
        0
      );
    }

    for (const id of GUARDIAN_IDS) {
      registerIfReady(
        `guardian-${id}-idle`,
        [
          `guardian-${id}-idle-0`,
          `guardian-${id}-idle-1`,
          `guardian-${id}-idle-2`,
          `guardian-${id}-idle-3`,
        ],
        5,
        -1
      );
      registerIfReady(
        `guardian-${id}-attack`,
        [`guardian-${id}-attack-0`, `guardian-${id}-attack-1`, `guardian-${id}-attack-2`],
        10,
        0
      );
      registerIfReady(
        `guardian-${id}-hit`,
        [`guardian-${id}-hit-0`, `guardian-${id}-hit-1`],
        10,
        0
      );
    }

    registerIfReady(
      'companion-pips-idle',
      [
        'companion-pips-idle-0',
        'companion-pips-idle-1',
        'companion-pips-idle-2',
        'companion-pips-idle-3',
      ],
      6,
      -1
    );

    registerIfReady(
      'npc-examiner-idle',
      [
        'npc-examiner-idle-0',
        'npc-examiner-idle-1',
        'npc-examiner-idle-2',
        'npc-examiner-idle-3',
      ],
      4,
      -1
    );

    registerIfReady(
      'fx-bolt-fly',
      ['fx-arcane-bolt-0', 'fx-arcane-bolt-1', 'fx-arcane-bolt-2'],
      14,
      -1
    );

    registerIfReady('fx-spark-burst', ['fx-spark-0', 'fx-spark-1'], 12, 0);
  }
}
