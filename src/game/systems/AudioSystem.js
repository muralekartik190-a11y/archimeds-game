export class AudioSystem {
  constructor() {
    this.context = null;
    this.previousWarning = false;
    this.previousStalled = false;
  }

  enable() {
    const AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!AudioContext) return;

    if (!this.context) {
      this.context = new AudioContext();
      this.previousWarning = false;
      this.previousStalled = false;
    }
    if (this.context.state === 'suspended') {
      void this.context.resume().catch((error) => {
        console.warn('Could not enable game audio.', error);
      });
    }
  }

  update(state) {
    if (state.pumpStalled && !this.previousStalled) {
      this.playTone(220, 0.3);
    } else if (state.pumpStallWarning && !this.previousWarning) {
      this.playTone(520, 0.16);
    } else if (this.previousStalled && !state.pumpStalled) {
      this.playTone(660, 0.16);
    }

    this.previousWarning = state.pumpStallWarning;
    this.previousStalled = state.pumpStalled;
  }

  playTone(frequency, duration) {
    if (!this.context || this.context.state !== 'running') return;

    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.07, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }
}
