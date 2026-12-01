import * as Phaser from 'phaser';
import { gameEventBus } from '../../managers/EventBus.js';
import { soundFx } from '../../managers/SoundFxManager.js';
import { useGameStore } from '../../stores/useGameStore.js';
import { clampFrameDeltaMs } from '../combatUtils.js';
import {
  areAllSwitchesMatched,
  areAllWiresConnected,
  buildReadingScenarioPlan,
  computeTraceProjectionProgress,
  isDialInTargetRange,
  isPointWithinDropZone,
  type DialStageConfig,
  type DraggablePartSpec,
  type DropTargetSpec,
  type ReadingScenarioPlan,
  type SituationStageSpec,
  type SwitchStageConfig,
  type TraceStageConfig,
  type WirePairSpec,
  type WireStageConfig,
} from '../readingSituations.js';
import { CharacterRig } from '../sprites/CharacterRig.js';

interface AmbientMote {
  readonly dot: Phaser.GameObjects.Arc;
  readonly baseX: number;
  readonly speedY: number;
  readonly phase: number;
}

export class ReadingSituationScene extends Phaser.Scene {
  private bgGraphics: Phaser.GameObjects.Graphics | null = null;
  private worldContainer: Phaser.GameObjects.Container | null = null;
  private dioramaGfx: Phaser.GameObjects.Graphics | null = null;
  private bannerBg: Phaser.GameObjects.Graphics | null = null;
  private bannerText: Phaser.GameObjects.Text | null = null;
  private hintText: Phaser.GameObjects.Text | null = null;
  private heroRig: CharacterRig | null = null;
  private ambientMotes: AmbientMote[] = [];

  private stageObjects: Phaser.GameObjects.GameObject[] = [];
  private currentPlan: ReadingScenarioPlan | null = null;
  private currentStage: SituationStageSpec | null = null;
  private activeSubState: 'intro' | 'active' | 'solved' = 'intro';

  // Per-stage runtime interactive state
  private snappedParts = new Set<string>();
  private traceProgress = 0;
  private lastWeldSoundAt = 0;
  private dialValue = 0;
  private dialTargetDwellMs = 0;
  private switchStates: Record<string, boolean> = {};
  private connectedWireIds = new Set<string>();
  private draggingWire: WirePairSpec | null = null;
  private liveWireGraphics: Phaser.GameObjects.Graphics | null = null;
  private stageSolvedSent = false;

  private worldScale = 1;
  private worldOffsetX = 0;
  private worldOffsetY = 0;
  private elapsedSec = 0;
  private cleanedUp = false;
  private unsubStore: (() => void) | null = null;
  private resizeHandler: ((gameSize: Phaser.Structs.Size) => void) | null = null;

  public constructor() {
    super({ key: 'ReadingSituationScene' });
  }

  public create(): void {
    this.cleanedUp = false;
    this.elapsedSec = 0;
    const { width, height } = this.scale;

    this.bgGraphics = this.add.graphics().setDepth(0);
    this.createAmbientMotes(width, height);

    this.worldContainer = this.add.container(0, 0).setDepth(2);
    this.dioramaGfx = this.add.graphics();
    this.bannerBg = this.add.graphics();
    this.bannerText = this.add
      .text(640, 98, '', {
        fontFamily: 'Plus Jakarta Sans, system-ui, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#fef3c7',
        align: 'center',
      })
      .setOrigin(0.5);
    this.hintText = this.add
      .text(640, 128, '', {
        fontFamily: 'Plus Jakarta Sans, system-ui, sans-serif',
        fontSize: '13px',
        color: '#94a3b8',
        align: 'center',
      })
      .setOrigin(0.5);

    this.worldContainer.add([this.dioramaGfx, this.bannerBg, this.bannerText, this.hintText]);

    const state = useGameStore.getState();
    this.heroRig = new CharacterRig(this, 148, 445, `hero-${state.selectedHero}`, 1.05);
    this.worldContainer.add(this.heroRig.container);

    this.updateWorldTransform(width, height);
    this.syncFromStore();

    this.resizeHandler = (gameSize: Phaser.Structs.Size): void => {
      this.handleResize(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.unsubStore = useGameStore.subscribe((next, prev) => {
      if (this.cleanedUp) return;
      if (next.selectedHero !== prev.selectedHero) {
        this.heroRig?.setCharacterPrefix(`hero-${next.selectedHero}`);
      }
      if (
        next.activeSpec !== prev.activeSpec ||
        next.storySceneIndex !== prev.storySceneIndex ||
        next.readingSubState !== prev.readingSubState
      ) {
        this.syncFromStore();
      }
    });

    const cleanup = (): void => {
      this.teardown();
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanup);
    useGameStore.getState().setReadingSceneReady(true);
    gameEventBus.emit('scene:ready', { sceneKey: 'ReadingSituationScene' });
  }

  public override update(_time: number, delta: number): void {
    if (this.cleanedUp) return;
    const dtMs = clampFrameDeltaMs(delta);
    const dtSec = dtMs / 1000;
    this.elapsedSec += dtSec;

    const { height } = this.scale;
    for (const mote of this.ambientMotes) {
      mote.dot.y -= mote.speedY * dtSec;
      mote.dot.x = mote.baseX + Math.sin(this.elapsedSec * 1.1 + mote.phase) * 14;
      if (mote.dot.y < 30) {
        mote.dot.y = height - 40;
      }
    }

    if (this.currentStage && this.dioramaGfx) {
      this.drawTopicDiorama(this.dioramaGfx, this.currentStage);
    }

    // Dial auto-lock dwell check while inside target range
    if (
      this.activeSubState === 'active' &&
      !this.stageSolvedSent &&
      this.currentStage?.mechanicType === 'dial_calibrate' &&
      this.currentStage.dialConfig
    ) {
      if (isDialInTargetRange(this.dialValue, this.currentStage.dialConfig)) {
        this.dialTargetDwellMs += dtMs;
        if (this.dialTargetDwellMs >= 420) {
          this.triggerStageSolved();
        }
      } else {
        this.dialTargetDwellMs = 0;
      }
    }
  }

  private toLocal(screenX: number, screenY: number): { readonly x: number; readonly y: number } {
    return {
      x: (screenX - this.worldOffsetX) / Math.max(0.01, this.worldScale),
      y: (screenY - this.worldOffsetY) / Math.max(0.01, this.worldScale),
    };
  }

  private updateWorldTransform(width: number, height: number): void {
    if (!this.worldContainer) return;
    this.worldScale = Math.min(width / 1280, height / 720);
    this.worldOffsetX = (width - 1280 * this.worldScale) / 2;
    this.worldOffsetY = (height - 720 * this.worldScale) / 2;
    this.worldContainer.setPosition(this.worldOffsetX, this.worldOffsetY);
    this.worldContainer.setScale(this.worldScale);
    this.drawBackdrop(width, height);
  }

  private handleResize(width: number, height: number): void {
    if (this.cleanedUp) return;
    this.updateWorldTransform(width, height);
  }

  private createAmbientMotes(width: number, height: number): void {
    this.ambientMotes = [];
    for (let i = 0; i < 22; i += 1) {
      const x = Math.round(((i + 0.5) / 22) * width);
      const y = Math.round(height * (0.12 + ((i * 29) % 76) / 100));
      const dot = this.add.circle(x, y, i % 2 === 0 ? 2 : 1.5, 0x38bdf8, 0.35).setDepth(1);
      this.ambientMotes.push({
        dot,
        baseX: x,
        speedY: 10 + (i % 4) * 4,
        phase: i * 0.7,
      });
    }
  }

  private drawBackdrop(width: number, height: number): void {
    const bg = this.bgGraphics;
    if (!bg) return;
    const palette = this.currentPlan?.backdrop ?? {
      topHex: 0x091224,
      bottomHex: 0x132238,
      floorHex: 0x0f1a2e,
      accentHex: 0x38bdf8,
      glowHex: 0xf59e0b,
    };

    bg.clear();
    bg.fillGradientStyle(palette.topHex, palette.topHex, palette.bottomHex, palette.bottomHex, 1);
    bg.fillRect(0, 0, width, height);

    // Subtle blueprint / workshop horizon floor
    const horizonY = Math.round(height * 0.66);
    bg.fillStyle(palette.floorHex, 0.92);
    bg.fillRect(0, horizonY, width, height - horizonY);
    bg.lineStyle(1, palette.accentHex, 0.22);
    bg.lineBetween(0, horizonY, width, horizonY);

    bg.lineStyle(1, palette.accentHex, 0.1);
    for (let x = 0; x < width; x += 64) {
      bg.lineBetween(x, horizonY, x, height);
    }

    for (const mote of this.ambientMotes) {
      mote.dot.setFillStyle(palette.accentHex, 0.38);
    }
  }

  private clearStageObjects(): void {
    this.input.removeAllListeners();
    this.draggingWire = null;
    if (this.liveWireGraphics) {
      this.liveWireGraphics.destroy();
      this.liveWireGraphics = null;
    }
    for (const obj of this.stageObjects) {
      obj.destroy();
    }
    this.stageObjects = [];
  }

  private syncFromStore(): void {
    if (this.cleanedUp || !this.worldContainer) return;
    const state = useGameStore.getState();
    const spec = state.activeSpec;
    if (!spec || spec.skill !== 'reading') return;

    const plan = buildReadingScenarioPlan(spec);
    const stage = plan.stages[state.storySceneIndex] ?? plan.stages[0];
    if (!stage) return;

    const prevSubState = this.activeSubState;
    const stageChanged = this.currentStage?.id !== stage.id || this.currentPlan?.scenarioId !== plan.scenarioId;
    this.currentPlan = plan;
    this.currentStage = stage;
    this.activeSubState = state.readingSubState;
    this.drawBackdrop(this.scale.width, this.scale.height);

    if (
      stageChanged ||
      this.activeSubState === 'intro' ||
      (prevSubState !== 'active' && this.activeSubState === 'active')
    ) {
      this.rebuildInteractiveStage(plan, stage, this.activeSubState);
    } else if (this.activeSubState === 'solved' && !this.stageSolvedSent) {
      this.markStageSolvedVisually(stage);
    }
    this.updateBanner(plan, stage, this.activeSubState);
  }

  private updateBanner(
    plan: ReadingScenarioPlan,
    stage: SituationStageSpec,
    subState: 'intro' | 'active' | 'solved'
  ): void {
    if (!this.bannerBg || !this.bannerText || !this.hintText) return;
    const bg = this.bannerBg;
    bg.clear();

    if (subState === 'intro') {
      this.bannerText.setText(plan.openingBeat.titleEn.toUpperCase()).setColor('#fde68a');
      this.hintText.setText(plan.openingBeat.titleVi).setColor('#94a3b8');
    } else if (subState === 'solved') {
      this.bannerText.setText(`✓ RESOLVED · ${stage.vocabUnlocked.word.toUpperCase()}`).setColor('#6ee7b7');
      this.hintText.setText(stage.vocabUnlocked.meaningVi).setColor('#a7f3d0');
    } else {
      this.bannerText.setText(stage.instructionBanner).setColor('#fef3c7');
      this.hintText.setText(stage.hintVi).setColor('#cbd5e1');
    }

    const plaqueW = Math.max(520, Math.min(920, Math.round(this.bannerText.width + 72)));
    const plaqueX = Math.round(640 - plaqueW / 2);
    const borderHex = subState === 'solved' ? 0x10b981 : plan.backdrop.glowHex;
    bg.fillStyle(0x020617, 0.84);
    bg.lineStyle(1.5, borderHex, 0.72);
    bg.fillRoundedRect(plaqueX, 74, plaqueW, 74, 10);
    bg.strokeRoundedRect(plaqueX, 74, plaqueW, 74, 10);
  }

  private rebuildInteractiveStage(
    _plan: ReadingScenarioPlan,
    stage: SituationStageSpec,
    subState: 'intro' | 'active' | 'solved'
  ): void {
    this.clearStageObjects();
    this.snappedParts.clear();
    this.traceProgress = subState === 'solved' ? 1 : 0;
    this.dialTargetDwellMs = 0;
    this.connectedWireIds.clear();
    this.switchStates = {};
    this.stageSolvedSent = subState === 'solved';

    if (subState === 'intro') {
      return;
    }

    if (stage.mechanicType === 'drag_snap' && stage.snapConfig) {
      this.setupDragSnapStage(stage.snapConfig.parts, stage.snapConfig.targets, subState === 'solved');
    } else if (stage.mechanicType === 'drag_trace' && stage.traceConfig) {
      this.setupDragTraceStage(stage.traceConfig, subState === 'solved');
    } else if (stage.mechanicType === 'dial_calibrate' && stage.dialConfig) {
      this.setupDialStage(stage.dialConfig, subState === 'solved');
    } else if (stage.mechanicType === 'toggle_switch' && stage.switchConfig) {
      this.setupSwitchStage(stage.switchConfig, subState === 'solved');
    } else if (stage.mechanicType === 'wire_connect' && stage.wireConfig) {
      this.setupWireStage(stage.wireConfig, subState === 'solved');
    }
  }

  private markStageSolvedVisually(stage: SituationStageSpec): void {
    this.stageSolvedSent = true;
    this.traceProgress = 1;
    if (stage.snapConfig) {
      for (const p of stage.snapConfig.parts) this.snappedParts.add(p.id);
    }
    if (stage.switchConfig) {
      for (const sw of stage.switchConfig.switches) this.switchStates[sw.id] = sw.targetOn;
    }
    if (stage.wireConfig) {
      for (const w of stage.wireConfig.wires) this.connectedWireIds.add(w.id);
    }
  }

  private triggerStageSolved(): void {
    if (this.stageSolvedSent || !this.currentStage) return;
    this.stageSolvedSent = true;
    const stage = this.currentStage;
    this.emitCelebrationSparks(640, 300, 0x10b981);
    if (this.heroRig) {
      this.heroRig.playCastAttack(640, 300);
    }
    useGameStore.getState().completeReadingStage(stage.id, stage.index);
  }

  private emitCelebrationSparks(x: number, y: number, colorHex: number): void {
    if (!this.worldContainer || this.cleanedUp) return;
    for (let i = 0; i < 10; i += 1) {
      const spark = this.add.circle(x, y, 4, colorHex, 0.95);
      this.worldContainer.add(spark);
      const angle = (Math.PI * 2 * i) / 10;
      const dist = 48 + (i % 3) * 26;
      this.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.3,
        duration: 420,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          spark.destroy();
        },
      });
    }
  }

  // ---------------------------------------------------------------------------
  // MECHANIC 1: DRAG & SNAP
  // ---------------------------------------------------------------------------
  private setupDragSnapStage(
    parts: readonly DraggablePartSpec[],
    targets: readonly DropTargetSpec[],
    preSolved: boolean
  ): void {
    if (!this.worldContainer) return;

    const targetVisuals = new Map<string, Phaser.GameObjects.Graphics>();

    for (const zone of targets) {
      const zg = this.add.graphics();
      const drawZone = (highlighted: boolean, filled: boolean): void => {
        zg.clear();
        zg.fillStyle(filled ? 0x064e3b : highlighted ? 0x164e63 : 0x0f172a, filled ? 0.55 : 0.72);
        zg.lineStyle(2.5, filled ? 0x10b981 : highlighted ? 0xfbbf24 : 0x38bdf8, 0.9);
        zg.fillRoundedRect(zone.x - zone.width / 2, zone.y - zone.height / 2, zone.width, zone.height, 10);
        zg.strokeRoundedRect(zone.x - zone.width / 2, zone.y - zone.height / 2, zone.width, zone.height, 10);
      };
      drawZone(false, preSolved);
      targetVisuals.set(zone.id, zg);

      const zLabel = this.add
        .text(zone.x, zone.y, zone.label, {
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#7dd3fc',
        })
        .setOrigin(0.5);

      this.worldContainer.add([zg, zLabel]);
      this.stageObjects.push(zg, zLabel);
      zg.setData('redraw', drawZone);
    }

    for (const part of parts) {
      const target = targets.find((t) => t.acceptPartId === part.id);
      const initX = preSolved && target ? target.x : part.startX;
      const initY = preSolved && target ? target.y : part.startY;
      if (preSolved) {
        this.snappedParts.add(part.id);
      }

      const cardGfx = this.add.graphics();
      this.drawDraggablePartGraphic(cardGfx, part, preSolved);

      const labelTxt = this.add
        .text(0, -8, part.label, {
          fontFamily: 'Plus Jakarta Sans, system-ui, sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#f8fafc',
        })
        .setOrigin(0.5);

      const subTxt = this.add
        .text(0, 11, part.subLabel, {
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '10px',
          color: '#bae6fd',
        })
        .setOrigin(0.5);

      const partContainer = this.add.container(initX, initY, [cardGfx, labelTxt, subTxt]).setDepth(12);
      partContainer.setSize(part.width, part.height);
      if (!preSolved) {
        partContainer.setInteractive({ useHandCursor: true, draggable: true });
        this.input.setDraggable(partContainer);
      }

      this.worldContainer.add(partContainer);
      this.stageObjects.push(partContainer);

      partContainer.on('pointerover', () => {
        if (!this.snappedParts.has(part.id)) {
          partContainer.setScale(1.04);
        }
      });
      partContainer.on('pointerout', () => {
        if (!this.snappedParts.has(part.id)) {
          partContainer.setScale(1);
        }
      });

      partContainer.on('dragstart', () => {
        if (this.snappedParts.has(part.id)) return;
        soundFx.playPickup();
        partContainer.setScale(1.07).setDepth(20);
      });

      partContainer.on('drag', (_pointer: Phaser.Input.Pointer, dragX: number, dragY: number) => {
        if (this.snappedParts.has(part.id)) return;
        partContainer.setPosition(dragX, dragY);
        if (target) {
          const near = isPointWithinDropZone(dragX, dragY, target, 34);
          const zg = targetVisuals.get(target.id);
          const redraw = zg?.getData('redraw') as ((h: boolean, f: boolean) => void) | undefined;
          redraw?.(near, false);
        }
      });

      partContainer.on('dragend', () => {
        if (this.snappedParts.has(part.id)) return;
        partContainer.setScale(1).setDepth(12);
        if (target && isPointWithinDropZone(partContainer.x, partContainer.y, target, 40)) {
          this.snappedParts.add(part.id);
          partContainer.disableInteractive();
          soundFx.playSnap();
          this.tweens.add({
            targets: partContainer,
            x: target.x,
            y: target.y,
            duration: 140,
            ease: 'Back.easeOut',
            onComplete: () => {
              this.drawDraggablePartGraphic(cardGfx, part, true);
              const zg = targetVisuals.get(target.id);
              const redraw = zg?.getData('redraw') as ((h: boolean, f: boolean) => void) | undefined;
              redraw?.(false, true);
              this.emitCelebrationSparks(target.x, target.y, 0x38bdf8);
              if (this.snappedParts.size >= parts.length) {
                this.triggerStageSolved();
              }
            },
          });
        } else {
          if (target) {
            const zg = targetVisuals.get(target.id);
            const redraw = zg?.getData('redraw') as ((h: boolean, f: boolean) => void) | undefined;
            redraw?.(false, false);
          }
          this.tweens.add({
            targets: partContainer,
            x: part.startX,
            y: part.startY,
            duration: 220,
            ease: 'Cubic.easeOut',
          });
        }
      });
    }
  }

  private drawDraggablePartGraphic(
    g: Phaser.GameObjects.Graphics,
    part: DraggablePartSpec,
    snapped: boolean
  ): void {
    g.clear();
    const w = part.width;
    const h = part.height;
    const borderHex = snapped ? 0x10b981 : part.colorHex;

    if (part.shape === 'nose_cone') {
      g.fillStyle(0x1e293b, 0.96);
      g.lineStyle(2.5, borderHex, 0.95);
      g.beginPath();
      g.moveTo(-w / 2, -h / 2);
      g.lineTo(-10, -h / 2 + 4);
      g.lineTo(w / 2, h / 2 - 12);
      g.lineTo(w / 2, h / 2);
      g.lineTo(-w / 2, h / 2);
      g.closePath();
      g.fillPath();
      g.strokePath();
      return;
    }

    g.fillStyle(snapped ? 0x064e3b : 0x0f172a, 0.95);
    g.lineStyle(2.5, borderHex, 0.95);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, 10);
    g.strokeRoundedRect(-w / 2, -h / 2, w, h, 10);
  }

  // ---------------------------------------------------------------------------
  // MECHANIC 2: DRAG & TRACE / WELD
  // ---------------------------------------------------------------------------
  private setupDragTraceStage(trace: TraceStageConfig, preSolved: boolean): void {
    if (!this.worldContainer) return;

    const railGfx = this.add.graphics();
    const drawRail = (progress: number): void => {
      railGfx.clear();
      // Unwelded seam track
      railGfx.lineStyle(10, 0x334155, 0.9);
      railGfx.lineBetween(trace.startX, trace.startY, trace.endX, trace.endY);
      railGfx.lineStyle(2, 0x94a3b8, 0.65);
      railGfx.lineBetween(trace.startX, trace.startY, trace.endX, trace.endY);

      // Welded solid-state glowing bead
      if (progress > 0.01) {
        const curX = Phaser.Math.Linear(trace.startX, trace.endX, progress);
        const curY = Phaser.Math.Linear(trace.startY, trace.endY, progress);
        railGfx.lineStyle(10, progress >= 0.92 ? 0x10b981 : trace.sparkColorHex, 0.95);
        railGfx.lineBetween(trace.startX, trace.startY, curX, curY);
      }

      // End target beacon
      railGfx.lineStyle(2, 0x10b981, 0.9);
      railGfx.strokeCircle(trace.endX, trace.endY, 20);
    };

    drawRail(preSolved ? 1 : 0);

    const seamTxt = this.add
      .text((trace.startX + trace.endX) / 2, trace.startY - 34, trace.seamLabel, {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(0.5);

    const pctTxt = this.add
      .text((trace.startX + trace.endX) / 2, trace.startY + 40, preSolved ? 'WELD 100%' : 'WELD 0%', {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: preSolved ? '#6ee7b7' : '#fbbf24',
      })
      .setOrigin(0.5);

    const handleGfx = this.add.graphics();
    handleGfx.fillStyle(0xf59e0b, 1);
    handleGfx.lineStyle(2.5, 0xfef3c7, 0.95);
    handleGfx.fillCircle(0, 0, 24);
    handleGfx.strokeCircle(0, 0, 24);

    const handleLabel = this.add
      .text(0, 0, 'FSW', {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#020617',
      })
      .setOrigin(0.5);

    const initX = preSolved ? trace.endX : trace.startX;
    const initY = preSolved ? trace.endY : trace.startY;
    const handle = this.add.container(initX, initY, [handleGfx, handleLabel]).setDepth(14);
    handle.setSize(58, 58);

    if (!preSolved) {
      handle.setInteractive({ useHandCursor: true, draggable: true });
      this.input.setDraggable(handle);

      handle.on('dragstart', () => {
        soundFx.playPickup();
        handle.setScale(1.1);
      });

      handle.on('drag', (_p: Phaser.Input.Pointer, dragX: number, dragY: number) => {
        if (this.stageSolvedSent) return;
        const proj = computeTraceProjectionProgress(dragX, dragY, trace);
        this.traceProgress = Math.max(this.traceProgress, proj);
        const snappedX = Phaser.Math.Linear(trace.startX, trace.endX, this.traceProgress);
        const snappedY = Phaser.Math.Linear(trace.startY, trace.endY, this.traceProgress);
        handle.setPosition(snappedX, snappedY);
        drawRail(this.traceProgress);
        pctTxt.setText(`WELD ${String(Math.round(this.traceProgress * 100))}%`);

        if (this.time.now - this.lastWeldSoundAt > 90) {
          this.lastWeldSoundAt = this.time.now;
          soundFx.playWeldTick();
          this.emitCelebrationSparks(snappedX, snappedY, trace.sparkColorHex);
        }

        if (this.traceProgress >= 0.92) {
          this.traceProgress = 1;
          handle.setPosition(trace.endX, trace.endY);
          drawRail(1);
          pctTxt.setText('WELD 100% · SOLID-STATE LOCKED').setColor('#6ee7b7');
          handle.disableInteractive();
          soundFx.playSnap();
          this.triggerStageSolved();
        }
      });

      handle.on('dragend', () => {
        handle.setScale(1);
      });
    }

    this.worldContainer.add([railGfx, seamTxt, pctTxt, handle]);
    this.stageObjects.push(railGfx, seamTxt, pctTxt, handle);
  }

  // ---------------------------------------------------------------------------
  // MECHANIC 3: DIAL / SLIDER CALIBRATE
  // ---------------------------------------------------------------------------
  private setupDialStage(dial: DialStageConfig, preSolved: boolean): void {
    if (!this.worldContainer) return;

    this.dialValue = preSolved ? (dial.targetMin + dial.targetMax) / 2 : dial.initialValue;

    const trackLeft = dial.x - dial.width / 2;
    const trackRight = dial.x + dial.width / 2;
    const valueToX = (val: number): number => {
      const ratio = (val - dial.min) / Math.max(0.001, dial.max - dial.min);
      return Phaser.Math.Linear(trackLeft, trackRight, Math.max(0, Math.min(1, ratio)));
    };
    const xToValue = (x: number): number => {
      const ratio = (x - trackLeft) / Math.max(1, dial.width);
      return Phaser.Math.Linear(dial.min, dial.max, Math.max(0, Math.min(1, ratio)));
    };

    const trackGfx = this.add.graphics();
    const tStart = valueToX(dial.targetMin);
    const tEnd = valueToX(dial.targetMax);

    const drawTrack = (val: number): void => {
      const inTarget = isDialInTargetRange(val, dial);
      trackGfx.clear();
      trackGfx.fillStyle(0x0f172a, 0.92);
      trackGfx.lineStyle(2, 0x334155, 0.95);
      trackGfx.fillRoundedRect(trackLeft - 14, dial.y - 34, dial.width + 28, 74, 12);
      trackGfx.strokeRoundedRect(trackLeft - 14, dial.y - 34, dial.width + 28, 74, 12);

      // Rail background
      trackGfx.fillStyle(0x1e293b, 1);
      trackGfx.fillRoundedRect(trackLeft, dial.y + 4, dial.width, 12, 6);

      // Target green band
      trackGfx.fillStyle(inTarget ? 0x10b981 : 0x059669, inTarget ? 0.9 : 0.45);
      trackGfx.fillRoundedRect(tStart, dial.y + 2, Math.max(12, tEnd - tStart), 16, 6);

      // Active fill up to thumb
      const thumbX = valueToX(val);
      trackGfx.fillStyle(inTarget ? 0x34d399 : dial.accentHex, 0.85);
      trackGfx.fillRoundedRect(trackLeft, dial.y + 6, Math.max(4, thumbX - trackLeft), 8, 4);
    };

    drawTrack(this.dialValue);

    const labelTxt = this.add
      .text(trackLeft, dial.y - 20, `${dial.label} · ${dial.targetLabel}`, {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#bae6fd',
      })
      .setOrigin(0, 0.5);

    const formatVal = (v: number): string =>
      dial.unit === 'kHz' ? `${v.toFixed(1)} ${dial.unit}` : `${String(Math.round(v))} ${dial.unit}`;

    const readoutTxt = this.add
      .text(trackRight, dial.y - 20, formatVal(this.dialValue), {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: preSolved ? '#6ee7b7' : '#fde68a',
      })
      .setOrigin(1, 0.5);

    const thumbGfx = this.add.graphics();
    thumbGfx.fillStyle(0xf8fafc, 1);
    thumbGfx.lineStyle(3, dial.accentHex, 1);
    thumbGfx.fillCircle(0, 0, 15);
    thumbGfx.strokeCircle(0, 0, 15);

    const thumb = this.add.container(valueToX(this.dialValue), dial.y + 10, [thumbGfx]).setDepth(14);
    thumb.setSize(48, 48);

    const railHitZone = this.add
      .zone(dial.x, dial.y + 10, dial.width + 24, 48)
      .setDepth(13);

    const applyLocalX = (localX: number): void => {
      if (this.stageSolvedSent) return;
      const clampedX = Math.max(trackLeft, Math.min(trackRight, localX));
      thumb.x = clampedX;
      this.dialValue = xToValue(clampedX);
      drawTrack(this.dialValue);
      const inZone = isDialInTargetRange(this.dialValue, dial);
      readoutTxt
        .setText(formatVal(this.dialValue))
        .setColor(inZone ? '#6ee7b7' : '#fde68a');
    };

    if (!preSolved) {
      let railScrubbing = false;
      railHitZone.setInteractive({ useHandCursor: true });
      railHitZone.on('pointerdown', (p: Phaser.Input.Pointer) => {
        railScrubbing = true;
        soundFx.playPickup();
        applyLocalX(this.toLocal(p.x, p.y).x);
      });
      this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
        if (!railScrubbing || !p.isDown || this.stageSolvedSent) return;
        applyLocalX(this.toLocal(p.x, p.y).x);
      });
      this.input.on('pointerup', () => {
        if (!railScrubbing) return;
        railScrubbing = false;
        if (!this.stageSolvedSent && isDialInTargetRange(this.dialValue, dial)) {
          soundFx.playSnap();
          this.triggerStageSolved();
        }
      });

      thumb.setInteractive({ useHandCursor: true, draggable: true });
      this.input.setDraggable(thumb);

      thumb.on('dragstart', () => {
        soundFx.playPickup();
        thumb.setScale(1.12);
      });

      thumb.on('drag', (_p: Phaser.Input.Pointer, dragX: number) => {
        applyLocalX(dragX);
      });

      thumb.on('dragend', () => {
        thumb.setScale(1);
        if (!this.stageSolvedSent && isDialInTargetRange(this.dialValue, dial)) {
          soundFx.playSnap();
          this.triggerStageSolved();
        }
      });
    }

    this.worldContainer.add([trackGfx, railHitZone, labelTxt, readoutTxt, thumb]);
    this.stageObjects.push(trackGfx, railHitZone, labelTxt, readoutTxt, thumb);
  }

  // ---------------------------------------------------------------------------
  // MECHANIC 4: TOGGLE BREAKERS / VALVES
  // ---------------------------------------------------------------------------
  private setupSwitchStage(config: SwitchStageConfig, preSolved: boolean): void {
    if (!this.worldContainer) return;

    for (const sw of config.switches) {
      this.switchStates[sw.id] = preSolved ? sw.targetOn : sw.initialOn;

      const boxGfx = this.add.graphics();
      const statusTxt = this.add
        .text(0, 14, '', {
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#f8fafc',
        })
        .setOrigin(0.5);

      const titleTxt = this.add
        .text(0, -24, sw.label, {
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#bae6fd',
        })
        .setOrigin(0.5);

      const drawSwitch = (): void => {
        const isOn = this.switchStates[sw.id] ?? false;
        const matched = isOn === sw.targetOn;
        boxGfx.clear();
        boxGfx.fillStyle(matched ? 0x064e3b : 0x1e293b, 0.94);
        boxGfx.lineStyle(2.5, matched ? 0x10b981 : 0xf59e0b, 0.95);
        boxGfx.fillRoundedRect(-92, -40, 184, 78, 10);
        boxGfx.strokeRoundedRect(-92, -40, 184, 78, 10);

        // Toggle pill indicator
        boxGfx.fillStyle(isOn ? 0x0ea5e9 : 0x475569, 1);
        boxGfx.fillRoundedRect(-54, 2, 42, 22, 11);
        boxGfx.fillStyle(0xf8fafc, 1);
        boxGfx.fillCircle(isOn ? -24 : -42, 13, 8);

        statusTxt
          .setPosition(28, 13)
          .setText(isOn ? sw.onText : sw.offText)
          .setColor(matched ? '#6ee7b7' : '#fde68a');
      };

      drawSwitch();

      const container = this.add.container(sw.x, sw.y, [boxGfx, titleTxt, statusTxt]).setDepth(14);
      container.setSize(184, 78);

      if (!preSolved) {
        container.setInteractive({ useHandCursor: true });
        container.on('pointerdown', () => {
          if (this.stageSolvedSent) return;
          this.switchStates[sw.id] = !(this.switchStates[sw.id] ?? false);
          soundFx.playSnap();
          drawSwitch();
          this.emitCelebrationSparks(sw.x, sw.y, 0x38bdf8);

          if (areAllSwitchesMatched(this.switchStates, config.switches)) {
            this.triggerStageSolved();
          }
        });
      }

      this.worldContainer.add(container);
      this.stageObjects.push(container);
    }
  }

  // ---------------------------------------------------------------------------
  // MECHANIC 5: WIRE CONNECT
  // ---------------------------------------------------------------------------
  private setupWireStage(config: WireStageConfig, preSolved: boolean): void {
    if (!this.worldContainer) return;

    const wireLayer = this.add.graphics().setDepth(10);
    this.liveWireGraphics = this.add.graphics().setDepth(15);
    this.worldContainer.add([wireLayer, this.liveWireGraphics]);
    this.stageObjects.push(wireLayer, this.liveWireGraphics);

    if (preSolved) {
      for (const w of config.wires) {
        this.connectedWireIds.add(w.id);
      }
    }

    const redrawWires = (): void => {
      wireLayer.clear();
      for (const w of config.wires) {
        const connected = this.connectedWireIds.has(w.id);
        // Guide dashed line
        wireLayer.lineStyle(2, w.colorHex, connected ? 0.95 : 0.3);
        wireLayer.lineBetween(w.fromX, w.fromY, w.toX, w.toY);
        if (connected) {
          wireLayer.lineStyle(6, 0x10b981, 0.7);
          wireLayer.lineBetween(w.fromX, w.fromY, w.toX, w.toY);
        }
      }
    };
    redrawWires();

    interface NodeEntry {
      readonly x: number;
      readonly y: number;
      readonly label: string;
      colorHex: number;
      readonly startWires: WirePairSpec[];
    }
    const nodeMap = new Map<string, NodeEntry>();
    const registerNode = (
      x: number,
      y: number,
      label: string,
      colorHex: number,
      startWire?: WirePairSpec
    ): void => {
      const key = `${String(x)}:${String(y)}`;
      const existing = nodeMap.get(key);
      if (!existing) {
        nodeMap.set(key, {
          x,
          y,
          label,
          colorHex,
          startWires: startWire ? [startWire] : [],
        });
      } else if (startWire) {
        existing.colorHex = colorHex;
        existing.startWires.push(startWire);
      }
    };

    for (const w of config.wires) {
      registerNode(w.fromX, w.fromY, w.fromLabel, w.colorHex, w);
      registerNode(w.toX, w.toY, w.toLabel, 0x10b981);
    }

    for (const entry of nodeMap.values()) {
      const g = this.add.graphics();
      g.fillStyle(0x0f172a, 0.95);
      g.lineStyle(3, entry.colorHex, 0.95);
      g.fillCircle(0, 0, 26);
      g.strokeCircle(0, 0, 26);

      const lbl = this.add
        .text(0, 40, entry.label, {
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#e2e8f0',
        })
        .setOrigin(0.5);

      const node = this.add.container(entry.x, entry.y, [g, lbl]).setDepth(14);
      node.setSize(68, 68);
      if (!preSolved && entry.startWires.length > 0) {
        node.setInteractive({ useHandCursor: true });
        node.on('pointerdown', () => {
          if (this.stageSolvedSent) return;
          const nextWire = entry.startWires.find((w) => !this.connectedWireIds.has(w.id));
          if (!nextWire) return;
          soundFx.playPickup();
          this.draggingWire = nextWire;
        });
      }
      this.worldContainer.add(node);
      this.stageObjects.push(node);
    }

    if (!preSolved) {
      this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
        if (!this.draggingWire || !this.liveWireGraphics) return;
        const local = this.toLocal(pointer.x, pointer.y);
        this.liveWireGraphics.clear();
        this.liveWireGraphics.lineStyle(4, this.draggingWire.colorHex, 0.95);
        this.liveWireGraphics.lineBetween(
          this.draggingWire.fromX,
          this.draggingWire.fromY,
          local.x,
          local.y
        );
      });

      this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
        if (!this.draggingWire) return;
        const w = this.draggingWire;
        this.draggingWire = null;
        this.liveWireGraphics?.clear();

        const local = this.toLocal(pointer.x, pointer.y);
        const dist = Phaser.Math.Distance.Between(local.x, local.y, w.toX, w.toY);
        if (dist <= 62) {
          this.connectedWireIds.add(w.id);
          soundFx.playSnap();
          redrawWires();
          this.emitCelebrationSparks(w.toX, w.toY, 0x10b981);
          if (areAllWiresConnected([...this.connectedWireIds], config.wires)) {
            this.triggerStageSolved();
          }
        }
      });
    }
  }

  // ---------------------------------------------------------------------------
  // TOPIC-SPECIFIC DIORAMA RENDERER (1280x720 logical coordinates)
  // ---------------------------------------------------------------------------
  private drawTopicDiorama(g: Phaser.GameObjects.Graphics, stage: SituationStageSpec): void {
    g.clear();
    const solved = this.activeSubState === 'solved' || this.stageSolvedSent;
    const t = this.elapsedSec;

    // Workshop frame pedestal in background center
    g.fillStyle(0x0b1324, 0.65);
    g.lineStyle(1.5, 0x334155, 0.7);
    g.fillRoundedRect(215, 168, 850, 240, 16);
    g.strokeRoundedRect(215, 168, 850, 240, 16);

    switch (stage.visualTheme) {
      case 'shinkansen_fsw': {
        // Two double-skin aluminum wall plates
        g.fillStyle(0x1e293b, 0.95);
        g.lineStyle(2, solved ? 0x10b981 : 0x7dd3fc, 0.9);
        g.fillRoundedRect(380, 246, 520, 62, 6);
        g.strokeRoundedRect(380, 246, 520, 62, 6);
        g.fillRoundedRect(380, 326, 520, 62, 6);
        g.strokeRoundedRect(380, 326, 520, 62, 6);
        // Weight tag
        const massColor = solved ? 0x10b981 : 0xf43f5e;
        g.lineStyle(2, massColor, 0.85);
        g.strokeRoundedRect(890, 200, 145, 34, 6);
        break;
      }

      case 'shinkansen_nose': {
        // Mountain Tunnel Portal on right
        g.fillStyle(0x1e293b, 0.95);
        g.lineStyle(2.5, solved ? 0x38bdf8 : 0xf43f5e, 0.9);
        g.fillRoundedRect(880, 210, 130, 148, 22);
        g.strokeRoundedRect(880, 210, 130, 148, 22);
        // Tunnel dark mouth
        g.fillStyle(0x020617, 1);
        g.fillRoundedRect(898, 232, 96, 126, 18);

        // Main Shinkansen fuselage body waiting for Kingfisher nose
        g.fillStyle(0xe2e8f0, 0.95);
        g.fillRoundedRect(360, 276, 300, 72, 6);
        g.fillStyle(0x0284c7, 0.95);
        g.fillRect(360, 318, 300, 10);

        // Air pressure wave animation: red boom before snap, smooth cyan streamlines after snap
        for (let i = 0; i < 3; i += 1) {
          const offset = (t * 75 + i * 40) % 120;
          if (solved) {
            g.lineStyle(2, 0x38bdf8, 0.85);
            g.lineBetween(820 - offset, 286 - i * 12, 855 - offset, 282 - i * 12);
          } else {
            g.lineStyle(2.5, 0xf43f5e, 0.85 - offset / 160);
            g.strokeCircle(945, 295, 22 + offset * 0.55);
          }
        }
        break;
      }

      case 'shinkansen_cryo': {
        const speed = this.dialValue || 80;
        const floating = speed >= 150 || solved;
        const hoverY = floating ? -26 + Math.sin(t * 4.5) * 3 : 0;

        // Concrete guideway with figure-eight levitation coils
        g.fillStyle(0x1e293b, 0.95);
        g.fillRoundedRect(340, 344, 600, 32, 6);
        for (let i = 0; i < 6; i += 1) {
          g.lineStyle(2, floating ? 0x38bdf8 : 0x64748b, 0.9);
          g.strokeCircle(410 + i * 92, 360, 9);
        }

        // Levitating SCMaglev pod
        const podY = 264 + hoverY;
        g.fillStyle(0xf1f5f9, 0.95);
        g.lineStyle(2.5, floating ? 0x38bdf8 : 0x94a3b8, 0.95);
        g.fillRoundedRect(410, podY, 440, 66, 16);
        g.strokeRoundedRect(410, podY, 440, 66, 16);
        g.fillStyle(0x06b6d4, floating ? 0.85 : 0.45);
        g.fillRoundedRect(470, podY + 22, 310, 18, 6);

        if (floating) {
          g.lineStyle(2, 0x38bdf8, 0.75);
          for (let i = 0; i < 4; i += 1) {
            g.strokeEllipse(485 + i * 98, 336, 46, 12);
          }
        }
        break;
      }

      case 'shinkansen_lsm': {
        const onCount = Object.values(this.switchStates).filter(Boolean).length;
        const flip = Math.floor(t * (2 + onCount * 3)) % 2 === 0;
        const podShift = solved ? Math.sin(t * 6) * 24 : 0;

        g.fillStyle(0x1e293b, 0.95);
        g.fillRoundedRect(330, 338, 620, 32, 6);
        for (let i = 0; i < 8; i += 1) {
          const isNorth = flip ? i % 2 === 0 : i % 2 !== 0;
          g.fillStyle(onCount > 0 ? (isNorth ? 0xef4444 : 0x0ea5e9) : 0x475569, 0.9);
          g.fillRoundedRect(360 + i * 72, 344, 44, 18, 4);
        }

        g.fillStyle(0xf8fafc, 0.95);
        g.lineStyle(2.5, solved ? 0x10b981 : 0x38bdf8, 0.95);
        g.fillRoundedRect(420 + podShift, 248, 430, 64, 18);
        g.strokeRoundedRect(420 + podShift, 248, 430, 64, 18);
        break;
      }

      case 'birds_freq': {
        const khz = this.dialValue || 1.8;
        // Low-frequency red traffic noise bars
        for (let i = 0; i < 10; i += 1) {
          const barH = 40 + Math.abs(Math.sin(t * 4 + i)) * 55;
          g.fillStyle(0xf43f5e, 0.55);
          g.fillRoundedRect(300 + i * 32, 360 - barH, 20, barH, 4);
        }
        // Songbird frequency arc rising with dialValue
        const songY = Phaser.Math.Linear(340, 210, (khz - 1) / 4.5);
        g.lineStyle(3, khz >= 3.6 ? 0x34d399 : 0xfbbf24, 0.95);
        for (let w = 0; w < 5; w += 1) {
          const r = 18 + w * 14 + ((t * 28) % 14);
          g.strokeCircle(780, songY, r);
        }
        break;
      }

      case 'birds_night': {
        const dayLoud = this.switchStates['day_rush'] ?? true;
        const nightOn = this.switchStates['night_window'] ?? false;
        g.fillStyle(nightOn && !dayLoud ? 0x090d1f : 0x1e3a5f, 0.85);
        g.fillRoundedRect(290, 195, 700, 185, 12);
        // Moon or Sun
        g.fillStyle(nightOn && !dayLoud ? 0xfef08a : 0xf59e0b, 0.95);
        g.fillCircle(910, 240, 24);
        // Clear audio ripple in calm night
        if (nightOn && !dayLoud) {
          g.lineStyle(2.5, 0x34d399, 0.9);
          g.strokeCircle(520, 290, 28 + ((t * 30) % 45));
        }
        break;
      }

      case 'birds_corridor': {
        // Two separated city parks
        g.fillStyle(0x065f46, 0.9);
        g.fillRoundedRect(300, 250, 210, 110, 14);
        g.fillRoundedRect(770, 220, 210, 140, 14);
        // Connecting green path if solved
        if (solved) {
          g.fillStyle(0x10b981, 0.8);
          g.fillRoundedRect(510, 278, 260, 44, 8);
        }
        break;
      }

      case 'solar_island':
      case 'solar_backup': {
        const islandActive =
          stage.visualTheme === 'solar_backup' ||
          ((this.switchStates['island_mode'] ?? false) && !(this.switchStates['central_utility'] ?? true));
        // Hospital & Water Pump silhouettes
        g.fillStyle(islandActive ? 0x064e3b : 0x334155, 0.95);
        g.lineStyle(2, islandActive ? 0x10b981 : 0xf43f5e, 0.9);
        g.fillRoundedRect(410, 230, 190, 135, 10);
        g.strokeRoundedRect(410, 230, 190, 135, 10);
        g.fillRoundedRect(680, 250, 190, 115, 10);
        g.strokeRoundedRect(680, 250, 190, 115, 10);
        // Lit hospital windows when powered
        if (islandActive) {
          g.fillStyle(0xfef08a, 0.95);
          g.fillRect(445, 260, 34, 24);
          g.fillRect(520, 260, 34, 24);
          g.fillRect(720, 280, 34, 24);
          g.fillRect(795, 280, 34, 24);
        }
        break;
      }

      case 'peat_water':
      case 'peat_moss':
      case 'peat_balance': {
        const flooded =
          stage.visualTheme !== 'peat_water' ||
          (!(this.switchStates['north_drain'] ?? true) && !(this.switchStates['east_drain'] ?? true));
        // Subsurface organic peat layer
        g.fillStyle(0x451a03, 0.95);
        g.fillRoundedRect(320, 310, 640, 74, 8);
        // Water saturation layer
        if (flooded || solved) {
          g.fillStyle(0x0284c7, 0.52);
          g.fillRoundedRect(320, 275, 640, 50, 8);
        }
        // Trapped carbon bubbles staying down when anoxic
        for (let i = 0; i < 6; i += 1) {
          const cx = 380 + i * 95;
          const cy = flooded ? 344 : 290 - ((t * 36 + i * 20) % 70);
          g.fillStyle(flooded ? 0x10b981 : 0xf43f5e, 0.85);
          g.fillCircle(cx, cy, 6);
        }
        break;
      }

      default: {
        // Generic schematic nodes & wave pulse for neuro, ann, and custom passages
        g.lineStyle(2, solved ? 0x10b981 : 0x38bdf8, 0.65);
        g.strokeRoundedRect(320, 204, 640, 174, 12);
        const pulse = 18 + Math.sin(t * 3.5) * 5;
        g.lineStyle(2, solved ? 0x10b981 : 0xa78bfa, 0.75);
        g.strokeCircle(640, 290, pulse + 18);
        break;
      }
    }
  }

  private teardown(): void {
    if (this.cleanedUp) return;
    this.cleanedUp = true;

    this.clearStageObjects();
    if (this.unsubStore) {
      this.unsubStore();
      this.unsubStore = null;
    }
    if (this.resizeHandler) {
      this.scale.off('resize', this.resizeHandler);
      this.resizeHandler = null;
    }

    this.heroRig?.destroy();
    this.worldContainer?.destroy(true);
    this.bgGraphics?.destroy();
    for (const m of this.ambientMotes) {
      m.dot.destroy();
    }
    this.ambientMotes = [];
    this.heroRig = null;
    this.worldContainer = null;
    this.bgGraphics = null;
    this.dioramaGfx = null;
    this.bannerBg = null;
    this.bannerText = null;
    this.hintText = null;
    this.currentPlan = null;
    this.currentStage = null;
    this.activeSubState = 'intro';
    this.stageSolvedSent = false;
    useGameStore.getState().setReadingSceneReady(false);
  }
}
