/**
 * Procedural Bronze Age Acoustic Foley & Adaptive Hurrian Lyre / Kiln Hearth Soundscape (Web Audio API).
 * Zero external audio asset bloat; works offline in PWA and Tauri builds.
 */

class KilnSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private ambienceActive = false;
  private ambienceGain: GainNode | null = null;
  private hearthSource: AudioBufferSourceNode | null = null;
  private lyreTimer: number | null = null;
  private collapseLevel = 15;
  private literacyTier = 4;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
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

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopAmbienceNodes();
    } else if (this.ambienceActive) {
      this.startAmbienceNodes();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setAmbience(enabled: boolean, collapseIndex = this.collapseLevel, literacyTier = this.literacyTier): void {
    this.ambienceActive = enabled;
    this.collapseLevel = collapseIndex;
    this.literacyTier = literacyTier;
    if (enabled && !this.muted) {
      this.startAmbienceNodes();
    } else {
      this.stopAmbienceNodes();
    }
  }

  public updateAmbienceMood(collapseIndex: number, literacyTier: number): void {
    this.collapseLevel = collapseIndex;
    this.literacyTier = literacyTier;
    if (this.ambienceGain && this.ctx) {
      const target = 0.04 + (collapseIndex / 100) * 0.05 + (literacyTier <= 2 ? 0.025 : 0);
      this.ambienceGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.5);
    }
  }

  private startAmbienceNodes(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.hearthSource) return;

    // 4-second looping warm kiln hearth + dry Anatolian wind noise bed
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.03 * white) / 1.03;
      const crackle = Math.random() > 0.9992 ? (Math.random() * 0.8 - 0.4) : 0;
      data[i] = lastOut * 2.2 + crackle;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, ctx.currentTime);

    const gain = ctx.createGain();
    const level = 0.04 + (this.collapseLevel / 100) * 0.05 + (this.literacyTier <= 2 ? 0.025 : 0);
    gain.gain.setValueAtTime(level, ctx.currentTime);

    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
    this.hearthSource = src;
    this.ambienceGain = gain;

    // Sparse generative Hurrian Hymn No. 6 inspired lyre plucks (D Phrygian/Dorian pentatonic)
    const schedulePluck = () => {
      if (!this.ambienceActive || this.muted) return;
      this.playHurrianLyreNote();
      const delayMs = 4200 + Math.floor(Math.random() * 3800);
      this.lyreTimer = window.setTimeout(schedulePluck, delayMs);
    };
    this.lyreTimer = window.setTimeout(schedulePluck, 1200);
  }

  private stopAmbienceNodes(): void {
    if (this.lyreTimer !== null) {
      window.clearTimeout(this.lyreTimer);
      this.lyreTimer = null;
    }
    if (this.hearthSource) {
      try {
        this.hearthSource.stop();
        this.hearthSource.disconnect();
      } catch {
        // Already stopped
      }
      this.hearthSource = null;
    }
    if (this.ambienceGain) {
      this.ambienceGain.disconnect();
      this.ambienceGain = null;
    }
  }

  private playHurrianLyreNote(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    // Ancient Near Eastern Hurrian Hymn No. 6 inspired tuning (D Dorian vs dark Phrygian under collapse)
    const scale =
      this.collapseLevel > 55
        ? [146.83, 155.56, 196.0, 220.0, 261.63, 293.66]
        : [146.83, 174.61, 196.0, 220.0, 261.63, 293.66, 329.63];
    const rootIdx = Math.floor(Math.random() * scale.length);
    const motif = Math.random() > 0.55
      ? [scale[rootIdx]!, scale[(rootIdx + 2) % scale.length]!]
      : [scale[rootIdx]!];

    motif.forEach((freq, idx) => {
      const start = ctx.currentTime + idx * 0.28;
      // Plucked gut-string fundamental + warm wooden soundbox overtone
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const bodyFilter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, start);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, start);

      bodyFilter.type = 'lowpass';
      bodyFilter.frequency.setValueAtTime(1280, start);
      bodyFilter.frequency.exponentialRampToValueAtTime(420, start + 1.5);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.048 / (idx + 1), start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0005, start + 1.85);

      osc1.connect(bodyFilter);
      osc2.connect(bodyFilter);
      bodyFilter.connect(gain).connect(ctx.destination);

      osc1.start(start);
      osc2.start(start);
      osc1.stop(start + 1.9);
      osc2.stop(start + 1.9);
    });
  }

  /** Soft dry papyrus brush when switching dispatches or palace tabs */
  public playPapyrusRustle(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.09);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(1600, now);
    hp.Q.setValueAtTime(1.4, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(hp).connect(g).connect(ctx.destination);
    src.start(now);
  }

  /** Subtle stone-on-wet-clay roll pulse while holding down a cylinder seal */
  public playSealTick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.045);
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  /** Crisp wet-clay wooden stylus tap when stamping dispatch replies */
  public playStylusTap(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.065);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /** Heavy stone cylinder seal impression for Palace Decrees */
  public playCylinderSeal(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.24);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.6));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.Q.setValueAtTime(2.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
    this.playStylusTap();
  }

  /** Bright metallic bronze ping when allocating copper-tin or escorts */
  public playBronzePing(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [660, 1020, 1480];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.07 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.35 / (idx + 1));
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.38);
    });
  }

  /** Heavy limestone fracture crack when a Civilizational Pillar drops a tier */
  public playPillarCrack(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.42);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  /** Warm furnace whoosh & Hurrian lyre chord when firing the Royal Kiln */
  public playKilnFire(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const len = Math.floor(ctx.sampleRate * 0.55);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);
    lp.frequency.linearRampToValueAtTime(980, now + 0.25);
    lp.frequency.exponentialRampToValueAtTime(220, now + 0.55);
    const fg = ctx.createGain();
    fg.gain.setValueAtTime(0.22, now);
    fg.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    src.connect(lp).connect(fg).connect(ctx.destination);
    src.start(now);

    const notes = [146.83, 220.0, 349.23];
    notes.forEach((freq, i) => {
      const t = now + 0.12 + i * 0.11;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.8);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.85);
    });
  }

  /** Weighty bronze-on-stone token drop clunk for war-table miniatures */
  public playTokenDrop(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Warm stone thud
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(165, now);
    thud.frequency.exponentialRampToValueAtTime(58, now + 0.11);
    thudGain.gain.setValueAtTime(0.22, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    thud.connect(thudGain).connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.14);

    // Subtle bronze ring clink
    const clink = ctx.createOscillator();
    const clinkGain = ctx.createGain();
    clink.type = 'sine';
    clink.frequency.setValueAtTime(920, now + 0.008);
    clink.frequency.exponentialRampToValueAtTime(640, now + 0.14);
    clinkGain.gain.setValueAtTime(0.075, now + 0.008);
    clinkGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.17);
    clink.connect(clinkGain).connect(ctx.destination);
    clink.start(now + 0.008);
    clink.stop(now + 0.18);
  }

  /** Staggered bronze link rattle when arming the Harbor Chain Trap */
  public playChainRattle(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [0, 0.085, 0.185].forEach((offset, idx) => {
      const t = now + offset;
      const len = Math.floor(ctx.sampleRate * 0.07);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.45));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400 + idx * 320, t);
      bp.Q.setValueAtTime(3.2, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      src.connect(bp).connect(g).connect(ctx.destination);
      src.start(t);

      const ping = ctx.createOscillator();
      const pg = ctx.createGain();
      ping.type = 'triangle';
      ping.frequency.setValueAtTime(1180 - idx * 90, t);
      pg.gain.setValueAtTime(0.055, t);
      pg.gain.exponentialRampToValueAtTime(0.0008, t + 0.12);
      ping.connect(pg).connect(ctx.destination);
      ping.start(t);
      ping.stop(t + 0.13);
    });
  }

  /** Gritty bronze-stylus scrape smoothing out wet clay */
  public playClayScrape(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.22);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI) * (0.75 + 0.25 * Math.sin(i * 0.04));
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1150, now);
    bp.frequency.exponentialRampToValueAtTime(620, now + 0.21);
    bp.Q.setValueAtTime(2.6, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    src.connect(bp).connect(g).connect(ctx.destination);
    src.start(now);
  }

  /** Deep cedar-charcoal flare and roaring draft when stoking the kiln or bloomery */
  public playHearthStoke(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.42);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(Math.sin((i / len) * Math.PI), 0.7);
      const pop = Math.random() > 0.992 ? (Math.random() * 1.1 - 0.55) : 0;
      data[i] = (Math.random() * 2 - 1) * env * 0.7 + pop;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(260, now);
    lp.frequency.linearRampToValueAtTime(780, now + 0.16);
    lp.frequency.exponentialRampToValueAtTime(190, now + 0.42);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    src.connect(lp).connect(g).connect(ctx.destination);
    src.start(now);
  }
}

export const soundEngine = new KilnSoundEngine();
