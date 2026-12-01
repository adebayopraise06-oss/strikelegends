import { PowerUpType, WEAPONS, WeaponId } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.45, this.ctx.currentTime, 0.02);
    }
  }

  public isMuted() {
    return this.muted;
  }

  public unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.002;
      compressor.release.value = 0.15;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.45;
      this.masterGain.connect(compressor);
      compressor.connect(this.ctx.destination);

      // Pre-generate 1.5s white noise buffer for explosions, scattergun, and slide whoosh
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 1.5);
      this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx || !this.masterGain) return null;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playWeaponFire(weapon: WeaponId, pitchJitter = 1) {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const spec = WEAPONS[weapon];
    const slotTone = 0.9 + ((spec.slot % 5) * 0.045);
    const pj = pitchJitter * slotTone;

    if (weapon === 'prism_sniper') {
      // Hyper-sonic rail sniper blast + crystalline harmonic ring
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const chime = ctx.createOscillator();
      const gain = ctx.createGain();
      const chimeGain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1900 * pitchJitter, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.28);

      sub.type = 'sine';
      sub.frequency.setValueAtTime(165, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.34);

      gain.gain.setValueAtTime(0.55, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

      chime.type = 'sine';
      chime.frequency.setValueAtTime(2400 * pitchJitter, now + 0.02);
      chime.frequency.exponentialRampToValueAtTime(1420, now + 0.38);
      chimeGain.gain.setValueAtTime(0.16, now + 0.02);
      chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

      osc.connect(gain);
      sub.connect(gain);
      gain.connect(this.masterGain);
      chime.connect(chimeGain);
      chimeGain.connect(this.masterGain);

      osc.start(now);
      sub.start(now);
      chime.start(now + 0.02);
      osc.stop(now + 0.37);
      sub.stop(now + 0.37);
      chime.stop(now + 0.42);

      this.playNoiseBurst(0.18, 2800, 'bandpass', 0.32);
    } else if (weapon === 'hellfire_shotgun') {
      // Thunderous demonic double-cannon blast + molten hiss
      const sub = ctx.createOscillator();
      const growl = ctx.createOscillator();
      const snap = ctx.createOscillator();
      const gain = ctx.createGain();
      const growlGain = ctx.createGain();

      sub.type = 'sine';
      sub.frequency.setValueAtTime(145 * pitchJitter, now);
      sub.frequency.exponentialRampToValueAtTime(28, now + 0.32);

      growl.type = 'sawtooth';
      growl.frequency.setValueAtTime(240 * pitchJitter, now);
      growl.frequency.exponentialRampToValueAtTime(52, now + 0.24);

      snap.type = 'triangle';
      snap.frequency.setValueAtTime(1450 * pitchJitter, now);
      snap.frequency.exponentialRampToValueAtTime(120, now + 0.12);

      gain.gain.setValueAtTime(0.6, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      growlGain.gain.setValueAtTime(0.28, now);
      growlGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

      sub.connect(gain);
      snap.connect(gain);
      gain.connect(this.masterGain);
      growl.connect(growlGain);
      growlGain.connect(this.masterGain);

      sub.start(now);
      growl.start(now);
      snap.start(now);
      sub.stop(now + 0.35);
      growl.stop(now + 0.27);
      snap.stop(now + 0.14);

      this.playNoiseBurst(0.22, 1350, 'lowpass', 0.48);
    } else if (weapon === 'abyssal_rifle') {
      // Pressurized hydro-turbine rifle blast with liquid cavitation resonance
      const osc = ctx.createOscillator();
      const hydro = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(980 * pj, now);
      osc.frequency.exponentialRampToValueAtTime(165, now + 0.13);

      hydro.type = 'sine';
      hydro.frequency.setValueAtTime(240 * pj, now);
      hydro.frequency.exponentialRampToValueAtTime(58, now + 0.16);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.14);
      filter.Q.value = 2.6;

      gain.gain.setValueAtTime(0.42, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

      osc.connect(filter);
      filter.connect(gain);
      hydro.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      hydro.start(now);
      osc.stop(now + 0.18);
      hydro.stop(now + 0.18);

      this.playNoiseBurst(0.09, 2600, 'bandpass', 0.22);
    } else if (spec.weaponClass === 'SMG') {
      // Punchy rapid plasma-kinetic burst
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520 * pj, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.075);

      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1600, now);
      filter.Q.value = 1.4;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.085);

      this.playNoiseBurst(0.045, 2400, 'highpass', 0.14);
    } else if (spec.weaponClass === 'Rifle') {
      // High-energy rifle crack
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1350 * pj, now);
      osc.frequency.exponentialRampToValueAtTime(165, now + 0.14);

      sub.type = 'sine';
      sub.frequency.setValueAtTime(220, now);
      sub.frequency.exponentialRampToValueAtTime(55, now + 0.13);

      gain.gain.setValueAtTime(0.38, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      osc.connect(gain);
      sub.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      sub.start(now);
      osc.stop(now + 0.17);
      sub.stop(now + 0.17);

      this.playNoiseBurst(0.08, 3000, 'bandpass', 0.16);
    } else if (spec.weaponClass === 'Sniper') {
      // Heavy supersonic bolt/gauss sniper crack
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1550 * pj, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.24);

      sub.type = 'sine';
      sub.frequency.setValueAtTime(190, now);
      sub.frequency.exponentialRampToValueAtTime(38, now + 0.26);

      gain.gain.setValueAtTime(0.48, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(gain);
      sub.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      sub.start(now);
      osc.stop(now + 0.29);
      sub.stop(now + 0.29);

      this.playNoiseBurst(0.16, 2200, 'bandpass', 0.28);
    } else if (spec.weaponClass === 'Launcher') {
      // Heavy plasma tube launch thump
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(210 * pj, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.24);
      gain.gain.setValueAtTime(0.55, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.27);

      this.playNoiseBurst(0.16, 700, 'lowpass', 0.28);
    } else {
      // Wide crisp kinetic shotgun crack
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(170 * pj, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.14);
      gain.gain.setValueAtTime(0.36, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.16);

      this.playNoiseBurst(0.15, 1600, 'lowpass', 0.42);
    }
  }

  public playExplosion(distance = 0) {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const attenuation = Math.max(0.12, 1 - distance / 55);
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const gain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.42);
    gain.gain.setValueAtTime(0.65 * attenuation, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    sub.connect(gain);
    gain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.46);

    this.playNoiseBurst(0.38, 650, 'lowpass', 0.48 * attenuation);
  }

  public playHitmarker(headshot: boolean) {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(headshot ? 1750 : 1080, now);
    osc.frequency.exponentialRampToValueAtTime(headshot ? 2350 : 720, now + 0.045);

    gain.gain.setValueAtTime(headshot ? 0.34 : 0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);

    if (headshot) {
      // Crisp double-ping on headshot
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(2600, now + 0.03);
      gain2.gain.setValueAtTime(0.25, now + 0.03);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc2.connect(gain2);
      gain2.connect(this.masterGain);
      osc2.start(now + 0.03);
      osc2.stop(now + 0.12);
    }
  }

  public playKillConfirm(streak: number) {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const baseFreq = 520 + Math.min(streak, 5) * 85;

    [1, 1.25, 1.5].forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(baseFreq * ratio, t);
      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playSlide() {
    this.playNoiseBurst(0.28, 1200, 'bandpass', 0.22);
  }

  public playJump(isJumpPad = false) {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isJumpPad ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(isJumpPad ? 260 : 160, now);
    osc.frequency.exponentialRampToValueAtTime(isJumpPad ? 880 : 340, now + (isJumpPad ? 0.22 : 0.1));
    gain.gain.setValueAtTime(isJumpPad ? 0.28 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isJumpPad ? 0.24 : 0.11));
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playDoubleJump() {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.11);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);

    this.playNoiseBurst(0.09, 1800, 'highpass', 0.14);
  }

  public playWallAttach() {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(410, now + 0.06);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playLobbyCue(filled = false) {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(filled ? 587.33 : 440, now);
    if (filled) {
      osc.frequency.setValueAtTime(783.99, now + 0.06);
    }
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playAdminUnlock() {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playFootstep(sprint: boolean) {
    this.playNoiseBurst(0.035, sprint ? 540 : 420, 'lowpass', sprint ? 0.11 : 0.07);
  }

  public playWeaponSwitch() {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.045);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playReload(complete = false) {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(complete ? 880 : 340, now);
    osc.frequency.exponentialRampToValueAtTime(complete ? 1240 : 220, now + 0.05);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playPowerUp(type: PowerUpType) {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const notes =
      type === 'overdrive'
        ? [440, 554, 659, 880]
        : type === 'precision'
          ? [523, 659, 784, 1046]
          : type === 'aegis'
            ? [392, 493, 587, 784]
            : type === 'blink'
              ? [660, 880, 1175, 1480]
              : type === 'shockwave'
                ? [196, 294, 392, 587]
                : [587, 740, 880, 1175];
    const oscType: OscillatorType =
      type === 'shockwave' ? 'sawtooth' : type === 'blink' ? 'sine' : 'triangle';
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = oscType;
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(type === 'shockwave' ? 0.16 : 0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playDamageTaken() {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.12);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playObjectivePulse(friendly: boolean) {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(friendly ? 660 : 310, now);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playMatchEnd(victory: boolean) {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const notes = victory ? [523.25, 659.25, 783.99, 1046.5] : [392, 349.23, 311.13];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.11;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  private playNoiseBurst(
    duration: number,
    frequency: number,
    filterType: BiquadFilterType,
    volume: number
  ) {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(frequency, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }
}

export const soundEngine = new SoundEngine();
