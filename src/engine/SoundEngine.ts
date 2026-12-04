/**
 * 100% Procedural Web Audio API Soundscape (0 external audio files).
 * Respects user mute toggle and browser autoplay policies.
 */
class SoundEngineImpl {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(v: boolean) {
    this.enabled = v;
  }

  public isEnabled() {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    durationSec: number,
    delaySec = 0,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Ignore strict autoplay / AudioContext limits
    }
  }

  public playClick() {
    this.playTone(540, 0.07, 0, 'triangle', 0.05);
  }

  public playJump() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.16);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.07, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playTeleport() {
    this.playTone(392, 0.18, 0, 'sine', 0.06);
    this.playTone(587.33, 0.22, 0.06, 'sine', 0.06);
  }

  public playDoorToggle(opening: boolean) {
    if (opening) {
      this.playTone(220, 0.2, 0, 'triangle', 0.055);
      this.playTone(440, 0.24, 0.06, 'sine', 0.05);
    } else {
      this.playTone(360, 0.18, 0, 'triangle', 0.045);
      this.playTone(196, 0.22, 0.06, 'sine', 0.04);
    }
  }

  public playRestoreChord() {
    const notes = [523.25, 659.25, 783.99, 987.77]; // Cmaj7 crystalline arpeggio
    notes.forEach((f, i) => this.playTone(f, 0.36, i * 0.07, 'triangle', 0.065));
  }

  public playCelebration() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => this.playTone(f, 0.55, i * 0.08, 'sine', 0.075));
  }

  public playAlert(positive: boolean) {
    if (positive) {
      this.playTone(587.33, 0.14, 0, 'sine', 0.055);
      this.playTone(880, 0.2, 0.09, 'sine', 0.055);
    } else {
      this.playTone(330, 0.16, 0, 'triangle', 0.055);
      this.playTone(261.63, 0.24, 0.1, 'triangle', 0.055);
    }
  }
}

export const soundEngine = new SoundEngineImpl();
