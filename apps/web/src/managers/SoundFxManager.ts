/**
 * Lightweight Web Audio API procedural sound effects synthesizer.
 * Requires zero external audio assets and gracefully no-ops when AudioContext is unavailable.
 */
class SoundFxManager {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playCast(): void {
    if (this.muted) return;
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone(520 * jitter, 880 * jitter, 0.12, 'triangle', 0.08);
  }

  public playHit(): void {
    if (this.muted) return;
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone(320 * jitter, 140 * jitter, 0.14, 'sawtooth', 0.09);
  }

  public playHurt(): void {
    if (this.muted) return;
    this.playTone(180, 75, 0.22, 'square', 0.09);
  }

  public playComboHit(comboCount: number): void {
    if (this.muted) return;
    const step = Math.min(6, Math.max(0, comboCount - 1));
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
    const freq = scale[step] ?? 523.25;
    this.playTone(freq, freq * 1.25, 0.14, 'triangle', 0.085);
  }

  public playSimTrigger(): void {
    if (this.muted) return;
    this.playTone(280, 560, 0.11, 'sine', 0.065);
    this.playTone(640, 880, 0.09, 'triangle', 0.05, 0.05);
  }

  public playVictory(): void {
    if (this.muted) return;
    this.playTone(523.25, 523.25, 0.1, 'triangle', 0.08, 0);
    this.playTone(659.25, 659.25, 0.1, 'triangle', 0.08, 0.09);
    this.playTone(783.99, 1046.5, 0.24, 'triangle', 0.09, 0.18);
  }

  public playDefeat(): void {
    if (this.muted) return;
    this.playTone(260, 210, 0.14, 'sawtooth', 0.07, 0);
    this.playTone(190, 120, 0.28, 'sawtooth', 0.08, 0.14);
  }

  public playPickup(): void {
    if (this.muted) return;
    this.playTone(380, 520, 0.06, 'triangle', 0.055);
  }

  public playSnap(): void {
    if (this.muted) return;
    this.playTone(480, 740, 0.08, 'triangle', 0.08);
    this.playTone(920, 1120, 0.07, 'sine', 0.055, 0.04);
  }

  public playWeldTick(): void {
    if (this.muted) return;
    const jitter = 0.88 + Math.random() * 0.24;
    this.playTone(260 * jitter, 420 * jitter, 0.04, 'sawtooth', 0.03);
  }

  public playStageClear(): void {
    if (this.muted) return;
    this.playTone(587.33, 587.33, 0.09, 'triangle', 0.07, 0);
    this.playTone(880, 1046.5, 0.18, 'triangle', 0.08, 0.08);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx && this.ctx.state === 'closed') {
      this.ctx = null;
    }
    const AudioCtx: typeof AudioContext | undefined =
      typeof window.AudioContext === 'function'
        ? window.AudioContext
        : (window as unknown as { readonly webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
    if (typeof AudioCtx !== 'function') return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx.state === 'closed' ? null : this.ctx;
  }

  private playTone(
    startFreq: number,
    endFreq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state === 'closed') return;

    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);

      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Ignore Web Audio state errors if browser closes audio output
    }
  }
}

export const soundFx = new SoundFxManager();
