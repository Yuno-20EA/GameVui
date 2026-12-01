import * as Phaser from 'phaser';
import type { HeroId } from '../../managers/EventBus.js';
import { soundFx } from '../../managers/SoundFxManager.js';
import { resolveGuardianId, type GuardianSpriteId } from '../combatUtils.js';

export { resolveGuardianId, type GuardianSpriteId };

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

function drawHeroTexture(scene: Phaser.Scene, key: string, palette: Palette): void {
  if (scene.textures.exists(key)) return;
  const g = scene.add.graphics();
  g.fillStyle(palette.secondary, 1);
  g.fillRect(14, 18, 20, 26);
  g.fillStyle(palette.primary, 1);
  g.fillRect(12, 20, 24, 22);
  g.fillStyle(0xfde68a, 1);
  g.fillRect(17, 8, 14, 12);
  g.fillStyle(palette.primary, 1);
  g.fillRect(15, 4, 18, 7);
  g.fillStyle(0x0f172a, 1);
  g.fillRect(20, 12, 2, 3);
  g.fillRect(26, 12, 2, 3);
  g.fillStyle(palette.accent, 1);
  g.fillRect(12, 30, 24, 3);
  g.fillStyle(palette.glow, 1);
  g.fillRect(36, 16, 6, 16);
  g.fillStyle(0xffffff, 0.8);
  g.fillRect(38, 18, 2, 10);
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

  g.fillStyle(palette.secondary, 1);
  g.fillRect(14, 16, size - 28, size - 24);
  g.fillStyle(palette.primary, 1);
  g.fillRect(18, 20, size - 36, size - 32);
  g.fillStyle(palette.primary, 1);
  g.fillRect(6, 20, 12, 24);
  g.fillRect(size - 18, 20, 12, 24);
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

export function hasAtlasFrame(scene: Phaser.Scene, frameName: string): boolean {
  if (!scene.textures.exists('characters')) {
    return false;
  }
  return scene.textures.get('characters').has(frameName);
}

/**
 * Encapsulates character sprite presentation, atlas animations, and combat feedback.
 * Uses a Phaser Container so world WASD movement never conflicts with local idle/combat tweens.
 */
export class CharacterRig {
  public readonly container: Phaser.GameObjects.Container;
  public readonly sprite: Phaser.GameObjects.Sprite;
  private readonly scene: Phaser.Scene;
  private prefix: string;
  private readonly baseScale: number;
  private idleTween: Phaser.Tweens.Tween | null = null;
  private destroyed = false;

  public constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    prefix: string,
    scale = 1.05
  ) {
    this.scene = scene;
    this.prefix = prefix;
    this.baseScale = scale;

    if (hasAtlasFrame(scene, `${prefix}-idle-0`)) {
      this.sprite = scene.add
        .sprite(0, 0, 'characters', `${prefix}-idle-0`)
        .setScale(scale);
    } else {
      this.sprite = scene.add
        .sprite(0, 0, prefix)
        .setScale(scale * 2.2);
    }

    const shadow = scene.add.ellipse(0, 62 * scale, 78 * scale, 18 * scale, 0x020617, 0.45);
    this.container = scene.add.container(x, y, [shadow, this.sprite]);
    this.playIdle();
  }

  public setCharacterPrefix(prefix: string): void {
    if (this.destroyed) return;
    this.prefix = prefix;
    this.sprite.clearTint();
    if (hasAtlasFrame(this.scene, `${prefix}-idle-0`)) {
      this.sprite.setTexture('characters', `${prefix}-idle-0`).setScale(this.baseScale);
    } else {
      this.sprite.setTexture(prefix).setScale(this.baseScale * 2.2);
    }
    this.playIdle();
  }

  public setTexture(textureKey: string): void {
    this.setCharacterPrefix(textureKey);
  }

  public playIdle(): void {
    if (this.destroyed) return;
    const idleAnimKey = `${this.prefix}-idle`;
    if (this.scene.anims.exists(idleAnimKey) && hasAtlasFrame(this.scene, `${this.prefix}-idle-0`)) {
      this.sprite.play(idleAnimKey, true);
      if (this.idleTween) {
        this.idleTween.stop();
        this.idleTween = null;
      }
      this.sprite.setY(0);
      return;
    }

    if (!this.idleTween) {
      this.idleTween = this.scene.tweens.add({
        targets: this.sprite,
        y: -5,
        duration: 1100,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  public playCastAttack(targetX: number, targetY: number, onImpact?: () => void): void {
    if (this.destroyed) return;
    soundFx.playCast();

    const castAnim = `${this.prefix}-cast`;
    if (this.scene.anims.exists(castAnim) && hasAtlasFrame(this.scene, `${this.prefix}-cast-0`)) {
      this.sprite.play(castAnim);
      this.sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
        this.playIdle();
      });
    }

    this.scene.tweens.add({
      targets: this.sprite,
      x: 20,
      duration: 130,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (!this.destroyed) {
          this.sprite.setX(0);
        }
      },
    });

    const useAtlasBolt = hasAtlasFrame(this.scene, 'fx-arcane-bolt-0');
    const bolt = useAtlasBolt
      ? this.scene.add
          .sprite(this.container.x + 36, this.container.y - 10, 'characters', 'fx-arcane-bolt-0')
          .setScale(1.35)
      : this.scene.add
          .sprite(this.container.x + 36, this.container.y - 10, 'arcane-bolt')
          .setScale(1.4);

    if (useAtlasBolt && this.scene.anims.exists('fx-bolt-fly')) {
      bolt.play('fx-bolt-fly');
    }

    const angle = Phaser.Math.Angle.Between(bolt.x, bolt.y, targetX, targetY);
    bolt.setRotation(angle);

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
    soundFx.playHurt();
    this.sprite.setTint(0xf43f5e);

    const hurtAnim = `${this.prefix}-hurt`;
    if (this.scene.anims.exists(hurtAnim) && hasAtlasFrame(this.scene, `${this.prefix}-hurt-0`)) {
      this.sprite.play(hurtAnim);
      this.sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
        this.playIdle();
      });
    }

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

  public playBossAttack(): void {
    if (this.destroyed) return;
    const attackAnim = `${this.prefix}-attack`;
    if (
      this.scene.anims.exists(attackAnim) &&
      hasAtlasFrame(this.scene, `${this.prefix}-attack-0`)
    ) {
      this.sprite.play(attackAnim);
      this.sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
        this.playIdle();
      });
    }

    this.scene.tweens.add({
      targets: this.sprite,
      x: -24,
      duration: 140,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (!this.destroyed) {
          this.sprite.setX(0);
        }
      },
    });
  }

  public playBossHit(): void {
    if (this.destroyed) return;
    soundFx.playHit();
    this.sprite.setTint(0x38bdf8);

    const hitAnim = `${this.prefix}-hit`;
    if (this.scene.anims.exists(hitAnim) && hasAtlasFrame(this.scene, `${this.prefix}-hit-0`)) {
      this.sprite.play(hitAnim);
      this.sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
        this.playIdle();
      });
    }

    this.scene.tweens.add({
      targets: this.sprite,
      x: 14,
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
    this.sprite.removeAllListeners();
    this.container.destroy(true);
  }
}
