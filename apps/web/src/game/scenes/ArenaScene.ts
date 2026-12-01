import * as Phaser from 'phaser';
import { gameEventBus } from '../../managers/EventBus.js';
import type { InputFocusManager } from '../../managers/InputFocusManager.js';
import { soundFx } from '../../managers/SoundFxManager.js';
import { useGameStore } from '../../stores/useGameStore.js';
import { clampFrameDeltaMs, computeBossHpRatio, computeHeroStepX } from '../combatUtils.js';
import { computeComboBonus } from '../progressionEngine.js';
import { getDimensionChapterForSpec, resolveDimensionProgress } from '../dimensionStory.js';
import { CharacterRig, hasAtlasFrame, resolveGuardianId } from '../sprites/CharacterRig.js';
import { TopicStageRenderer } from '../sprites/TopicStageRenderer.js';
import { classifyTopicContext } from '../topicContext.js';

interface DustMote {
  readonly graphic: Phaser.GameObjects.Arc;
  readonly speedY: number;
  readonly driftPhase: number;
  readonly baseX: number;
}

interface ArenaLayout {
  readonly heroX: number;
  readonly heroY: number;
  readonly bossX: number;
  readonly bossY: number;
  readonly portalX: number;
  readonly portalY: number;
}

/**
 * Primary Phaser 4 Arena Scene rendering the ancient arcane library hall,
 * player scholar hero, floating Pips companion, Guardian boss with nameplate/HP bar,
 * glowing Arcane Exit Portal, and pooled combat particles.
 */
export class ArenaScene extends Phaser.Scene {
  private bgImage: Phaser.GameObjects.Image | null = null;
  private bgScrim: Phaser.GameObjects.Rectangle | null = null;
  private fallbackBg: Phaser.GameObjects.Graphics | null = null;
  private heroRig: CharacterRig | null = null;
  private bossRig: CharacterRig | null = null;
  private pipsSprite: Phaser.GameObjects.Sprite | null = null;
  private heroSpeechContainer: Phaser.GameObjects.Container | null = null;
  private heroSpeechBg: Phaser.GameObjects.Graphics | null = null;
  private heroSpeechHeader: Phaser.GameObjects.Text | null = null;
  private heroSpeechBody: Phaser.GameObjects.Text | null = null;
  private bossHudContainer: Phaser.GameObjects.Container | null = null;
  private bossNameText: Phaser.GameObjects.Text | null = null;
  private bossPersonaText: Phaser.GameObjects.Text | null = null;
  private bossHpFill: Phaser.GameObjects.Rectangle | null = null;
  private portalContainer: Phaser.GameObjects.Container | null = null;
  private portalOuterGlow: Phaser.GameObjects.Ellipse | null = null;
  private portalInnerCore: Phaser.GameObjects.Ellipse | null = null;
  private portalRing: Phaser.GameObjects.Graphics | null = null;
  private portalLabel: Phaser.GameObjects.Text | null = null;
  private contextBadgeText: Phaser.GameObjects.Text | null = null;
  private topicStage: TopicStageRenderer | null = null;
  private sparkPool: Phaser.GameObjects.Group | null = null;
  private dustMotes: DustMote[] = [];

  private wasdKeys: {
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
  } | null = null;

  private readonly focusManager?: InputFocusManager;
  private unsubscribers: Array<() => void> = [];
  private resizeHandler: ((gameSize: Phaser.Structs.Size) => void) | null = null;
  private cleanedUp = false;
  private isHeroHopping = false;
  private elapsedSec = 0;

  public constructor(focusManager?: InputFocusManager) {
    super({ key: 'ArenaScene' });
    this.focusManager = focusManager;
  }

  public create(): void {
    this.cleanedUp = false;
    this.elapsedSec = 0;
    const { width, height } = this.scale;

    this.createBackdrop(width, height);
    this.createDustMotes(width, height);
    this.createSparkPool();

    const state = useGameStore.getState();
    const layout = this.computeLayout(width, height);

    this.createExitPortal(layout.portalX, layout.portalY);

    this.topicStage = new TopicStageRenderer(this, () => {
      useGameStore.getState().triggerSimInteraction('canvas');
    });
    const stageX = Math.round(layout.heroX + Math.min(205, (layout.bossX - layout.heroX) * 0.4));
    this.topicStage.setPosition(stageX, layout.heroY + 46);

    const initialStepX = this.computeCurrentHeroTargetX(layout);
    this.heroRig = new CharacterRig(
      this,
      initialStepX,
      layout.heroY,
      `hero-${state.selectedHero}`,
      1.06
    );
    this.heroRig.container.setDepth(5);

    const bossPrefix = this.resolveArenaBossPrefix(state.activeSpec?.skill, state.guardianName);
    this.bossRig = new CharacterRig(
      this,
      layout.bossX,
      layout.bossY,
      bossPrefix,
      bossPrefix === 'npc-examiner' ? 1.25 : 1.4
    );

    this.createBossHud(layout.bossX, layout.bossY - 108, state.guardianName);
    this.createContextBanner(width);
    this.createHeroSpeechBubble(initialStepX, layout.heroY);
    this.syncBossHud();
    this.applyTopicAtmosphere();
    this.syncHeroSpeechBubble(false);

    if (hasAtlasFrame(this, 'companion-pips-idle-0')) {
      this.pipsSprite = this.add
        .sprite(initialStepX - 58, layout.heroY - 62, 'characters', 'companion-pips-idle-0')
        .setScale(0.76);
      if (this.anims.exists('companion-pips-idle')) {
        this.pipsSprite.play('companion-pips-idle');
      }
    } else {
      this.pipsSprite = this.add
        .sprite(initialStepX - 58, layout.heroY - 62, 'companion-pips')
        .setScale(1.6);
    }

    this.tweens.add({
      targets: this.pipsSprite,
      y: layout.heroY - 74,
      duration: 950,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.resizeHandler = (gameSize: Phaser.Structs.Size): void => {
      this.handleResize(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.setupKeyboardCapture();
    this.bindEvents();
    gameEventBus.emit('scene:ready', { sceneKey: 'ArenaScene' });
  }

  public override update(_time: number, delta: number): void {
    const dtMs = clampFrameDeltaMs(delta);
    const dtSec = dtMs / 1000;
    this.elapsedSec += dtSec;

    for (const mote of this.dustMotes) {
      mote.graphic.y -= mote.speedY * dtSec;
      mote.graphic.x = mote.baseX + Math.sin(this.elapsedSec * 1.4 + mote.driftPhase) * 10;
      if (mote.graphic.y < 60) {
        mote.graphic.y = this.scale.height * 0.72;
      }
    }

    if (this.portalRing && !this.cleanedUp) {
      this.portalRing.rotation += dtSec * 0.9;
    }

    if (this.pipsSprite && this.heroRig) {
      this.pipsSprite.x = this.heroRig.container.x - 58;
    }

    const storeState = useGameStore.getState();
    const spec = storeState.activeSpec;
    if (this.topicStage && spec) {
      const profile = classifyTopicContext(spec);
      const visState = {
        contextId: profile.id,
        stageIndex: storeState.simStageIndex,
        phaseIndex: storeState.activeDimensionPhaseIndex,
        paramValue: storeState.simParamValue,
        elapsedSec: this.elapsedSec,
        pulseBoost: 0,
      };
      this.topicStage.update(visState, dtSec);
      if (
        this.heroRig &&
        !this.isHeroHopping &&
        !this.wasdKeys?.w.isDown &&
        !this.wasdKeys?.s.isDown
      ) {
        const layout = this.computeLayout(this.scale.width, this.scale.height);
        const levOffset = this.topicStage.getHeroLevitationOffset(visState);
        this.heroRig.container.y = Phaser.Math.Linear(
          this.heroRig.container.y,
          layout.heroY + levOffset,
          Math.min(1, dtSec * 8)
        );
      }
    }

    if (this.heroSpeechContainer && this.heroRig) {
      const targetPos = this.computeSpeechBubblePos(
        this.heroRig.container.x,
        this.heroRig.container.y
      );
      this.heroSpeechContainer.x = Phaser.Math.Linear(
        this.heroSpeechContainer.x,
        targetPos.x,
        Math.min(1, dtSec * 10)
      );
      this.heroSpeechContainer.y = Phaser.Math.Linear(
        this.heroSpeechContainer.y,
        targetPos.y,
        Math.min(1, dtSec * 10)
      );
    }

    if (!this.heroRig || !this.wasdKeys || !this.input.keyboard?.enabled) {
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(this.wasdKeys.e)) {
      storeState.triggerSimInteraction('keyboard');
    }

    const speed = 175 * dtSec;
    const container = this.heroRig.container;
    if (this.wasdKeys.a.isDown) container.x = Math.max(120, container.x - speed);
    if (this.wasdKeys.d.isDown) {
      container.x = Math.min(this.scale.width - 140, container.x + speed);
    }
    if (this.wasdKeys.w.isDown) {
      container.y = Math.max(Math.round(this.scale.height * 0.36), container.y - speed);
    }
    if (this.wasdKeys.s.isDown) {
      container.y = Math.min(this.scale.height - 96, container.y + speed);
    }
  }

  private resolveArenaBossPrefix(skill: string | undefined, guardianName: string): string {
    if (skill === 'speaking' && hasAtlasFrame(this, 'npc-examiner-idle-0')) {
      return 'npc-examiner';
    }
    return `guardian-${resolveGuardianId(guardianName)}`;
  }

  private computeLayout(width: number, height: number): ArenaLayout {
    const heroX = Math.round(width >= 1024 ? Math.max(width * 0.36, 480) : width * 0.25);
    const heroY = Math.round(height * 0.41);
    const bossX = Math.round(width >= 1024 ? Math.min(width * 0.72, width - 270) : width * 0.66);
    const bossY = Math.round(height * 0.27);
    const portalX = Math.round(width >= 1024 ? Math.min(width * 0.90, width - 86) : width * 0.87);
    const portalY = Math.round(height * 0.31);
    return { heroX, heroY, bossX, bossY, portalX, portalY };
  }

  private computeCurrentHeroTargetX(layout: ArenaLayout): number {
    const state = useGameStore.getState();
    const spec = state.activeSpec;
    if (!spec) {
      return layout.heroX;
    }
    if (state.screen === 'outcome' && state.hpCurrent > 0) {
      return computeHeroStepX(layout.heroX, layout.portalX, 1, 1);
    }
    if (spec.skill === 'writing') {
      const warmupHit = state.writingMiniGameScore >= 3 ? 1 : 0;
      const essayHit = state.writingGrade && state.writingGrade.estimatedBand >= spec.targetBand ? 2 : 0;
      return computeHeroStepX(layout.heroX, layout.portalX, Math.max(warmupHit, essayHit), 2);
    }
    if (spec.skill === 'speaking') {
      const duelHits = Math.min(3, state.speakingClearedParts.length);
      return computeHeroStepX(layout.heroX, layout.portalX, duelHits, 3);
    }
    if (spec.skill === 'reading' && state.readingPhase === 'story') {
      return computeHeroStepX(
        layout.heroX,
        layout.portalX,
        state.storyClearedSceneIds.length,
        Math.max(4, spec.questions.length)
      );
    }
    const hitsCount = state.attempts.filter((a) => a.isCorrect).length;
    return computeHeroStepX(layout.heroX, layout.portalX, hitsCount, spec.questions.length);
  }

  private createExitPortal(x: number, y: number): void {
    const plinth = this.add.ellipse(0, 74, 96, 24, 0x0f172a, 0.75);
    plinth.setStrokeStyle(1.5, 0x38bdf8, 0.45);

    this.portalOuterGlow = this.add.ellipse(0, 0, 86, 134, 0x06b6d4, 0.16);
    this.portalOuterGlow.setStrokeStyle(2, 0x38bdf8, 0.55);

    this.portalInnerCore = this.add.ellipse(0, 0, 56, 102, 0x0ea5e9, 0.28);

    this.portalRing = this.add.graphics();
    this.portalRing.lineStyle(2, 0x7dd3fc, 0.85);
    this.portalRing.strokeCircle(0, 0, 36);
    this.portalRing.lineStyle(2, 0xfbbf24, 0.8);
    this.portalRing.beginPath();
    this.portalRing.arc(0, 0, 26, 0, Math.PI * 1.15);
    this.portalRing.strokePath();

    this.portalLabel = this.add
      .text(0, -86, 'PORTAL', {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#7dd3fc',
        backgroundColor: '#020617',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5);

    this.portalContainer = this.add.container(x, y, [
      plinth,
      this.portalOuterGlow,
      this.portalInnerCore,
      this.portalRing,
      this.portalLabel,
    ]);

    this.tweens.add({
      targets: [this.portalOuterGlow, this.portalInnerCore],
      scaleX: 1.07,
      scaleY: 1.04,
      duration: 1400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private advanceHeroStep(isVictory = false): void {
    if (!this.heroRig || this.cleanedUp) return;
    const layout = this.computeLayout(this.scale.width, this.scale.height);
    const targetX = isVictory
      ? computeHeroStepX(layout.heroX, layout.portalX, 1, 1)
      : this.computeCurrentHeroTargetX(layout);

    if (targetX <= this.heroRig.container.x + 2) {
      return;
    }

    const startY = layout.heroY;
    this.isHeroHopping = true;
    this.tweens.add({
      targets: this.heroRig.container,
      x: targetX,
      duration: 440,
      ease: 'Cubic.easeOut',
    });

    this.tweens.add({
      targets: this.heroRig.container,
      y: startY - 14,
      duration: 210,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.isHeroHopping = false;
        if (!this.cleanedUp && this.heroRig) {
          this.heroRig.container.y = startY;
          this.emitSparkBurst(targetX, startY + 26, 0x38bdf8);
        }
      },
    });

    if (this.portalInnerCore && this.portalOuterGlow) {
      const progress = Math.min(
        1,
        (targetX - layout.heroX) / Math.max(1, layout.portalX - 88 - layout.heroX)
      );
      this.portalInnerCore.setFillStyle(
        isVictory ? 0xfbbf24 : 0x38bdf8,
        0.28 + progress * 0.48
      );
      this.portalOuterGlow.setFillStyle(
        isVictory ? 0xf59e0b : 0x06b6d4,
        0.18 + progress * 0.32
      );
      if (this.portalLabel && isVictory) {
        this.portalLabel.setText('PORTAL OPEN!').setColor('#fde047');
      }
    }
  }

  private resetHeroAndPortalForNewQuest(): void {
    if (this.cleanedUp) return;
    const layout = this.computeLayout(this.scale.width, this.scale.height);
    if (this.heroRig) {
      this.tweens.killTweensOf(this.heroRig.container);
      this.heroRig.container.setPosition(layout.heroX, layout.heroY);
    }
    if (this.bossRig) {
      this.bossRig.container.setAlpha(1);
    }
    if (this.portalInnerCore && this.portalOuterGlow && this.portalLabel) {
      this.portalInnerCore.setFillStyle(0x0ea5e9, 0.28);
      this.portalOuterGlow.setFillStyle(0x06b6d4, 0.16);
      this.portalLabel.setText('PORTAL').setColor('#7dd3fc');
    }
    this.applyTopicAtmosphere();
  }

  private createContextBanner(width: number): void {
    this.contextBadgeText = this.add
      .text(Math.round(width - 24), 70, '', {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#bae6fd',
        backgroundColor: '#020617d9',
        padding: { x: 10, y: 5 },
      })
      .setOrigin(1, 0)
      .setDepth(7);
  }

  private computeSpeechBubblePos(heroX: number, heroY: number): { readonly x: number; readonly y: number } {
    const { width } = this.scale;
    const layout = this.computeLayout(width, this.scale.height);
    const minX = width >= 1024 ? 585 : 195;
    const maxX = Math.max(minX, layout.bossX - 285);
    const clampedX = Math.max(minX, Math.min(maxX, heroX + 74));
    const clampedY = Math.max(118, heroY - 148);
    return { x: clampedX, y: clampedY };
  }

  private createHeroSpeechBubble(heroX: number, heroY: number): void {
    const pos = this.computeSpeechBubblePos(heroX, heroY);
    this.heroSpeechBg = this.add.graphics();
    this.heroSpeechHeader = this.add.text(-144, -36, '', {
      fontFamily: 'JetBrains Mono, monospace',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#fde68a',
      wordWrap: { width: 288 },
    });
    this.heroSpeechBody = this.add.text(-144, -18, '', {
      fontFamily: 'Plus Jakarta Sans, system-ui, sans-serif',
      fontSize: '11.5px',
      color: '#e2e8f0',
      lineSpacing: 3,
      wordWrap: { width: 288 },
    });

    this.heroSpeechContainer = this.add
      .container(pos.x, pos.y, [this.heroSpeechBg, this.heroSpeechHeader, this.heroSpeechBody])
      .setDepth(8);
  }

  private syncHeroSpeechBubble(animatePop = true): void {
    if (
      this.cleanedUp ||
      !this.heroSpeechContainer ||
      !this.heroSpeechBg ||
      !this.heroSpeechHeader ||
      !this.heroSpeechBody
    ) {
      return;
    }

    const state = useGameStore.getState();
    const spec = state.activeSpec;
    if (
      !spec ||
      state.screen !== 'arena' ||
      spec.skill === 'writing' ||
      spec.skill === 'speaking' ||
      state.focusMode
    ) {
      this.heroSpeechContainer.setVisible(false);
      return;
    }

    this.heroSpeechContainer.setVisible(true);
    const dim = resolveDimensionProgress(
      spec,
      state.selectedHero,
      state.currentQuestionIndex,
      state.attempts
    );
    const selectedPhase =
      dim.chapter.phases[state.activeDimensionPhaseIndex] ?? dim.activePhase;
    const reaction = state.storyReaction;

    const headerLabel = reaction?.speaker ?? `${dim.heroSpeakerName} · ${selectedPhase.title}`;
    const rawBody = reaction?.text ?? selectedPhase.phenomenonProblem;
    const bodyLabel = rawBody.length > 160 ? `${rawBody.slice(0, 157).trim()}...` : rawBody;

    this.heroSpeechHeader.setText(headerLabel);
    this.heroSpeechBody.setText(bodyLabel);

    const tone = reaction?.tone ?? 'info';
    const borderColor = tone === 'hit' ? 0x10b981 : tone === 'hurt' ? 0xf43f5e : 0x38bdf8;
    const headerColor = tone === 'hit' ? '#6ee7b7' : tone === 'hurt' ? '#fda4af' : '#fde68a';
    this.heroSpeechHeader.setColor(headerColor);

    const headerHeight = Math.max(14, this.heroSpeechHeader.height);
    const bodyHeight = Math.max(32, Math.min(76, this.heroSpeechBody.height));
    const boxWidth = 316;
    const boxHeight = Math.round(headerHeight + bodyHeight + 24);
    const topY = -Math.round(boxHeight / 2) - 4;
    const leftX = -Math.round(boxWidth / 2);

    this.heroSpeechHeader.setPosition(leftX + 12, topY + 8);
    this.heroSpeechBody.setPosition(leftX + 12, topY + 13 + headerHeight);

    const g = this.heroSpeechBg;
    g.clear();
    g.fillStyle(0x020617, 0.92);
    g.lineStyle(1.5, borderColor, 0.88);
    g.fillRoundedRect(leftX, topY, boxWidth, boxHeight, 10);
    g.strokeRoundedRect(leftX, topY, boxWidth, boxHeight, 10);
    // Speech tail pointing toward Hero below-left
    g.fillStyle(0x020617, 0.94);
    g.fillTriangle(-54, topY + boxHeight - 1, -36, topY + boxHeight - 1, -64, topY + boxHeight + 12);
    g.lineStyle(1.5, borderColor, 0.88);
    g.lineBetween(-54, topY + boxHeight, -64, topY + boxHeight + 12);
    g.lineBetween(-36, topY + boxHeight, -64, topY + boxHeight + 12);

    if (animatePop) {
      this.tweens.killTweensOf(this.heroSpeechContainer);
      this.heroSpeechContainer.setScale(0.95);
      this.tweens.add({
        targets: this.heroSpeechContainer,
        scale: 1,
        duration: 180,
        ease: 'Back.easeOut',
      });
    }
  }

  private applyTopicAtmosphere(): void {
    if (this.cleanedUp) return;
    const state = useGameStore.getState();
    const spec = state.activeSpec;
    if (!spec) return;
    const profile = classifyTopicContext(spec);
    const chapter = getDimensionChapterForSpec(spec);
    const phase =
      chapter.phases[state.activeDimensionPhaseIndex] ?? chapter.phases[0];
    if (this.contextBadgeText) {
      this.contextBadgeText.setText(
        phase ? `${chapter.towerDimensionTitle} · ${phase.title}` : profile.arenaBadge
      );
    }
    this.dustMotes.forEach((mote, i) => {
      mote.graphic.setFillStyle(i % 3 === 0 ? profile.secondaryHex : profile.accentHex, 0.5);
    });
  }

  private createBackdrop(width: number, height: number): void {
    this.fallbackBg = this.add.graphics();
    this.drawLibraryBackdrop(this.fallbackBg, width, height);

    if (this.textures.exists('arena-library-bg')) {
      this.bgImage = this.add.image(width / 2, height / 2, 'arena-library-bg');
      this.fitCoverImage(this.bgImage, width, height);
    }

    this.bgScrim = this.add
      .rectangle(width / 2, height / 2, width, height, 0x020617, 0.24)
      .setOrigin(0.5);
  }

  private fitCoverImage(img: Phaser.GameObjects.Image, width: number, height: number): void {
    const texWidth = Math.max(1, img.width);
    const texHeight = Math.max(1, img.height);
    const scale = Math.max(width / texWidth, height / texHeight);
    img.setPosition(width / 2, height / 2).setScale(scale);
  }

  private drawLibraryBackdrop(
    bg: Phaser.GameObjects.Graphics,
    width: number,
    height: number
  ): void {
    bg.clear();
    bg.fillGradientStyle(0x0b1120, 0x0b1120, 0x1e293b, 0x1e293b, 1);
    bg.fillRect(0, 0, width, height);
    bg.fillStyle(0x162032, 1);
    bg.fillRect(0, height * 0.63, width, height * 0.37);
    bg.lineStyle(1, 0x334155, 0.35);
    for (let x = 0; x < width; x += 64) {
      bg.lineBetween(x, height * 0.63, x, height);
    }
  }

  private createDustMotes(width: number, height: number): void {
    this.dustMotes = [];
    for (let i = 0; i < 18; i++) {
      const x = Math.round(((i + 0.5) / 18) * width);
      const y = Math.round(height * (0.18 + ((i * 37) % 55) / 100));
      const color = i % 3 === 0 ? 0xfbbf24 : 0x38bdf8;
      const graphic = this.add.circle(x, y, i % 2 === 0 ? 2 : 1.5, color, 0.45);
      this.dustMotes.push({
        graphic,
        speedY: 8 + (i % 5) * 3,
        driftPhase: i * 0.8,
        baseX: x,
      });
    }
  }

  private createSparkPool(): void {
    const useAtlasSpark = hasAtlasFrame(this, 'fx-spark-0');
    this.sparkPool = this.add.group({
      maxSize: 24,
      classType: Phaser.GameObjects.Sprite,
      runChildUpdate: false,
    });

    for (let i = 0; i < 24; i++) {
      const spark = useAtlasSpark
        ? this.add.sprite(-200, -200, 'characters', 'fx-spark-0')
        : this.add.sprite(-200, -200, 'arcane-bolt');
      spark.setActive(false).setVisible(false);
      this.sparkPool.add(spark);
    }
  }

  private emitSparkBurst(x: number, y: number, tint = 0x38bdf8): void {
    if (!this.sparkPool || this.cleanedUp) return;
    const useAtlasSpark = hasAtlasFrame(this, 'fx-spark-0');

    for (let i = 0; i < 6; i++) {
      const spark = this.sparkPool.getFirstDead(false) as Phaser.GameObjects.Sprite | null;
      if (!spark) break;

      const angle = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.4;
      const dist = 26 + Math.random() * 34;

      spark
        .setPosition(x, y)
        .setAlpha(1)
        .setScale(useAtlasSpark ? 1.4 : 0.7)
        .setTint(tint)
        .setActive(true)
        .setVisible(true);

      if (useAtlasSpark && this.anims.exists('fx-spark-burst')) {
        spark.play('fx-spark-burst');
      }

      this.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.4,
        duration: 280,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          if (!this.cleanedUp && this.sparkPool) {
            this.sparkPool.killAndHide(spark);
          }
        },
      });
    }
  }

  private createBossHud(x: number, y: number, guardianName: string): void {
    const bgPill = this.add.graphics();
    bgPill.fillStyle(0x020617, 0.88);
    bgPill.lineStyle(1, 0x38bdf8, 0.48);
    bgPill.fillRoundedRect(-114, -30, 228, 54, 8);
    bgPill.strokeRoundedRect(-114, -30, 228, 54, 8);

    this.bossNameText = this.add
      .text(0, -18, guardianName, {
        fontFamily: 'Plus Jakarta Sans, system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f8fafc',
      })
      .setOrigin(0.5);

    this.bossPersonaText = this.add
      .text(0, -4, '', {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '9.5px',
        color: '#fca5a5',
      })
      .setOrigin(0.5);

    const hpTrack = this.add.rectangle(0, 12, 180, 8, 0x1e293b, 1).setOrigin(0.5);
    this.bossHpFill = this.add.rectangle(-90, 12, 180, 8, 0xf43f5e, 1).setOrigin(0, 0.5);

    this.bossHudContainer = this.add
      .container(x, y, [
        bgPill,
        this.bossNameText,
        this.bossPersonaText,
        hpTrack,
        this.bossHpFill,
      ])
      .setDepth(6);
  }

  private syncBossHud(): void {
    const state = useGameStore.getState();
    const spec = state.activeSpec;
    if (this.bossNameText) {
      this.bossNameText.setText(state.guardianName);
    }
    if (this.bossPersonaText) {
      const persona = spec ? getDimensionChapterForSpec(spec).bossPersonaTitle : '';
      this.bossPersonaText.setText(persona);
    }
    if (!this.bossHpFill) return;

    let ratio = 1;
    if (state.screen === 'outcome' && state.hpCurrent > 0) {
      ratio = 0;
    } else if (spec) {
      if (spec.skill === 'writing') {
        if (state.writingGrade && state.writingGrade.estimatedBand >= spec.targetBand) {
          ratio = 0;
        } else {
          ratio = Math.max(0.45, 1 - state.writingMiniGameScore * 0.15);
        }
      } else if (spec.skill === 'speaking') {
        ratio = Math.max(0, Math.min(1, state.speakingExaminerComposure / 100));
      } else {
        const effectiveStep =
          state.currentQuestionIndex + (state.lastReveal?.isCorrect ? 1 : 0);
        ratio = computeBossHpRatio(spec.questions.length, effectiveStep);
      }
    }

    const targetWidth = Math.max(0, Math.round(180 * ratio));
    this.tweens.add({
      targets: this.bossHpFill,
      width: targetWidth,
      duration: 240,
      ease: 'Quad.easeOut',
    });
  }

  private spawnCombatCallout(x: number, y: number, label: string, color: string): void {
    if (this.cleanedUp) return;
    const text = this.add
      .text(x, y, label, {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color,
        stroke: '#020617',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: text,
      y: y - 34,
      alpha: 0,
      duration: 850,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        text.destroy();
      },
    });
  }

  private handleResize(width: number, height: number): void {
    if (this.cleanedUp) return;
    if (this.fallbackBg) {
      this.drawLibraryBackdrop(this.fallbackBg, width, height);
    }
    if (this.bgImage) {
      this.fitCoverImage(this.bgImage, width, height);
    }
    if (this.bgScrim) {
      this.bgScrim.setPosition(width / 2, height / 2).setSize(width, height);
    }
    const layout = this.computeLayout(width, height);
    const stepX = this.computeCurrentHeroTargetX(layout);
    this.heroRig?.container.setPosition(stepX, layout.heroY);
    const stageX = Math.round(layout.heroX + Math.min(205, (layout.bossX - layout.heroX) * 0.4));
    this.topicStage?.setPosition(stageX, layout.heroY + 46);
    this.bossRig?.container.setPosition(layout.bossX, layout.bossY);
    this.bossHudContainer?.setPosition(layout.bossX, layout.bossY - 108);
    this.portalContainer?.setPosition(layout.portalX, layout.portalY);
    this.contextBadgeText?.setPosition(Math.round(width - 24), 70);
    if (this.heroSpeechContainer) {
      const bubblePos = this.computeSpeechBubblePos(stepX, layout.heroY);
      this.heroSpeechContainer.setPosition(bubblePos.x, bubblePos.y);
    }
    if (this.pipsSprite) {
      this.pipsSprite.setPosition(stepX - 58, layout.heroY - 62);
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
      e: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E, false),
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
    const unsubHit = gameEventBus.on('combat:hit', (payload) => {
      if (!this.heroRig || !this.bossRig) return;
      const targetX = this.bossRig.container.x;
      const targetY = this.bossRig.container.y;
      const comboInfo = computeComboBonus(payload.comboCount ?? 1);
      this.heroRig.playCastAttack(targetX, targetY, () => {
        this.bossRig?.playBossHit();
        this.emitSparkBurst(targetX, targetY - 10, comboInfo.boltTintHex);
        const calloutLabel = comboInfo.label ? `${comboInfo.label}!` : 'CRITICAL HIT!';
        const calloutColor = comboInfo.label ? '#fde047' : '#38bdf8';
        this.spawnCombatCallout(targetX, targetY - 68, calloutLabel, calloutColor);
        this.syncBossHud();
        this.advanceHeroStep(false);
      });
    });

    const unsubSimPulse = gameEventBus.on('sim:pulse', (payload) => {
      this.topicStage?.triggerPulse();
      if (!this.topicStage || !this.heroRig) return;
      const anchor = this.topicStage.getAnchorPoint();
      if (payload.source !== 'answer') {
        this.heroRig.playCastAttack(anchor.x, anchor.y, () => {
          this.emitSparkBurst(anchor.x, anchor.y, 0xfbbf24);
          this.spawnCombatCallout(anchor.x, anchor.y - 44, 'SIM ACTIVE!', '#fde047');
        });
      } else {
        this.emitSparkBurst(anchor.x, anchor.y, 0x38bdf8);
      }
    });

    const unsubHurt = gameEventBus.on('combat:hurt', () => {
      this.bossRig?.playBossAttack();
      this.heroRig?.playHurt();
      if (this.heroRig) {
        this.emitSparkBurst(this.heroRig.container.x, this.heroRig.container.y - 8, 0xf43f5e);
        this.spawnCombatCallout(
          this.heroRig.container.x,
          this.heroRig.container.y - 68,
          '-1 HP',
          '#fb7185'
        );
      }
      this.cameras.main.shake(180, 0.008);
    });

    const unsubVictory = gameEventBus.on('combat:victory', () => {
      soundFx.playVictory();
      if (this.bossRig) {
        this.emitSparkBurst(this.bossRig.container.x, this.bossRig.container.y, 0xfbbf24);
        this.tweens.add({
          targets: this.bossRig.container,
          alpha: 0.35,
          duration: 380,
        });
      }
      this.advanceHeroStep(true);
      this.syncBossHud();
    });

    const unsubDefeat = gameEventBus.on('combat:defeat', () => {
      soundFx.playDefeat();
    });

    const unsubListeningCue = gameEventBus.on('listening:cue', (payload) => {
      if (this.cleanedUp) return;
      if (this.contextBadgeText) {
        this.contextBadgeText.setText(
          `ACT ${String(payload.actIndex + 1)} · ${payload.zoneLabel} · ${payload.speakerName}`
        );
      }
      this.topicStage?.triggerPulse();
      const speakerTarget = payload.speakerSide === 'left' ? this.heroRig : this.bossRig;
      if (speakerTarget) {
        this.emitSparkBurst(
          speakerTarget.container.x,
          speakerTarget.container.y - 36,
          payload.speakerSide === 'left' ? 0x38bdf8 : 0xfbbf24
        );
        this.spawnCombatCallout(
          speakerTarget.container.x,
          speakerTarget.container.y - 76,
          payload.zoneLabel,
          payload.speakerSide === 'left' ? '#7dd3fc' : '#fde68a'
        );
      }
    });

    const unsubSpeakingDuel = gameEventBus.on('speaking:duel', (payload) => {
      if (this.cleanedUp) return;
      this.syncBossHud();
      if (payload.lexicalHitCount > 0 && this.bossRig) {
        this.spawnCombatCallout(
          this.bossRig.container.x,
          this.bossRig.container.y - 94,
          `LEXICAL CRIT x${String(payload.comboCount)}!`,
          '#34d399'
        );
      }
    });

    const unsubStore = useGameStore.subscribe((next, prev) => {
      if (next.selectedHero !== prev.selectedHero) {
        this.heroRig?.setCharacterPrefix(`hero-${next.selectedHero}`);
      }
      if (
        next.activeSpec !== prev.activeSpec ||
        (next.screen === 'arena' && prev.screen !== 'arena' && next.attempts.length === 0)
      ) {
        this.resetHeroAndPortalForNewQuest();
      }
      if (
        next.guardianName !== prev.guardianName ||
        next.activeSpec?.skill !== prev.activeSpec?.skill
      ) {
        const prefix = this.resolveArenaBossPrefix(next.activeSpec?.skill, next.guardianName);
        this.bossRig?.setCharacterPrefix(prefix);
        this.syncBossHud();
      }
      if (
        next.currentQuestionIndex !== prev.currentQuestionIndex ||
        next.activeSpec !== prev.activeSpec ||
        next.screen !== prev.screen ||
        next.writingGrade !== prev.writingGrade ||
        next.writingMiniGameScore !== prev.writingMiniGameScore ||
        next.speakingTurnGrade !== prev.speakingTurnGrade ||
        next.speakingExaminerComposure !== prev.speakingExaminerComposure
      ) {
        this.syncBossHud();
      }
      if (
        next.activeDimensionPhaseIndex !== prev.activeDimensionPhaseIndex ||
        next.activeSpec !== prev.activeSpec
      ) {
        this.applyTopicAtmosphere();
      }
      if (
        next.storyReaction !== prev.storyReaction ||
        next.activeSpec !== prev.activeSpec ||
        next.screen !== prev.screen ||
        next.focusMode !== prev.focusMode
      ) {
        this.syncHeroSpeechBubble(next.storyReaction !== prev.storyReaction);
      }
    });

    this.unsubscribers = [
      unsubHit,
      unsubSimPulse,
      unsubHurt,
      unsubVictory,
      unsubDefeat,
      unsubListeningCue,
      unsubSpeakingDuel,
      unsubStore,
    ];

    const cleanup = (): void => {
      if (this.cleanedUp) return;
      this.cleanedUp = true;

      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = null;
      }

      for (const unsub of this.unsubscribers) {
        unsub();
      }
      this.unsubscribers = [];
      this.focusManager?.attachKeyboardTarget(null);
      this.heroRig?.destroy();
      this.bossRig?.destroy();
      this.topicStage?.destroy();
      this.heroSpeechContainer?.destroy(true);
      this.bossHudContainer?.destroy(true);
      this.portalContainer?.destroy(true);
      this.contextBadgeText?.destroy();
      this.sparkPool?.destroy(true);
      this.pipsSprite?.destroy();
      this.bgImage?.destroy();
      this.bgScrim?.destroy();
      this.fallbackBg?.destroy();
      for (const mote of this.dustMotes) {
        mote.graphic.destroy();
      }
      this.dustMotes = [];
      this.heroRig = null;
      this.bossRig = null;
      this.topicStage = null;
      this.heroSpeechContainer = null;
      this.heroSpeechBg = null;
      this.heroSpeechHeader = null;
      this.heroSpeechBody = null;
      this.bossHudContainer = null;
      this.bossNameText = null;
      this.bossPersonaText = null;
      this.bossHpFill = null;
      this.portalContainer = null;
      this.portalOuterGlow = null;
      this.portalInnerCore = null;
      this.portalRing = null;
      this.portalLabel = null;
      this.contextBadgeText = null;
      this.sparkPool = null;
      this.pipsSprite = null;
      this.bgImage = null;
      this.bgScrim = null;
      this.fallbackBg = null;
      this.wasdKeys = null;
    };

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanup);
  }
}
