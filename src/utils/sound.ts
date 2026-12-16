class SoundEngine {
  private ctx: AudioContext | null = null;
  private motorOsc: OscillatorNode | null = null;
  private motorGain: GainNode | null = null;
  private rattleOsc: OscillatorNode | null = null;
  private rattleGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private collisionTimer: number | null = null;
  private currentRpm = 1200;
  private currentVibration = 0;
  private enabled = true;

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

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const duration = 0.08;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  /**
   * Synthesize a realistic hollow plastic shell knocking / banging sound
   * for severe vibration (劇烈震動碰撞聲).
   */
  private playCollisionBang(intensity: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const clamped = Math.max(0.4, Math.min(1, intensity));
    const pitchJitter = 0.9 + Math.random() * 0.22;

    // 1. Hollow plastic shell thud (low resonant drop)
    const thudOsc = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thudOsc.type = 'triangle';
    thudOsc.frequency.setValueAtTime(185 * pitchJitter, now);
    thudOsc.frequency.exponentialRampToValueAtTime(52, now + 0.08);

    thudGain.gain.setValueAtTime(0.001, now);
    thudGain.gain.linearRampToValueAtTime(0.32 * clamped, now + 0.004);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    thudOsc.connect(thudGain);
    thudGain.connect(ctx.destination);
    thudOsc.start(now);
    thudOsc.stop(now + 0.12);

    // 2. Crisp plastic-on-plastic clack transient (bandpass noise burst)
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.getNoiseBuffer(ctx);

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(920 * pitchJitter, now);
    bandpass.Q.setValueAtTime(2.8, now);

    const clackGain = ctx.createGain();
    clackGain.gain.setValueAtTime(0.001, now);
    clackGain.gain.linearRampToValueAtTime(0.36 * clamped, now + 0.002);
    clackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    noiseSrc.connect(bandpass);
    bandpass.connect(clackGain);
    clackGain.connect(ctx.destination);
    noiseSrc.start(now);
    noiseSrc.stop(now + 0.055);

    // 3. Mid-range hollow casing knock
    const knockOsc = ctx.createOscillator();
    const knockGain = ctx.createGain();
    knockOsc.type = 'sine';
    knockOsc.frequency.setValueAtTime(430 * pitchJitter, now);
    knockOsc.frequency.exponentialRampToValueAtTime(210, now + 0.035);

    knockGain.gain.setValueAtTime(0.001, now);
    knockGain.gain.linearRampToValueAtTime(0.16 * clamped, now + 0.002);
    knockGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    knockOsc.connect(knockGain);
    knockGain.connect(ctx.destination);
    knockOsc.start(now);
    knockOsc.stop(now + 0.05);
  }

  private scheduleNextCollision() {
    this.stopCollisionLoop();
    if (!this.enabled || !this.motorOsc || this.currentVibration < 68) return;

    const intensity = Math.min(1, 0.55 + ((this.currentVibration - 68) / 32) * 0.45);
    this.playCollisionBang(intensity);

    // Faster bangs at higher RPM & vibration, with slight organic jitter
    const baseMs = Math.max(125, 250 - (this.currentRpm / 1800) * 110);
    const jitter = (Math.random() - 0.5) * 42;
    const delayMs = Math.max(105, baseMs + jitter);

    this.collisionTimer = window.setTimeout(() => {
      this.scheduleNextCollision();
    }, delayMs);
  }

  private stopCollisionLoop() {
    if (this.collisionTimer !== null) {
      window.clearTimeout(this.collisionTimer);
      this.collisionTimer = null;
    }
  }

  public startMotor(rpm: number, vibrationIndex: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.stopMotor();
    this.currentRpm = rpm;
    this.currentVibration = vibrationIndex;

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

    // Gentle rattling hum when vibration is moderate/severe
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

    // Distinct banging collision sound when severely vibrating (劇烈震動 >= 68)
    if (vibrationIndex >= 68) {
      this.collisionTimer = window.setTimeout(() => {
        this.scheduleNextCollision();
      }, 90);
    }
  }

  public updateMotor(rpm: number, vibrationIndex: number) {
    this.currentRpm = rpm;
    this.currentVibration = vibrationIndex;
    if (!this.enabled || !this.ctx || !this.motorOsc) return;
    const now = this.ctx.currentTime;
    this.motorOsc.frequency.setTargetAtTime(55 + (rpm / 1800) * 165, now, 0.08);
    if (this.rattleGain) {
      const target =
        vibrationIndex >= 42 ? Math.min(0.07, ((vibrationIndex - 38) / 100) * 0.08) : 0.0001;
      this.rattleGain.gain.setTargetAtTime(target, now, 0.08);
    }
    if (vibrationIndex >= 68 && this.collisionTimer === null) {
      this.scheduleNextCollision();
    } else if (vibrationIndex < 68 && this.collisionTimer !== null) {
      this.stopCollisionLoop();
    }
  }

  public stopMotor() {
    this.stopCollisionLoop();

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
