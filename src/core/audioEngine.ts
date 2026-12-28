export interface AudioSettings {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
}

export type SfxKind =
  | 'click'
  | 'error'
  | 'build'
  | 'upgradeStart'
  | 'upgradeComplete'
  | 'collectGold'
  | 'collectElixir'
  | 'train'
  | 'archerShot'
  | 'cannonShot'
  | 'mageShot'
  | 'hit'
  | 'explosion'
  | 'destroy'
  | 'victory'
  | 'defeat';

const AUDIO_SETTINGS_KEY = 'aether-citadel:audio-settings:v1';

const DEFAULT_SETTINGS: AudioSettings = {
  musicEnabled: true,
  sfxEnabled: true,
  musicVolume: 0.42,
  sfxVolume: 0.72,
};

/** Minimum milliseconds between consecutive triggers of the same SFX to stop stacking/repetition. */
const SFX_COOLDOWN_MS: Partial<Record<SfxKind, number>> = {
  click: 45,
  archerShot: 95,
  cannonShot: 140,
  mageShot: 160,
  hit: 85,
  explosion: 120,
  destroy: 150,
  collectGold: 80,
  collectElixir: 80,
};

function loadAudioSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(AUDIO_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      musicEnabled:
        typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : DEFAULT_SETTINGS.musicEnabled,
      sfxEnabled:
        typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : DEFAULT_SETTINGS.sfxEnabled,
      musicVolume:
        typeof parsed.musicVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.musicVolume))
          : DEFAULT_SETTINGS.musicVolume,
      sfxVolume:
        typeof parsed.sfxVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.sfxVolume))
          : DEFAULT_SETTINGS.sfxVolume,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveAudioSettings(settings: AudioSettings): void {
  try {
    localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

type AudioContextCtor = typeof AudioContext;

/**
 * Copyright-free procedural Web Audio synthesizer tuned for fantasy anime aesthetics,
 * anti-repetition throttling, and reliable iPad/iOS Safari playback & resume.
 */
class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private settings: AudioSettings = loadAudioSettings();
  private unlocked = false;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private activeVoices = 0;
  private readonly maxVoices = 18;
  private lastPlayedAt = new Map<SfxKind, number>();
  private lifecycleBound = false;
  private listeners = new Set<(settings: AudioSettings, unlocked: boolean) => void>();

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public subscribe(fn: (settings: AudioSettings, unlocked: boolean) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(): void {
    const snapshot = this.getSettings();
    this.listeners.forEach((fn) => fn(snapshot, this.unlocked));
  }

  private bindLifecycle(): void {
    if (this.lifecycleBound || typeof document === 'undefined') return;
    this.lifecycleBound = true;

    const handleVisibility = () => {
      if (document.hidden) {
        // Pause scheduler when backgrounded so Safari doesn't burst queued notes on return
        this.stopMusicLoop();
      } else if (this.ctx) {
        if (this.ctx.state !== 'running') {
          void this.ctx.resume().catch(() => {});
        }
        if (this.unlocked && this.settings.musicEnabled) {
          this.startMusicLoop();
        }
      }
    };

    const handleResumeGesture = () => {
      if (this.ctx && this.ctx.state !== 'running') {
        void this.ctx.resume().catch(() => {});
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pageshow', handleVisibility);
    window.addEventListener('focus', handleResumeGesture);
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const win = window as unknown as {
      AudioContext?: AudioContextCtor;
      webkitAudioContext?: AudioContextCtor;
    };
    const Ctor = win.AudioContext ?? win.webkitAudioContext;
    if (!Ctor) return null;

    const ctx = new Ctor();
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.14;
    compressor.connect(ctx.destination);

    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = this.settings.musicEnabled ? this.settings.musicVolume * 0.45 : 0;
    this.musicGain.connect(compressor);

    this.sfxGain = ctx.createGain();
    this.sfxGain.gain.value = this.settings.sfxEnabled ? this.settings.sfxVolume : 0;
    this.sfxGain.connect(compressor);

    const bufLen = Math.floor(ctx.sampleRate * 0.65);
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = noiseBuf;

    ctx.onstatechange = () => {
      if (ctx.state === 'running') {
        if (!this.unlocked) {
          this.unlocked = true;
          this.syncGains();
          this.emit();
        }
        if (this.settings.musicEnabled && !document.hidden) {
          this.startMusicLoop();
        }
      }
    };

    this.ctx = ctx;
    this.bindLifecycle();
    return ctx;
  }

  /**
   * Call inside any user gesture (pointerdown / touchstart / keydown / click).
   * Handles iPad/iOS Safari AudioContext suspended and interrupted states reliably.
   */
  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const currentState = ctx.state as string;
    if (currentState === 'suspended' || currentState === 'interrupted') {
      void ctx.resume().then(() => {
        if (ctx.state === 'running') {
          this.unlocked = true;
          this.syncGains();
          if (this.settings.musicEnabled && !document.hidden) {
            this.startMusicLoop();
          }
          this.emit();
        }
      }).catch(() => {});
    }

    // Play a 1-sample silent buffer to satisfy WebKit/iPad audio lock
    try {
      const silent = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // Safe fallback
    }

    if (!this.unlocked) {
      this.unlocked = true;
      this.syncGains();
      if (this.settings.musicEnabled && !document.hidden) {
        this.startMusicLoop();
      }
      this.emit();
    } else if (this.settings.musicEnabled && this.musicTimer === null && !document.hidden) {
      this.startMusicLoop();
    }
  }

  public updateSettings(partial: Partial<AudioSettings>): void {
    this.settings = {
      ...this.settings,
      ...partial,
      musicVolume:
        partial.musicVolume !== undefined
          ? Math.max(0, Math.min(1, partial.musicVolume))
          : this.settings.musicVolume,
      sfxVolume:
        partial.sfxVolume !== undefined
          ? Math.max(0, Math.min(1, partial.sfxVolume))
          : this.settings.sfxVolume,
    };
    saveAudioSettings(this.settings);
    this.syncGains();
    if (this.settings.musicEnabled && this.unlocked && !document.hidden) {
      this.startMusicLoop();
    } else if (!this.settings.musicEnabled) {
      this.stopMusicLoop();
    }
    this.emit();
  }

  private syncGains(): void {
    if (!this.ctx || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.setTargetAtTime(
      this.settings.musicEnabled ? this.settings.musicVolume * 0.45 : 0,
      now,
      0.04,
    );
    this.sfxGain.gain.setTargetAtTime(
      this.settings.sfxEnabled ? this.settings.sfxVolume : 0,
      now,
      0.02,
    );
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null || !this.settings.musicEnabled) return;
    const chords: number[][] = [
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
      [146.83, 220.0, 246.94, 293.66], // D6
    ];
    const arpOrder = [0, 1, 2, 3, 2, 1, 3, 2];
    const melodyNotes: Array<number | null> = [
      587.33, null, 659.25, 739.99, 783.99, null, 659.25, null,
      587.33, null, 493.88, 587.33, 659.25, null, null, null,
      523.25, null, 587.33, 659.25, 783.99, null, 739.99, 659.25,
      587.33, null, 493.88, 440.0, 493.88, null, null, null,
    ];

    const tick = () => {
      if (!this.ctx || !this.musicGain || !this.settings.musicEnabled) return;
      if (this.ctx.state !== 'running' || document.hidden) return;

      const step = this.musicStep;
      const chordIdx = Math.floor(step / 8) % chords.length;
      const chord = chords[chordIdx];
      const now = this.ctx.currentTime;

      if (step % 8 === 0) {
        chord.slice(0, 3).forEach((freq) => {
          this.playPadTone(freq, now, 2.75, 0.085);
        });
      }

      const arpNote = chord[arpOrder[step % 8]] * 2;
      this.playPluckTone(arpNote, now, 0.55, 0.08);

      const melFreq = melodyNotes[step % melodyNotes.length];
      if (melFreq !== null) {
        this.playFluteTone(melFreq, now, 0.65, 0.09);
      }

      this.musicStep = (this.musicStep + 1) % 32;
    };

    tick();
    this.musicTimer = window.setInterval(tick, 340);
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playPadTone(freq: number, start: number, dur: number, peak: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(680, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  private playPluckTone(freq: number, start: number, dur: number, peak: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(start);
    osc.stop(start + dur + 0.04);
  }

  private playFluteTone(freq: number, start: number, dur: number, peak: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(start);
    osc.stop(start + dur + 0.04);
  }

  private registerVoice(durationSec: number): boolean {
    if (this.activeVoices >= this.maxVoices) return false;
    this.activeVoices += 1;
    window.setTimeout(() => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    }, Math.ceil(durationSec * 1000) + 40);
    return true;
  }

  private tone(
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    startOffset: number,
    duration: number,
    volume: number,
  ): void {
    if (!this.ctx || !this.sfxGain) return;
    if (!this.registerVoice(startOffset + duration)) return;
    const now = this.ctx.currentTime + startOffset;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private noiseBurst(
    startOffset: number,
    duration: number,
    filterType: BiquadFilterType,
    freq: number,
    volume: number,
  ): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    if (!this.registerVoice(startOffset + duration)) return;
    const now = this.ctx.currentTime + startOffset;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + duration + 0.03);
  }

  public playSfx(kind: SfxKind): void {
    this.unlock();
    if (!this.settings.sfxEnabled || !this.ctx || !this.sfxGain) return;

    // Anti-spam / anti-repetition cooldown
    const minInterval = SFX_COOLDOWN_MS[kind] ?? 30;
    const nowMs = performance.now();
    const prevMs = this.lastPlayedAt.get(kind) ?? 0;
    if (nowMs - prevMs < minInterval) return;
    this.lastPlayedAt.set(kind, nowMs);

    switch (kind) {
      case 'click':
        this.tone('sine', 640, 880, 0, 0.065, 0.16);
        break;
      case 'error':
        this.tone('sawtooth', 220, 150, 0, 0.14, 0.12);
        this.tone('square', 180, 120, 0.07, 0.14, 0.09);
        break;
      case 'build':
        this.tone('triangle', 150, 58, 0, 0.16, 0.34);
        this.noiseBurst(0.02, 0.09, 'bandpass', 620, 0.2);
        this.tone('triangle', 523.25, 523.25, 0.12, 0.12, 0.18);
        this.tone('sine', 659.25, 659.25, 0.19, 0.18, 0.18);
        break;
      case 'upgradeStart':
        this.tone('triangle', 210, 120, 0, 0.12, 0.22);
        this.tone('triangle', 260, 150, 0.11, 0.11, 0.2);
        this.tone('sine', 784, 1046.5, 0.2, 0.22, 0.16);
        break;
      case 'upgradeComplete':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this.tone('triangle', f, f, idx * 0.075, 0.28, 0.2);
        });
        break;
      case 'collectGold':
        this.tone('sine', 987.77, 1318.5, 0, 0.13, 0.19);
        this.tone('sine', 1318.5, 1760.0, 0.06, 0.18, 0.18);
        this.tone('triangle', 1567.98, 2093.0, 0.12, 0.2, 0.12);
        break;
      case 'collectElixir':
        this.tone('sine', 420, 760, 0, 0.14, 0.18);
        this.tone('sine', 640, 1180, 0.06, 0.18, 0.15);
        this.tone('triangle', 880, 1320, 0.11, 0.2, 0.12);
        break;
      case 'train':
        this.tone('square', 330, 330, 0, 0.08, 0.11);
        this.tone('triangle', 440, 440, 0.08, 0.09, 0.16);
        this.tone('triangle', 554.37, 554.37, 0.16, 0.18, 0.18);
        break;
      case 'archerShot':
        this.tone('triangle', 520, 210, 0, 0.075, 0.15);
        this.noiseBurst(0, 0.055, 'highpass', 2400, 0.12);
        break;
      case 'cannonShot':
        this.tone('sine', 135, 38, 0, 0.24, 0.42);
        this.noiseBurst(0, 0.26, 'lowpass', 520, 0.36);
        break;
      case 'mageShot':
        this.tone('sine', 1100, 360, 0, 0.19, 0.18);
        this.tone('triangle', 1480, 720, 0.02, 0.16, 0.11);
        break;
      case 'hit':
        this.noiseBurst(0, 0.09, 'bandpass', 950, 0.18);
        this.tone('triangle', 200, 85, 0, 0.08, 0.16);
        break;
      case 'explosion':
        this.tone('sine', 115, 28, 0, 0.34, 0.4);
        this.noiseBurst(0, 0.36, 'lowpass', 640, 0.36);
        this.noiseBurst(0.03, 0.22, 'bandpass', 1180, 0.18);
        break;
      case 'destroy':
        this.tone('sine', 120, 32, 0, 0.38, 0.42);
        this.noiseBurst(0, 0.42, 'lowpass', 720, 0.38);
        this.noiseBurst(0.05, 0.28, 'bandpass', 1400, 0.18);
        break;
      case 'victory':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
          this.tone('triangle', f, f, idx * 0.11, idx === 4 ? 0.55 : 0.26, 0.22);
        });
        break;
      case 'defeat':
        [392.0, 349.23, 311.13, 261.63].forEach((f, idx) => {
          this.tone('triangle', f, f * 0.96, idx * 0.16, idx === 3 ? 0.5 : 0.24, 0.2);
        });
        break;
    }
  }
}

export const audioEngine = new GameAudioEngine();
