import * as Phaser from 'phaser';
import type { TopicContextId } from '../topicContext.js';

export interface TopicStageVisualState {
  readonly contextId: TopicContextId;
  readonly stageIndex: number;
  readonly phaseIndex?: number;
  readonly paramValue: number;
  readonly elapsedSec: number;
  readonly pulseBoost: number;
}

/**
 * Renders an interactive, topic-specific Phaser stage directly inside ArenaScene
 * beneath/beside the Hero so the player's avatar physically interacts with the subject's mechanism.
 */
export class TopicStageRenderer {
  private readonly container: Phaser.GameObjects.Container;
  private readonly gfx: Phaser.GameObjects.Graphics;
  private readonly statusText: Phaser.GameObjects.Text;
  private readonly hotspotLabel: Phaser.GameObjects.Text;
  private readonly hitZone: Phaser.GameObjects.Zone;
  private pulseWaveProgress = 0;
  private stageOriginX = 540;
  private stageOriginY = 410;
  private destroyed = false;

  public constructor(scene: Phaser.Scene, onInteract: () => void) {
    this.gfx = scene.add.graphics();

    this.statusText = scene.add
      .text(0, -90, '', {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#bae6fd',
        backgroundColor: '#020617cc',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5);

    this.hotspotLabel = scene.add
      .text(0, 42, '[Click / E] Kích hoạt', {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fde68a',
        backgroundColor: '#0f172ae0',
        padding: { x: 7, y: 3 },
      })
      .setOrigin(0.5);

    this.hitZone = scene.add.zone(0, -10, 290, 108).setInteractive({ useHandCursor: true });
    this.hitZone.on('pointerdown', () => {
      onInteract();
    });

    this.container = scene
      .add.container(this.stageOriginX, this.stageOriginY, [
        this.gfx,
        this.statusText,
        this.hotspotLabel,
        this.hitZone,
      ])
      .setDepth(2);
  }

  public setPosition(x: number, y: number): void {
    this.stageOriginX = x;
    this.stageOriginY = y;
    this.container.setPosition(x, y);
  }

  public getAnchorPoint(): { readonly x: number; readonly y: number } {
    return { x: this.stageOriginX + 24, y: this.stageOriginY - 18 };
  }

  public getHeroLevitationOffset(state: TopicStageVisualState): number {
    if (
      state.contextId === 'shinkansen_maglev' &&
      state.stageIndex === 1 &&
      state.paramValue >= 150
    ) {
      return -12 + Math.sin(state.elapsedSec * 4.5) * 3;
    }
    return 0;
  }

  public triggerPulse(): void {
    this.pulseWaveProgress = 1;
  }

  public update(state: TopicStageVisualState, dtSec: number): void {
    if (this.destroyed) return;
    if (this.pulseWaveProgress > 0) {
      this.pulseWaveProgress = Math.max(0, this.pulseWaveProgress - dtSec * 1.4);
    }

    const g = this.gfx;
    g.clear();

    switch (state.contextId) {
      case 'shinkansen_maglev':
        this.drawShinkansenRig(g, state);
        break;
      case 'urban_ecology':
        this.drawUrbanEcologyRig(g, state);
        break;
      case 'cognitive_neuro':
        this.drawCognitiveNeuroRig(g, state);
        break;
      case 'energy_climate':
        this.drawEnergyClimateRig(g, state);
        break;
      case 'architecture_archive':
        this.drawArchiveCompassRig(g, state);
        break;
      case 'marine_microplastics':
        this.drawMarineMicroplasticsRig(g, state);
        break;
      case 'laser_interferometry':
        this.drawLaserInterferometryRig(g, state);
        break;
      case 'general_academic':
        this.drawAcademicNexusRig(g, state);
        break;
    }
  }

  private drawShinkansenRig(g: Phaser.GameObjects.Graphics, state: TopicStageVisualState): void {
    const isMaglev = state.stageIndex === 1;
    const phaseIdx = state.phaseIndex ?? (isMaglev ? 2 : 0);
    const speed = state.paramValue;
    const levitating = isMaglev && speed >= 150;
    const hoverY = levitating ? -14 + Math.sin(state.elapsedSec * 4.2) * 3 : 0;

    // Guideway / Track base
    g.fillStyle(0x0f172a, 0.92);
    g.lineStyle(1.5, isMaglev ? 0x38bdf8 : 0x64748b, 0.85);
    g.fillRoundedRect(-140, 8, 280, 16, 4);
    g.strokeRoundedRect(-140, 8, 280, 16, 4);

    if (!isMaglev) {
      // Stage 1: Phase 0 (FSW Aluminum Extrusion Body) & Phase 1 (15m Kingfisher Aerodynamic Nose + Tunnel Wave)
      const chassisY = -28;
      const highlightFsw = phaseIdx === 0;
      const highlightNose = phaseIdx === 1;

      // Tunnel arch on right side
      g.lineStyle(highlightNose ? 2.2 : 1.4, highlightNose ? 0x38bdf8 : 0x94a3b8, highlightNose ? 0.85 : 0.4);
      g.strokeRoundedRect(92, -46, 52, 54, 8);

      // Train fuselage + Kingfisher duck-bill nose pointing right
      g.fillStyle(0x1e293b, 0.95);
      g.lineStyle(2, highlightNose ? 0x38bdf8 : 0x7dd3fc, 0.95);
      g.beginPath();
      g.moveTo(-110, chassisY);
      g.lineTo(35, chassisY);
      g.lineTo(96, chassisY + 24);
      g.lineTo(106, chassisY + 32);
      g.lineTo(-110, chassisY + 32);
      g.closePath();
      g.fillPath();
      g.strokePath();

      // Blue stripe
      g.fillStyle(0x0ea5e9, 0.9);
      g.fillRect(-108, chassisY + 21, 198, 4);

      // Double-skin Aluminum FSW weld zone
      const weldGlow = (highlightFsw ? 0.65 : 0.3) + this.pulseWaveProgress * 0.55;
      g.fillStyle(0xfbbf24, Math.min(0.95, weldGlow * 0.55));
      g.lineStyle(highlightFsw ? 2.2 : 1.3, 0xfbbf24, 0.95);
      g.fillRoundedRect(-74, chassisY + 5, 86, 13, 3);
      g.strokeRoundedRect(-74, chassisY + 5, 86, 13, 3);

      // Airflow deflection streamlines arcing over the Kingfisher nose
      const flowSpeed = 40 + (speed / 500) * 90;
      g.lineStyle(highlightNose ? 2.2 : 1.5, highlightNose ? 0x38bdf8 : 0x7dd3fc, highlightNose ? 0.95 : 0.65);
      for (let i = 0; i < 3; i++) {
        const offset = (state.elapsedSec * flowSpeed + i * 28) % 90;
        const ax = 112 - offset;
        const ay = chassisY + 18 - offset * 0.25 - i * 8;
        g.lineBetween(ax, ay, ax - 18, ay - 3);
      }

      this.statusText.setText(
        highlightFsw
          ? `MẢNG 1 · HÀN FSW NHÔM 2 LỚP (-30% MASS) · ${String(Math.round(speed))} km/h`
          : `MẢNG 2 · MŨI CHIM BÓI CÁ 15m (-40% BOOM) · ${String(Math.round(speed))} km/h`
      );
      this.hotspotLabel.setText(
        highlightFsw ? '[Click / E] Thử mối hàn FSW' : '[Click / E] Xé sóng áp suất Hầm'
      );
      return;
    }

    // Stage 2: Phase 2 (SCMaglev -269°C Liquid He Lift) & Phase 3 (LSM Alternating N/S Propulsion)
    const isLsmPhase = phaseIdx >= 3;
    const coilRate = Math.max(1.2, (speed / 500) * 8);
    const flip = Math.floor(state.elapsedSec * coilRate) % 2 === 0;

    for (let i = 0; i < 6; i++) {
      const cx = -114 + i * 44;
      const isNorth = flip ? i % 2 === 0 : i % 2 !== 0;
      g.fillStyle(isNorth ? 0xb91c1c : 0x0369a1, isLsmPhase ? 1 : 0.78);
      g.fillRoundedRect(cx, 11, 28, 10, 2);
    }

    // Levitation flux arcs
    if (levitating) {
      const pulseAlpha = 0.45 + 0.45 * Math.abs(Math.sin(state.elapsedSec * 5));
      g.lineStyle(2, 0x38bdf8, pulseAlpha);
      for (let i = 0; i < 4; i++) {
        const arcX = -82 + i * 52;
        g.strokeEllipse(arcX, 4, 24, 10);
      }
    }

    // Levitating Maglev pod
    const podY = -28 + hoverY;
    g.fillStyle(0x0f172a, 0.96);
    g.lineStyle(2, levitating ? 0x38bdf8 : 0x94a3b8, 0.95);
    g.beginPath();
    g.moveTo(-108, podY);
    g.lineTo(38, podY);
    g.lineTo(104, podY + 26);
    g.lineTo(-108, podY + 26);
    g.closePath();
    g.fillPath();
    g.strokePath();

    // Superconducting cryostat core (-269°C)
    g.fillStyle(0x06b6d4, (isLsmPhase ? 0.35 : 0.55) + this.pulseWaveProgress * 0.45);
    g.fillRoundedRect(-64, podY + 6, 92, 10, 3);

    // Traveling magnetic wave pulse on trigger
    if (this.pulseWaveProgress > 0) {
      const waveX = -110 + (1 - this.pulseWaveProgress) * 240;
      g.fillStyle(0xfbbf24, this.pulseWaveProgress * 0.85);
      g.fillCircle(waveX, 14, 7);
    }

    this.statusText.setText(
      isLsmPhase
        ? `MẢNG 4 · ĐẨY TUYẾN TÍNH LSM N–S · ${String(Math.round(speed))} km/h`
        : levitating
          ? `MẢNG 3 · SIÊU DẪN -269°C · NÂNG 10cm · ${String(Math.round(speed))} km/h`
          : `MẢNG 3 · TĂNG TỐC <150 km/h (${String(Math.round(speed))} km/h)`
    );
    this.hotspotLabel.setText(
      isLsmPhase ? '[Click / E] Đảo cực Đẩy LSM' : '[Click / E] Nạp Heli -269°C Nâng nổi'
    );
  }

  private drawUrbanEcologyRig(g: Phaser.GameObjects.Graphics, state: TopicStageVisualState): void {
    const db = state.paramValue;
    g.fillStyle(0x064e3b, 0.72);
    g.lineStyle(1.5, 0x10b981, 0.85);
    g.fillRoundedRect(-130, 4, 260, 18, 8);
    g.strokeRoundedRect(-130, 4, 260, 18, 8);

    // Canopy nodes
    for (let i = 0; i < 4; i++) {
      const cx = -90 + i * 60;
      const r = 14 + this.pulseWaveProgress * 4;
      g.fillStyle(0x10b981, 0.35);
      g.fillCircle(cx, -8, r);
      g.lineStyle(1.5, 0x34d399, 0.9);
      g.strokeCircle(cx, -8, r);
    }

    // Acoustic wave ring
    const waveR = 16 + ((state.elapsedSec * 28) % 34);
    g.lineStyle(1.5, db >= 75 ? 0xf59e0b : 0x38bdf8, Math.max(0.15, 1 - waveR / 55));
    g.strokeCircle(0, -24, waveR);

    this.statusText.setText(`HÀNH LANG XANH · ${String(Math.round(db))} dB`);
    this.hotspotLabel.setText('[Click / E] Kết nối Vòm Cây & Sóng Âm');
  }

  private drawCognitiveNeuroRig(g: Phaser.GameObjects.Graphics, state: TopicStageVisualState): void {
    const load = state.paramValue;
    const activeNode = Math.floor(state.elapsedSec * 2.2) % 4;
    const nodes = [
      { x: -96, y: -12 },
      { x: -32, y: -32 },
      { x: 32, y: -4 },
      { x: 96, y: -24 },
    ];

    g.lineStyle(1.8, 0xa78bfa, 0.7);
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      if (a && b) {
        g.lineBetween(a.x, a.y, b.x, b.y);
      }
    }

    nodes.forEach((n, idx) => {
      const lit = idx === activeNode || this.pulseWaveProgress > 0.2;
      g.fillStyle(lit ? 0x8b5cf6 : 0x1e293b, 0.92);
      g.lineStyle(2, lit ? 0x38bdf8 : 0xa78bfa, 0.9);
      g.fillCircle(n.x, n.y, lit ? 13 : 10);
      g.strokeCircle(n.x, n.y, lit ? 13 : 10);
    });

    this.statusText.setText(`SYNAPSE STDP · TẢI N-BACK ${String(Math.round(load))}%`);
    this.hotspotLabel.setText('[Click / E] Kích xung Synapse');
  }

  private drawEnergyClimateRig(g: Phaser.GameObjects.Graphics, state: TopicStageVisualState): void {
    const pct = Math.max(0.1, Math.min(1, state.paramValue / 100));
    g.fillStyle(0x0f172a, 0.9);
    g.lineStyle(1.5, 0x10b981, 0.85);
    g.fillRoundedRect(-115, -24, 96, 36, 5);
    g.strokeRoundedRect(-115, -24, 96, 36, 5);

    // Battery reserve bars
    const activeBars = Math.max(1, Math.round(pct * 4));
    for (let i = 0; i < 4; i++) {
      g.fillStyle(i < activeBars ? 0x10b981 : 0x1e293b, 0.95);
      g.fillRoundedRect(14 + i * 24, -20, 18, 28, 3);
    }

    if (this.pulseWaveProgress > 0) {
      g.lineStyle(2.5, 0xfbbf24, this.pulseWaveProgress);
      g.lineBetween(-18, -6, 14, -6);
    }

    this.statusText.setText(`MICROGRID & PIN LFP · ${String(Math.round(state.paramValue))}%`);
    this.hotspotLabel.setText('[Click / E] Nạp Tụ Năng lượng');
  }

  private drawArchiveCompassRig(g: Phaser.GameObjects.Graphics, state: TopicStageVisualState): void {
    const rad = Phaser.Math.DegToRad(state.paramValue - 90);
    g.lineStyle(2, 0x38bdf8, 0.8);
    g.strokeCircle(0, -14, 34);
    g.fillStyle(0x0f172a, 0.82);
    g.fillCircle(0, -14, 32);

    const tipX = Math.cos(rad) * 26;
    const tipY = -14 + Math.sin(rad) * 26;
    g.lineStyle(3, 0xfbbf24, 0.95);
    g.lineBetween(0, -14, tipX, tipY);
    g.fillStyle(0xfbbf24, 1);
    g.fillCircle(tipX, tipY, 4);

    this.statusText.setText(`LA BÀN BẢO TỒN · ${String(Math.round(state.paramValue))}°`);
    this.hotspotLabel.setText('[Click / E] Quét Tọa độ Bản đồ');
  }

  private drawMarineMicroplasticsRig(g: Phaser.GameObjects.Graphics, state: TopicStageVisualState): void {
    const knots = Math.max(1, Math.min(6, state.paramValue));
    const phaseIdx = state.phaseIndex ?? 0;

    // Estuarine surface water band
    g.fillStyle(0x083344, 0.85);
    g.lineStyle(1.5, 0x06b6d4, 0.85);
    g.fillRoundedRect(-135, -34, 270, 56, 8);
    g.strokeRoundedRect(-135, -34, 270, 56, 8);

    // Manta neuston trawl net frame
    g.fillStyle(0x0f172a, 0.92);
    g.lineStyle(2, phaseIdx === 0 ? 0xfbbf24 : 0x38bdf8, 0.95);
    g.beginPath();
    g.moveTo(-105, -20);
    g.lineTo(-32, -12);
    g.lineTo(-32, 8);
    g.lineTo(-105, 16);
    g.closePath();
    g.fillPath();
    g.strokePath();

    // Floating <5mm microplastic / HDPE polymer fragments drifting into net
    for (let i = 0; i < 6; i++) {
      const drift = ((state.elapsedSec * (18 + knots * 8) + i * 32) % 145);
      const px = 115 - drift;
      const py = -16 + ((i * 11) % 24) + Math.sin(state.elapsedSec * 3 + i) * 2;
      const isHdpe = i % 2 === 0 || phaseIdx === 1;
      g.fillStyle(isHdpe ? 0xf59e0b : 0x22d3ee, 0.95);
      g.fillCircle(px, py, isHdpe ? 3.5 : 2.5);
    }

    if (this.pulseWaveProgress > 0) {
      g.lineStyle(2, 0xfbbf24, this.pulseWaveProgress);
      g.strokeRoundedRect(-108, -22, 80, 40, 4);
    }

    this.statusText.setText(
      phaseIdx === 0
        ? `MẢNG 1 · LƯỚI MANTA NEUSTON (<5mm) · ${String(Math.round(knots))} knots`
        : `MẢNG 2 · ĐỊNH DANH HDPE (>60%) · ${String(Math.round(knots))} knots`
    );
    this.hotspotLabel.setText(
      phaseIdx === 0 ? '[Click / E] Rà Lưới Manta' : '[Click / E] Quét Phổ Polymer HDPE'
    );
  }

  private drawLaserInterferometryRig(g: Phaser.GameObjects.Graphics, state: TopicStageVisualState): void {
    const db = Math.max(0, Math.min(15, state.paramValue));
    const phaseIdx = state.phaseIndex ?? 0;

    // Cryogenic vacuum chamber
    g.fillStyle(0x090d1f, 0.92);
    g.lineStyle(1.5, 0x818cf8, 0.85);
    g.fillRoundedRect(-135, -36, 270, 60, 8);
    g.strokeRoundedRect(-135, -36, 270, 60, 8);

    // Left & right cryogenic sapphire mirrors
    g.fillStyle(0x38bdf8, 0.45);
    g.lineStyle(2, phaseIdx === 0 ? 0xfbbf24 : 0x22d3ee, 0.95);
    g.fillRoundedRect(-108, -22, 14, 34, 3);
    g.strokeRoundedRect(-108, -22, 14, 34, 3);
    g.fillRoundedRect(94, -22, 14, 34, 3);
    g.strokeRoundedRect(94, -22, 14, 34, 3);

    // Squeezed-light beam oscillating between mirrors
    const beamAlpha = 0.65 + 0.3 * Math.abs(Math.sin(state.elapsedSec * 5)) + this.pulseWaveProgress * 0.3;
    g.lineStyle(phaseIdx === 1 ? 3 : 2, phaseIdx === 1 ? 0x22d3ee : 0x818cf8, Math.min(1, beamAlpha));
    g.lineBetween(-94, -5, 94, -5);

    // Central beam splitter diamond
    g.lineStyle(2, 0xfbbf24, 0.9);
    g.strokeCircle(0, -5, 11 + this.pulseWaveProgress * 5);

    this.statusText.setText(
      phaseIdx === 0
        ? `MẢNG 1 · TREO GƯƠNG SAPPHIRE LẠNH SÂU · -${String(Math.round(db))} dB`
        : `MẢNG 2 · ÁNH SÁNG NÉN SQUEEZED-LIGHT · 10⁻²¹ STRAIN`
    );
    this.hotspotLabel.setText(
      phaseIdx === 0 ? '[Click / E] Hạ nhiệt Gương Sapphire' : '[Click / E] Bơm Ánh sáng Nén'
    );
  }

  private drawAcademicNexusRig(g: Phaser.GameObjects.Graphics, state: TopicStageVisualState): void {
    const active = Math.floor(state.elapsedSec * 1.4) % 3;
    g.lineStyle(1.5, 0x38bdf8, 0.65);
    g.lineBetween(-86, -14, 86, -14);
    for (let i = 0; i < 3; i++) {
      const cx = -86 + i * 86;
      const isLit = active === i || this.pulseWaveProgress > 0.2;
      g.fillStyle(isLit ? 0x0ea5e9 : 0x1e293b, 0.9);
      g.lineStyle(2, isLit ? 0xfbbf24 : 0x38bdf8, 0.9);
      g.fillCircle(cx, -14, isLit ? 14 : 11);
      g.strokeCircle(cx, -14, isLit ? 14 : 11);
    }

    this.statusText.setText(`EVIDENCE NEXUS · ĐỘ PHỦ ${String(Math.round(state.paramValue))}%`);
    this.hotspotLabel.setText('[Click / E] Khóa Luận điểm');
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.hitZone.removeAllListeners();
    this.container.destroy(true);
  }
}
