/**
 * Quản lý âm thanh Giáng Sinh:
 * - Phát file nhạc nền từ backgroundMusicUrl (VD: /audio/christmas.mp3)
 * - Tạo hiệu ứng chuông pha lê nhẹ khi chuyển hình hoặc bấm Nhận quà
 */
export class FestiveAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private htmlAudio: HTMLAudioElement | null = null;
  private isPlaying = false;

  constructor(private readonly musicUrl?: string) {
    if (typeof window !== 'undefined' && this.musicUrl) {
      this.htmlAudio = new Audio(this.musicUrl);
      this.htmlAudio.loop = true;
      this.htmlAudio.preload = 'auto';
      this.htmlAudio.volume = 0.5;
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.26;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public async startMusic(): Promise<boolean> {
    if (this.isPlaying) return true;
    if (!this.musicUrl) return false;

    try {
      if (!this.htmlAudio) {
        this.htmlAudio = new Audio(this.musicUrl);
        this.htmlAudio.loop = true;
        this.htmlAudio.preload = 'auto';
        this.htmlAudio.volume = 0.5;
      }
      await this.htmlAudio.play();
      this.isPlaying = true;
      return true;
    } catch {
      this.isPlaying = false;
      return false;
    }
  }

  public stopMusic(): void {
    this.isPlaying = false;
    if (this.htmlAudio) {
      this.htmlAudio.pause();
    }
  }

  public toggleMusic(): Promise<boolean> {
    if (this.isPlaying) {
      this.stopMusic();
      return Promise.resolve(false);
    }
    return this.startMusic();
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  private playCelestaNote(freq: number, duration: number, volume: number): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.5);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(master);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.05);
    overtone.stop(now + duration + 0.05);
  }

  public playChime(kind: 'sparkle' | 'unlock' | 'morph' = 'sparkle'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const chord =
      kind === 'unlock'
        ? [523.25, 659.25, 783.99, 1046.5]
        : kind === 'morph'
          ? [587.33, 739.99, 880.0]
          : [783.99, 1046.5];

    chord.forEach((freq, idx) => {
      window.setTimeout(() => {
        this.playCelestaNote(freq, 0.9, 0.16);
      }, idx * 75);
    });
  }

  public dispose(): void {
    this.stopMusic();
    if (this.htmlAudio) {
      this.htmlAudio.src = '';
      this.htmlAudio = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
