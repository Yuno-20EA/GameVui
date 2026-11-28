import * as Phaser from 'phaser';
import { gameEventBus } from '../../managers/EventBus.js';
import type { InputFocusManager } from '../../managers/InputFocusManager.js';
import { useGameStore } from '../../stores/useGameStore.js';
import { CharacterRig, resolveGuardianId } from '../sprites/CharacterRig.js';

/**
 * Primary Phaser 4 Arena Scene rendering the ancient arcane library hall,
 * player scholar hero, floating Pips companion, and Guardian boss.
 */
export class ArenaScene extends Phaser.Scene {
  private heroRig: CharacterRig | null = null;
  private bossRig: CharacterRig | null = null;
  private pipsSprite: Phaser.GameObjects.Image | null = null;
  private wasdKeys: {
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
  } | null = null;

  private readonly focusManager?: InputFocusManager;
  private unsubscribers: Array<() => void> = [];
  private cleanedUp = false;

  public constructor(focusManager?: InputFocusManager) {
    super({ key: 'ArenaScene' });
    this.focusManager = focusManager;
  }

  public create(): void {
    this.cleanedUp = false;
    const { width, height } = this.scale;
    this.drawLibraryBackdrop(width, height);

    const state = useGameStore.getState();
    const heroX = Math.round(Math.max(width * 0.44, 340));
    const heroY = Math.round(height * 0.56);
    const bossX = Math.round(Math.min(width * 0.78, width - 160));
    const bossY = Math.round(height * 0.52);

    this.heroRig = new CharacterRig(this, heroX, heroY, `hero-${state.selectedHero}`, 2.5);
    const guardianId = resolveGuardianId(state.guardianName);
    this.bossRig = new CharacterRig(this, bossX, bossY, `guardian-${guardianId}`, 2.6);

    this.pipsSprite = this.add.image(heroX - 42, heroY - 58, 'companion-pips').setScale(1.6);
    this.tweens.add({
      targets: this.pipsSprite,
      y: heroY - 70,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.setupKeyboardCapture();
    this.bindEvents();
    gameEventBus.emit('scene:ready', { sceneKey: 'ArenaScene' });
  }

  public override update(_time: number, delta: number): void {
    if (!this.heroRig || !this.wasdKeys || !this.input.keyboard?.enabled) {
      return;
    }

    const speed = (160 * delta) / 1000;
    const container = this.heroRig.container;
    if (this.wasdKeys.a.isDown) container.x = Math.max(120, container.x - speed);
    if (this.wasdKeys.d.isDown) container.x = Math.min(this.scale.width - 240, container.x + speed);
    if (this.wasdKeys.w.isDown) container.y = Math.max(140, container.y - speed);
    if (this.wasdKeys.s.isDown) container.y = Math.min(this.scale.height - 140, container.y + speed);

    if (this.pipsSprite) {
      this.pipsSprite.x = container.x - 42;
    }
  }

  private drawLibraryBackdrop(width: number, height: number): void {
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0b1120, 0x0b1120, 0x1e293b, 0x1e293b, 1);
    bg.fillRect(0, 0, width, height);

    // Stone floor tiles
    bg.fillStyle(0x162032, 1);
    bg.fillRect(0, height * 0.63, width, height * 0.37);
    bg.lineStyle(1, 0x334155, 0.35);
    for (let x = 0; x < width; x += 64) {
      bg.lineBetween(x, height * 0.63, x, height);
    }

    // Arcane arched pillars & warm lantern glow
    const pillarStep = Math.max(180, Math.floor(width / 5));
    for (let x = pillarStep; x < width; x += pillarStep) {
      bg.fillStyle(0x1e293b, 0.85);
      bg.fillRect(x - 18, 60, 36, height * 0.58);
      bg.fillStyle(0xf59e0b, 0.22);
      bg.fillCircle(x, 140, 34);
      bg.fillStyle(0xfbbf24, 0.9);
      bg.fillCircle(x, 140, 7);
    }
  }

  private setupKeyboardCapture(): void {
    const kb = this.input.keyboard;
    if (!kb) return;

    this.wasdKeys = {
      w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W, false),
      a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A, false),
      s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S, false),
      d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D, false),
    };

    this.focusManager?.attachKeyboardTarget({
      setEnabled(enabled: boolean): void {
        kb.enabled = enabled;
        if (!enabled) {
          kb.resetKeys();
        }
      },
    });
  }

  private bindEvents(): void {
    const unsubHit = gameEventBus.on('combat:hit', () => {
      if (!this.heroRig || !this.bossRig) return;
      this.heroRig.playCastAttack(this.bossRig.container.x, this.bossRig.container.y, () => {
        this.bossRig?.playBossHit();
      });
    });

    const unsubHurt = gameEventBus.on('combat:hurt', () => {
      this.heroRig?.playHurt();
      this.cameras.main.shake(180, 0.008);
    });

    const unsubStore = useGameStore.subscribe((next, prev) => {
      if (next.selectedHero !== prev.selectedHero) {
        this.heroRig?.setTexture(`hero-${next.selectedHero}`);
      }
      if (next.guardianName !== prev.guardianName) {
        const gId = resolveGuardianId(next.guardianName);
        this.bossRig?.setTexture(`guardian-${gId}`);
      }
    });

    this.unsubscribers = [unsubHit, unsubHurt, unsubStore];

    const cleanup = (): void => {
      if (this.cleanedUp) return;
      this.cleanedUp = true;

      for (const unsub of this.unsubscribers) {
        unsub();
      }
      this.unsubscribers = [];
      this.focusManager?.attachKeyboardTarget(null);
      this.heroRig?.destroy();
      this.bossRig?.destroy();
      this.heroRig = null;
      this.bossRig = null;
      this.pipsSprite = null;
      this.wasdKeys = null;
    };

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanup);
  }
}
