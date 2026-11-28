import type * as Phaser from 'phaser';
import type { HeroId } from '../../managers/EventBus.js';

export type GuardianSpriteId = 'imp' | 'golem' | 'phantom' | 'titan';

interface Palette {
  readonly primary: number;
  readonly secondary: number;
  readonly accent: number;
  readonly glow: number;
}

const HERO_PALETTES: Readonly<Record<HeroId, Palette>> = {
  lexi: { primary: 0x1d4ed8, secondary: 0x1e293b, accent: 0xfbbf24, glow: 0x38bdf8 },
  veritus: { primary: 0xb91c1c, secondary: 0x334155, accent: 0xfde047, glow: 0x7dd3fc },
  echo: { primary: 0x92400e, secondary: 0x475569, accent: 0x2dd4bf, glow: 0x5eead4 },
};

const GUARDIAN_PALETTES: Readonly<Record<GuardianSpriteId, Palette>> = {
  imp: { primary: 0x7e22ce, secondary: 0x3b0764, accent: 0xfbbf24, glow: 0xf43f5e },
  golem: { primary: 0x475569, secondary: 0x1e293b, accent: 0x38bdf8, glow: 0x22d3ee },
  phantom: { primary: 0x312e81, secondary: 0x0f172a, accent: 0xc084fc, glow: 0xa855f7 },
  titan: { primary: 0x1e40af, secondary: 0x0f172a, accent: 0xfacc15, glow: 0x60a5fa },
};

export function resolveGuardianId(guardianName: string): GuardianSpriteId {
  const lower = guardianName.toLowerCase();
  if (lower.includes('imp')) return 'imp';
  if (lower.includes('golem')) return 'golem';
  if (lower.includes('void') || lower.includes('phantom')) return 'phantom';
  return 'titan';
}

function drawHeroTexture(scene: Phaser.Scene, key: string, palette: Palette): void {
  if (scene.textures.exists(key)) return;
  const g = scene.add.graphics();
  // Cloak / Armor silhouette (48x56 pixel-grid block)
  g.fillStyle(palette.secondary, 1);
  g.fillRect(14, 18, 20, 26);
  g.fillStyle(palette.primary, 1);
  g.fillRect(12, 20, 24, 22);
  // Head & Hood/Helm
  g.fillStyle(0xfde68a, 1);
  g.fillRect(17, 8, 14, 12);
  g.fillStyle(palette.primary, 1);
  g.fillRect(15, 4, 18, 7);
  // Eyes
  g.fillStyle(0x0f172a, 1);
  g.fillRect(20, 12, 2, 3);
  g.fillRect(26, 12, 2, 3);
  // Accent belt & trim
  g.fillStyle(palette.accent, 1);
  g.fillRect(12, 30, 24, 3);
  // Weapon / Scroll glow
  g.fillStyle(palette.glow, 1);
  g.fillRect(36, 16, 6, 16);
  g.fillStyle(0xffffff, 0.8);
  g.fillRect(38, 18, 2, 10);
  // Boots
  g.fillStyle(0x451a03, 1);
  g.fillRect(15, 44, 6, 8);
  g.fillRect(27, 44, 6, 8);

  g.generateTexture(key, 48, 56);
  g.destroy();
}

function drawGuardianTexture(
  scene: Phaser.Scene,
  key: string,
  id: GuardianSpriteId,
  palette: Palette
): void {
  if (scene.textures.exists(key)) return;
  const g = scene.add.graphics();
  const size = id === 'imp' ? 56 : 72;

  // Massive stone / dragon / phantom body
  g.fillStyle(palette.secondary, 1);
  g.fillRect(14, 16, size - 28, size - 24);
  g.fillStyle(palette.primary, 1);
  g.fillRect(18, 20, size - 36, size - 32);

  // Shoulders / Wings
  g.fillStyle(palette.primary, 1);
  g.fillRect(6, 20, 12, 24);
  g.fillRect(size - 18, 20, 12, 24);

  // Glowing arcane runes & eyes
  g.fillStyle(palette.glow, 1);
  g.fillRect(Math.floor(size / 2) - 8, 24, 4, 4);
  g.fillRect(Math.floor(size / 2) + 4, 24, 4, 4);

  g.fillStyle(palette.accent, 1);
  g.fillRect(Math.floor(size / 2) - 6, 36, 12, 3);
  g.fillRect(10, 26, 4, 8);
  g.fillRect(size - 14, 26, 4, 8);

  g.generateTexture(key, size, size);
  g.destroy();
}

function drawCompanionTexture(scene: Phaser.Scene, key: string): void {
  if (scene.textures.exists(key)) return;
  const g = scene.add.graphics();
  g.fillStyle(0x38bdf8, 0.35);
  g.fillCircle(12, 12, 10);
  g.fillStyle(0x67e8f9, 1);
  g.fillCircle(12, 12, 5);
  g.fillStyle(0xffffff, 1);
  g.fillRect(10, 10, 4, 4);
  g.generateTexture(key, 24, 24);
  g.destroy();
}

export function generateAllPixelTextures(scene: Phaser.Scene): void {
  (Object.keys(HERO_PALETTES) as HeroId[]).forEach((heroId) => {
    drawHeroTexture(scene, `hero-${heroId}`, HERO_PALETTES[heroId]);
  });

  (Object.keys(GUARDIAN_PALETTES) as GuardianSpriteId[]).forEach((guardianId) => {
    drawGuardianTexture(scene, `guardian-${guardianId}`, guardianId, GUARDIAN_PALETTES[guardianId]);
  });

  drawCompanionTexture(scene, 'companion-pips');

  if (!scene.textures.exists('arcane-bolt')) {
    const g = scene.add.graphics();
    g.fillStyle(0x38bdf8, 0.5);
    g.fillCircle(12, 12, 10);
    g.fillStyle(0xe0f2fe, 1);
    g.fillCircle(12, 12, 5);
    g.generateTexture('arcane-bolt', 24, 24);
    g.destroy();
  }
}

/**
 * Encapsulates character sprite presentation and combat feedback animations.
 * Uses a Phaser Container so world WASD movement never conflicts with local idle/combat tweens.
 */
export class CharacterRig {
  public readonly container: Phaser.GameObjects.Container;
  public readonly sprite: Phaser.GameObjects.Image;
  private readonly scene: Phaser.Scene;
  private idleTween: Phaser.Tweens.Tween | null = null;
  private destroyed = false;

  public constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    textureKey: string,
    scale = 2.4
  ) {
    this.scene = scene;
    this.sprite = scene.add.image(0, 0, textureKey).setScale(scale);
    this.container = scene.add.container(x, y, [this.sprite]);
    this.startIdleLoop();
  }

  public setTexture(textureKey: string): void {
    if (this.destroyed) return;
    this.sprite.setTexture(textureKey);
  }

  public playCastAttack(targetX: number, targetY: number, onImpact?: () => void): void {
    if (this.destroyed) return;
    this.scene.tweens.add({
      targets: this.sprite,
      x: 24,
      duration: 130,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (!this.destroyed) {
          this.sprite.setX(0);
        }
      },
    });

    const bolt = this.scene.add
      .image(this.container.x + 28, this.container.y - 6, 'arcane-bolt')
      .setScale(1.4);
    this.scene.tweens.add({
      targets: bolt,
      x: targetX,
      y: targetY,
      duration: 280,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        bolt.destroy();
        onImpact?.();
      },
    });
  }

  public playHurt(): void {
    if (this.destroyed) return;
    this.sprite.setTint(0xf43f5e);
    this.scene.tweens.add({
      targets: this.sprite,
      x: -16,
      duration: 90,
      yoyo: true,
      repeat: 1,
      onComplete: () => {
        if (!this.destroyed) {
          this.sprite.clearTint();
          this.sprite.setX(0);
        }
      },
    });
  }

  public playBossHit(): void {
    if (this.destroyed) return;
    this.sprite.setTint(0x38bdf8);
    this.scene.tweens.add({
      targets: this.sprite,
      x: 12,
      duration: 85,
      yoyo: true,
      repeat: 1,
      onComplete: () => {
        if (!this.destroyed) {
          this.sprite.clearTint();
          this.sprite.setX(0);
        }
      },
    });
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.idleTween?.stop();
    this.idleTween = null;
    this.scene.tweens.killTweensOf(this.sprite);
    this.container.destroy(true);
  }

  private startIdleLoop(): void {
    this.idleTween = this.scene.tweens.add({
      targets: this.sprite,
      y: -6,
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
}
