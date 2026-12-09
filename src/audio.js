// Procedural Web Audio API sound effects for Cyclotron Catoptric

class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureCtx() {
    if (this.muted || typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq, endFreq, duration, type = "sine", gainVal = 0.08) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playFrictionShift(zeroFriction) {
    if (zeroFriction) {
      this.playTone(250, 620, 0.16, "triangle", 0.09);
    } else {
      this.playTone(460, 175, 0.14, "sawtooth", 0.07);
    }
  }

  playSelect() {
    this.playTone(540, 700, 0.06, "sine", 0.045);
  }

  playDecayPulse() {
    this.playTone(170, 92, 0.19, "sine", 0.055);
  }

  playReceiverLock() {
    this.playTone(523.25, 783.99, 0.24, "triangle", 0.09);
  }

  playWin() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, f * 1.02, 0.28, "triangle", 0.08), idx * 75);
    });
  }

  playLose() {
    [220, 165, 115].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, f * 0.9, 0.25, "sawtooth", 0.065), idx * 95);
    });
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}

export const sound = new SoundFX();
