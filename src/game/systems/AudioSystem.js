const AUDIO_KEY = 'momentum-crank-archimedes-audio-v1';

export class AudioSystem {
  constructor() {
    this.context = null;
    this.previousWarning = false;
    this.previousStalled = false;
    this.previousLull = false;
    this.previousDelivered = 0;
    this.previousComplete = false;
    this.lastCrankSound = 0;
    let settings = {};
    try { settings = JSON.parse(localStorage.getItem(AUDIO_KEY) || '{}'); } catch { /* Use defaults. */ }
    this.volume = Number.isFinite(settings.volume) ? Math.max(0, Math.min(1, settings.volume)) : 0.55;
    this.muted = Boolean(settings.muted);
  }

  enable() {
    const AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!AudioContext) return;
    if (!this.context) this.context = new AudioContext();
    if (this.context.state === 'suspended') {
      void this.context.resume().catch((error) => console.warn('Could not enable game audio.', error));
    }
  }

  setMuted(muted) { this.muted = Boolean(muted); this.saveSettings(); }
  setVolume(volume) { this.volume = Math.max(0, Math.min(1, Number(volume) || 0)); this.saveSettings(); }

  update(state) {
    if (state.pumpStalled && !this.previousStalled) this.playTone(220, 0.3, 'sawtooth');
    else if (state.pumpStallWarning && !this.previousWarning) this.playTone(520, 0.16);
    else if (this.previousStalled && !state.pumpStalled) this.playTone(660, 0.16);
    if (state.windLull && !this.previousLull) this.playTone(290, 0.22, 'triangle');
    if (state.deliveredWaterParcels > this.previousDelivered) this.playSplash();
    if (state.crankAngularVelocity !== 0 && state.elapsedTime - this.lastCrankSound > 0.28) {
      this.playTone(120 + Math.min(100, Math.abs(state.crankAngularVelocity) * 14), 0.045, 'triangle', 0.2);
      this.lastCrankSound = state.elapsedTime;
    }
    if (state.levelComplete && !this.previousComplete) this.playVictory(state.campaignVictory);
    this.previousWarning = state.pumpStallWarning;
    this.previousStalled = state.pumpStalled;
    this.previousLull = state.windLull;
    this.previousDelivered = state.deliveredWaterParcels;
    this.previousComplete = state.levelComplete;
  }

  playVictory(campaign = false) {
    this.playTone(campaign ? 784 : 659, 0.28, 'sine');
    setTimeout(() => this.playTone(campaign ? 988 : 784, 0.36, 'sine'), 150);
  }

  playFailure() {
    this.playTone(330, 0.24, 'triangle');
    setTimeout(() => this.playTone(220, 0.35, 'triangle'), 170);
  }

  playSplash() {
    this.playTone(720, 0.09, 'sine', 0.55);
    setTimeout(() => this.playTone(480, 0.13, 'sine', 0.35), 55);
  }

  playTone(frequency, duration, type = 'sine', strength = 1) {
    if (!this.context || this.context.state !== 'running' || this.muted || this.volume <= 0) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.07 * this.volume * strength), now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  saveSettings() {
    try { localStorage.setItem(AUDIO_KEY, JSON.stringify({ volume: this.volume, muted: this.muted })); } catch { /* Storage may be unavailable. */ }
  }
}
