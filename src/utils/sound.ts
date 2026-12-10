class SoundEngine {
  private ctx: AudioContext | null = null;
  private motorOsc: OscillatorNode | null = null;
  private motorGain: GainNode | null = null;
  private rattleOsc: OscillatorNode | null = null;
  private rattleGain: GainNode | null = null;
  private enabled = false;

  public setEnabled(val: boolean) {
    this.enabled = val;
    if (!val) {
      this.stopMotor();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public startMotor(rpm: number, vibrationIndex: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.stopMotor();

    const motorOsc = ctx.createOscillator();
    const motorFilter = ctx.createBiquadFilter();
    const motorGain = ctx.createGain();

    motorOsc.type = 'sawtooth';
    motorOsc.frequency.value = 55 + (rpm / 1800) * 165;

    motorFilter.type = 'lowpass';
    motorFilter.frequency.value = 320;

    motorGain.gain.setValueAtTime(0.001, ctx.currentTime);
    motorGain.gain.exponentialRampToValueAtTime(0.055, ctx.currentTime + 0.2);

    motorOsc.connect(motorFilter);
    motorFilter.connect(motorGain);
    motorGain.connect(ctx.destination);
    motorOsc.start();

    this.motorOsc = motorOsc;
    this.motorGain = motorGain;

    // Add gentle rattling buzz when vibration is moderate/severe
    if (vibrationIndex >= 42) {
      const rattleOsc = ctx.createOscillator();
      const rattleGain = ctx.createGain();
      rattleOsc.type = 'triangle';
      rattleOsc.frequency.value = 14 + (vibrationIndex / 100) * 18;
      rattleGain.gain.value = Math.min(0.07, ((vibrationIndex - 38) / 100) * 0.08);
      rattleOsc.connect(rattleGain);
      rattleGain.connect(ctx.destination);
      rattleOsc.start();
      this.rattleOsc = rattleOsc;
      this.rattleGain = rattleGain;
    }
  }

  public updateMotor(rpm: number, vibrationIndex: number) {
    if (!this.enabled || !this.ctx || !this.motorOsc) return;
    const now = this.ctx.currentTime;
    this.motorOsc.frequency.setTargetAtTime(55 + (rpm / 1800) * 165, now, 0.08);
    if (this.rattleGain) {
      const target =
        vibrationIndex >= 42 ? Math.min(0.07, ((vibrationIndex - 38) / 100) * 0.08) : 0.0001;
      this.rattleGain.gain.setTargetAtTime(target, now, 0.08);
    }
  }

  public stopMotor() {
    if (this.motorGain && this.ctx) {
      try {
        this.motorGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.05);
      } catch {
        // ignore
      }
    }
    if (this.motorOsc) {
      try {
        this.motorOsc.stop(this.ctx ? this.ctx.currentTime + 0.12 : 0);
      } catch {
        // ignore
      }
      this.motorOsc = null;
      this.motorGain = null;
    }
    if (this.rattleOsc) {
      try {
        this.rattleOsc.stop(this.ctx ? this.ctx.currentTime + 0.12 : 0);
      } catch {
        // ignore
      }
      this.rattleOsc = null;
      this.rattleGain = null;
    }
  }

  public playCompleteChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99]; // C5 E5 G5
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.08;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.08, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  }
}

export const soundEngine = new SoundEngine();
