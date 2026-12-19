import { CallType, Stance } from '../types/game';

/**
 * 100% procedural Web Audio synthesizer for offline wilderness ambience,
 * rifle ballistics, footsteps, and multi-formant realistic game calls.
 */
export class WildernessAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private initialized = false;
  private lastFootstepTime = 0;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(enabled ? 0.85 : 0, this.ctx.currentTime, 0.05);
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.85 : 0;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createPinkNoiseBuffer(this.ctx, 3);
      this.startAmbientWind();
      this.initialized = true;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private startAmbientWind(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 280;
    this.windFilter.Q.value = 1.4;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.14;

    src.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    src.start();
  }

  public updateWind(windSpeedMs: number): void {
    if (!this.initialized || !this.ctx || !this.windGain || !this.windFilter) return;
    const norm = Math.min(1, Math.max(0.1, windSpeedMs / 10));
    const t = this.ctx.currentTime;
    this.windGain.gain.setTargetAtTime(0.06 + norm * 0.2, t, 0.4);
    this.windFilter.frequency.setTargetAtTime(200 + norm * 300, t, 0.4);
  }

  public playFootstep(stance: Stance, speedRatio: number): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = performance.now();
    const interval =
      stance === 'prone' ? 620 : stance === 'crouch' ? 500 : speedRatio > 0.78 ? 310 : 440;
    if (now - this.lastFootstepTime < interval) return;
    this.lastFootstepTime = now;

    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = stance === 'prone' ? 650 : 950 + Math.random() * 350;
    filter.Q.value = 1.1;

    const gain = this.ctx.createGain();
    const vol =
      (stance === 'prone' ? 0.04 : stance === 'crouch' ? 0.08 : 0.15) *
      Math.max(0.35, speedRatio);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0005, t + 0.11);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(t, Math.random() * 1.5, 0.14);
  }

  public playRifleShot(): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;

    const crack = this.ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const crackFilter = this.ctx.createBiquadFilter();
    crackFilter.type = 'highpass';
    crackFilter.frequency.value = 420;
    const crackGain = this.ctx.createGain();
    crackGain.gain.setValueAtTime(0.95, t);
    crackGain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    crack.connect(crackFilter);
    crackFilter.connect(crackGain);
    crackGain.connect(this.masterGain);
    crack.start(t, 0, 0.42);

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.22);
    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.8, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.26);

    [0.24, 0.52].forEach((delay, idx) => {
      if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
      const echo = this.ctx.createBufferSource();
      echo.buffer = this.noiseBuffer;
      const echoFilter = this.ctx.createBiquadFilter();
      echoFilter.type = 'lowpass';
      echoFilter.frequency.value = idx === 0 ? 780 : 460;
      const echoGain = this.ctx.createGain();
      echoGain.gain.setValueAtTime(0.001, t + delay);
      echoGain.gain.linearRampToValueAtTime(idx === 0 ? 0.26 : 0.14, t + delay + 0.04);
      echoGain.gain.exponentialRampToValueAtTime(0.0005, t + delay + 0.7);
      echo.connect(echoFilter);
      echoFilter.connect(echoGain);
      echoGain.connect(this.masterGain);
      echo.start(t + delay, 0.2, 0.75);
    });
  }

  public playBoltCycle(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    [0, 0.14].forEach((offset, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(i === 0 ? 1150 : 1480, t + offset);
      osc.frequency.exponentialRampToValueAtTime(420, t + offset + 0.045);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.09, t + offset);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + offset + 0.055);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t + offset);
      osc.stop(t + offset + 0.06);
    });
  }

  public playMeleeSlash(connected: boolean, category: 'knife' | 'dagger' | 'saber'): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const dur = category === 'saber' ? 0.22 : category === 'dagger' ? 0.16 : 0.14;
    const startFreq = category === 'knife' ? 1900 : category === 'dagger' ? 1550 : 1080;

    // Air-cut whoosh
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(startFreq, t);
    bp.frequency.exponentialRampToValueAtTime(320, t + dur);
    bp.Q.value = 1.9;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.32, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    src.start(t, Math.random() * 1.2, dur + 0.03);

    if (connected) {
      // Crisp blade hit bite + low thud
      const hitAt = t + 0.045;
      const thud = this.ctx.createOscillator();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(145, hitAt);
      thud.frequency.exponentialRampToValueAtTime(42, hitAt + 0.13);
      const thudGain = this.ctx.createGain();
      thudGain.gain.setValueAtTime(0.42, hitAt);
      thudGain.gain.exponentialRampToValueAtTime(0.001, hitAt + 0.14);
      thud.connect(thudGain);
      thudGain.connect(this.masterGain);
      thud.start(hitAt);
      thud.stop(hitAt + 0.15);

      const ring = this.ctx.createOscillator();
      ring.type = 'sine';
      ring.frequency.setValueAtTime(category === 'saber' ? 1320 : 1680, hitAt);
      ring.frequency.exponentialRampToValueAtTime(640, hitAt + 0.09);
      const ringGain = this.ctx.createGain();
      ringGain.gain.setValueAtTime(0.11, hitAt);
      ringGain.gain.exponentialRampToValueAtTime(0.0008, hitAt + 0.1);
      ring.connect(ringGain);
      ringGain.connect(this.masterGain);
      ring.start(hitAt);
      ring.stop(hitAt + 0.11);
    }
  }

  public playScopeClick(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920, t);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.03);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.04);
  }

  public playDamageHit(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, t);
    osc.frequency.exponentialRampToValueAtTime(36, t + 0.22);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.32, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  public playWaterSplash(isPaddle = false): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = performance.now();
    const interval = isPaddle ? 480 : 520;
    if (now - this.lastFootstepTime < interval) return;
    this.lastFootstepTime = now;

    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isPaddle ? 420 : 540, t);
    filter.frequency.exponentialRampToValueAtTime(220, t + 0.22);
    filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(isPaddle ? 0.14 : 0.18, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0005, t + 0.24);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(t, Math.random() * 1.4, 0.28);
  }

  public playSwimStroke(): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = performance.now();
    if (now - this.lastFootstepTime < 340) return;
    this.lastFootstepTime = now;

    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(680, t);
    filter.frequency.exponentialRampToValueAtTime(240, t + 0.19);
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.24, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0005, t + 0.22);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(t, Math.random() * 1.2, 0.24);
  }

  public playWatchtowerDispatch(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    [392, 523.25, 659.25].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const start = t + idx * 0.075;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.19);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.22);
    });
  }

  /**
   * Multi-formant harmonic + breath-reed synthesized wildlife calls for all 17 species
   */
  public playGameCall(callType: CallType = 'elk', distant = false): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const master = this.masterGain;
    const t = ctx.currentTime;
    const vol = distant ? 0.11 : 0.28;

    const addVocalFormant = (
      startT: number,
      dur: number,
      fStart: number,
      fMid: number,
      fEnd: number,
      formantFreq: number,
      q: number,
      vibratoHz: number,
      vibratoDepth: number,
      amp: number
    ) => {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';

      osc1.frequency.setValueAtTime(fStart, startT);
      osc1.frequency.exponentialRampToValueAtTime(fMid, startT + dur * 0.35);
      osc1.frequency.exponentialRampToValueAtTime(fEnd, startT + dur);

      osc2.frequency.setValueAtTime(fStart * 2.01, startT);
      osc2.frequency.exponentialRampToValueAtTime(fMid * 2.01, startT + dur * 0.35);
      osc2.frequency.exponentialRampToValueAtTime(fEnd * 2.01, startT + dur);

      if (vibratoHz > 0) {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = vibratoHz;
        lfoGain.gain.value = vibratoDepth;
        lfo.connect(lfoGain);
        lfoGain.connect(osc1.frequency);
        lfo.start(startT);
        lfo.stop(startT + dur + 0.02);
      }

      const breath = ctx.createBufferSource();
      breath.buffer = this.noiseBuffer!;
      const breathGain = ctx.createGain();
      breathGain.gain.value = 0.24;

      const f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.setValueAtTime(formantFreq, startT);
      f1.frequency.linearRampToValueAtTime(formantFreq * 1.18, startT + dur * 0.5);
      f1.frequency.linearRampToValueAtTime(formantFreq * 0.85, startT + dur);
      f1.Q.value = q;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.001, startT);
      env.gain.linearRampToValueAtTime(amp, startT + Math.min(0.06, dur * 0.2));
      env.gain.setValueAtTime(amp * 0.9, startT + dur * 0.72);
      env.gain.exponentialRampToValueAtTime(0.0008, startT + dur);

      osc1.connect(f1);
      osc2.connect(f1);
      breath.connect(breathGain);
      breathGain.connect(f1);
      f1.connect(env);
      env.connect(master);

      osc1.start(startT);
      osc2.start(startT);
      breath.start(startT, Math.random(), dur + 0.03);
      osc1.stop(startT + dur + 0.02);
      osc2.stop(startT + dur + 0.02);
    };

    switch (callType) {
      case 'elk':
        addVocalFormant(t, 1.32, 310, 940, 420, 1280, 3.8, 16, 18, vol);
        addVocalFormant(t + 1.38, 0.14, 210, 175, 130, 520, 2.2, 0, 0, vol * 0.72);
        addVocalFormant(t + 1.56, 0.16, 195, 160, 118, 490, 2.2, 0, 0, vol * 0.64);
        break;
      case 'red_deer':
        addVocalFormant(t, 1.05, 150, 225, 115, 580, 3.0, 11, 14, vol);
        addVocalFormant(t + 1.14, 0.22, 130, 110, 92, 460, 2.4, 0, 0, vol * 0.7);
        break;
      case 'caribou':
        [0, 0.28, 0.54].forEach((off) =>
          addVocalFormant(t + off, 0.18, 165, 190, 135, 620, 2.8, 8, 8, vol * 0.88)
        );
        break;
      case 'buffalo':
        addVocalFormant(t, 1.15, 78, 108, 66, 310, 2.6, 6, 5, vol * 1.05);
        break;
      case 'deer':
        addVocalFormant(t, 0.42, 410, 360, 265, 980, 3.2, 12, 10, vol * 0.9);
        addVocalFormant(t + 0.55, 0.36, 390, 345, 250, 920, 3.2, 11, 9, vol * 0.75);
        break;
      case 'pronghorn':
        [0, 0.24].forEach((off) =>
          addVocalFormant(t + off, 0.16, 480, 620, 310, 1180, 3.6, 0, 0, vol * 0.85)
        );
        break;
      case 'dall_sheep':
      case 'bighorn_sheep':
      case 'stone_sheep':
      case 'marco_polo_sheep':
        addVocalFormant(t, 0.32, 320, 395, 250, 880, 3.3, 14, 14, vol * 0.92);
        if (callType === 'bighorn_sheep' || callType === 'marco_polo_sheep') {
          addVocalFormant(t + 0.45, 0.12, 230, 145, 78, 720, 1.8, 0, 0, vol);
        }
        break;
      case 'mountain_goat':
      case 'siberian_ibex':
        addVocalFormant(t, 0.34, 540, 610, 460, 1350, 3.8, 20, 16, vol * 0.85);
        break;
      case 'moose':
        addVocalFormant(t, 0.95, 135, 185, 95, 420, 2.8, 8, 9, vol);
        addVocalFormant(t + 1.02, 0.25, 118, 95, 75, 340, 2.3, 0, 0, vol * 0.8);
        break;
      case 'muskox':
      case 'cape_buffalo':
        addVocalFormant(t, 1.08, 74, 98, 58, 290, 2.5, 6, 5, vol * 1.05);
        break;
      case 'gemsbok':
        [0, 0.28].forEach((off) =>
          addVocalFormant(t + off, 0.22, 210, 165, 130, 560, 2.8, 7, 8, vol * 0.9)
        );
        break;
      case 'tibetan_gazelle':
        [0, 0.22].forEach((off) =>
          addVocalFormant(t + off, 0.16, 460, 580, 320, 1140, 3.5, 0, 0, vol * 0.85)
        );
        break;
      case 'duck':
      case 'king_eider':
        [0, 0.22, 0.42, 0.64].forEach((offset, i) => {
          const pitch = (callType === 'king_eider' ? 460 : 560) - i * 32;
          addVocalFormant(t + offset, 0.14, pitch, pitch * 0.88, pitch * 0.68, 1450, 4.4, 26, 22, vol * 0.95);
        });
        break;
      case 'snow_goose':
      case 'bar_headed_goose':
        [0, 0.24, 0.5].forEach((offset, i) => {
          const pitch = (callType === 'bar_headed_goose' ? 740 : 680) - i * 28;
          addVocalFormant(t + offset, 0.18, pitch, pitch * 1.08, pitch * 0.72, 1620, 4.2, 18, 22, vol * 0.94);
        });
        break;
      case 'turkey':
        [0, 0.19, 0.38, 0.58].forEach((offset) => {
          addVocalFormant(t + offset, 0.13, 620, 1180, 740, 1850, 4.8, 22, 24, vol * 0.9);
        });
        break;
      case 'bird':
      case 'ptarmigan':
      case 'spruce_grouse':
      case 'himalayan_monal':
        [0, 0.14, 0.32].forEach((offset) => {
          const f = callType === 'himalayan_monal' ? 1040 : 920;
          addVocalFormant(t + offset, 0.12, f, f * 1.55, 780, 2100, 4.5, 24, 30, vol * 0.84);
        });
        break;
      case 'hare':
      case 'red_panda':
        [0, 0.2, 0.42].forEach((offset) => {
          const f = callType === 'red_panda' ? 1240 : 1080;
          addVocalFormant(t + offset, 0.15, f, f * 1.24, 860, 2200, 4.2, 18, 28, vol * 0.78);
        });
        break;
      case 'wolf':
        addVocalFormant(t, 1.45, 340, 620, 410, 1050, 4.2, 7, 10, vol * 0.96);
        break;
      case 'bear':
      case 'polar_bear':
      case 'moon_bear':
      case 'wolverine':
        addVocalFormant(t, 0.72, callType === 'wolverine' ? 165 : 115, 175, 88, 420, 2.5, 12, 14, vol);
        addVocalFormant(t + 0.8, 0.35, 140, 110, 76, 390, 2.4, 9, 10, vol * 0.82);
        break;
      case 'cougar':
      case 'lynx':
      case 'snow_leopard':
        addVocalFormant(
          t,
          0.88,
          callType === 'snow_leopard' ? 560 : 690,
          callType === 'snow_leopard' ? 920 : 1120,
          520,
          1650,
          4.0,
          15,
          24,
          vol * 0.92
        );
        break;
      case 'arctic_fox':
      case 'coyote':
      default:
        addVocalFormant(t, 0.24, 520, 880, 610, 1420, 3.5, 18, 25, vol * 0.85);
        addVocalFormant(t + 0.28, 0.78, 610, 760, 480, 1240, 4.0, 9, 14, vol * 0.9);
        break;
    }
  }

  public playVitalHit(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime + 0.08;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.32, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  public playThunderCrack(isDirectHit: boolean, distanceMeters = 80): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const soundDelay = isDirectHit ? 0.01 : Math.min(2.2, Math.max(0.04, distanceMeters / 340));
    const t = now + soundDelay;
    const normDist = Math.min(1, Math.max(0, distanceMeters / 300));
    const masterVol = isDirectHit ? 1.0 : (1.0 - normDist * 0.65);

    // 1. Initial sharp electric snap/crack (instant explosive noise burst through bandpass)
    const crackSrc = this.ctx.createBufferSource();
    crackSrc.buffer = this.noiseBuffer;
    const crackFilter = this.ctx.createBiquadFilter();
    crackFilter.type = isDirectHit ? 'highpass' : 'bandpass';
    crackFilter.frequency.setValueAtTime(isDirectHit ? 1800 : 800 - normDist * 350, t);
    crackFilter.Q.value = 1.8;

    const crackGain = this.ctx.createGain();
    crackGain.gain.setValueAtTime(0.001, t);
    crackGain.gain.linearRampToValueAtTime((isDirectHit ? 0.95 : 0.65) * masterVol, t + 0.012);
    crackGain.gain.exponentialRampToValueAtTime(0.001, t + (isDirectHit ? 0.35 : 0.18));

    crackSrc.connect(crackFilter);
    crackFilter.connect(crackGain);
    crackGain.connect(this.masterGain);
    crackSrc.start(t, Math.random() * 1.5, 0.4);

    // 2. Heavy sub-bass concussion boom (downward pitch sweeping triangle/sawtooth osc)
    const subOsc = this.ctx.createOscillator();
    subOsc.type = isDirectHit ? 'sawtooth' : 'triangle';
    subOsc.frequency.setValueAtTime(isDirectHit ? 160 : 110, t);
    subOsc.frequency.exponentialRampToValueAtTime(32, t + 0.65);

    const subFilter = this.ctx.createBiquadFilter();
    subFilter.type = 'lowpass';
    subFilter.frequency.setValueAtTime(isDirectHit ? 360 : 180, t);

    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.001, t);
    subGain.gain.linearRampToValueAtTime((isDirectHit ? 1.0 : 0.75) * masterVol, t + 0.025);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + (isDirectHit ? 1.4 : 0.9));

    subOsc.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(this.masterGain);
    subOsc.start(t);
    subOsc.stop(t + 1.5);

    // 3. Multi-echo rolling thunder rumble (low frequency noise modulating across mountains)
    const rumbleSrc = this.ctx.createBufferSource();
    rumbleSrc.buffer = this.noiseBuffer;
    const rumbleFilter = this.ctx.createBiquadFilter();
    rumbleFilter.type = 'lowpass';
    rumbleFilter.frequency.setValueAtTime(240, t);
    rumbleFilter.frequency.linearRampToValueAtTime(110, t + 2.8);

    const rumbleGain = this.ctx.createGain();
    rumbleGain.gain.setValueAtTime(0.001, t);
    rumbleGain.gain.linearRampToValueAtTime(0.48 * masterVol, t + 0.2);
    rumbleGain.gain.exponentialRampToValueAtTime(0.24 * masterVol, t + 0.9);
    rumbleGain.gain.exponentialRampToValueAtTime(0.0005, t + 3.2);

    rumbleSrc.connect(rumbleFilter);
    rumbleFilter.connect(rumbleGain);
    rumbleGain.connect(this.masterGain);
    rumbleSrc.start(t, Math.random() * 1.5, 3.4);
  }

  public playMorningAwaken(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime + 0.04;
    const notes = [880, 1174, 1318, 1568, 1318];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const start = t + i * 0.09;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.94, start);
      osc.frequency.exponentialRampToValueAtTime(freq, start + 0.05);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.075, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.16);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.18);
    });
  }

  public playVehicleTransform(toWater: boolean): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime + 0.01;

    // 1. Hydraulic servo sweep (ascending pitch for deploy-boat, descending for deploy-wheels)
    const servo = this.ctx.createOscillator();
    servo.type = 'sawtooth';
    servo.frequency.setValueAtTime(toWater ? 115 : 230, now);
    servo.frequency.exponentialRampToValueAtTime(toWater ? 265 : 95, now + 0.62);
    servo.frequency.exponentialRampToValueAtTime(toWater ? 185 : 135, now + 0.96);

    const servoFilter = this.ctx.createBiquadFilter();
    servoFilter.type = 'bandpass';
    servoFilter.frequency.setValueAtTime(toWater ? 380 : 620, now);
    servoFilter.frequency.linearRampToValueAtTime(toWater ? 820 : 280, now + 0.85);
    servoFilter.Q.value = 2.6;

    const servoGain = this.ctx.createGain();
    servoGain.gain.setValueAtTime(0.001, now);
    servoGain.gain.linearRampToValueAtTime(0.11, now + 0.08);
    servoGain.gain.setValueAtTime(0.09, now + 0.72);
    servoGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.02);

    servo.connect(servoFilter);
    servoFilter.connect(servoGain);
    servoGain.connect(this.masterGain);
    servo.start(now);
    servo.stop(now + 1.06);

    // 2. Mechanical locking clunks (3 crisp staggered steel latches)
    [0.08, 0.44, 0.92].forEach((offset, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + offset;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      const baseFreq = i === 2 ? 170 : 125 + i * 28;
      osc.frequency.setValueAtTime(baseFreq, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + 0.09);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(i === 2 ? 0.24 : 0.14, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.13);
    });

    // 3. Water hiss / air-release whoosh on pontoon seal
    if (this.noiseBuffer) {
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const nFilter = this.ctx.createBiquadFilter();
      nFilter.type = 'bandpass';
      nFilter.frequency.setValueAtTime(toWater ? 920 : 1350, now + 0.35);
      nFilter.frequency.exponentialRampToValueAtTime(toWater ? 340 : 480, now + 1.05);
      nFilter.Q.value = 1.4;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now + 0.3);
      nGain.gain.linearRampToValueAtTime(toWater ? 0.16 : 0.1, now + 0.46);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.08);
      nSrc.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(this.masterGain);
      nSrc.start(now + 0.3, Math.random() * 1.2, 0.85);
    }
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
