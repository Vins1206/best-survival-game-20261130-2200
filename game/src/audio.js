// Emberfall — synthesized sound effects, no audio files, no network.
// One clear job: every chop, chime, growl and jingle from one WebAudio voice.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      ctx = new AudioContext();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, duration, type, volume, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ac.currentTime + duration);
    gain.gain.setValueAtTime(volume, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + duration);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + duration);
  }

  function noise(duration, volume, lowpass) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * duration);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(volume, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + duration);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start();
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    chop() {
      noise(0.08, 0.25, 900);
      tone(140, 0.08, 'triangle', 0.18, 70);
    },
    pickup() {
      tone(660, 0.09, 'sine', 0.16);
      setTimeout(() => tone(880, 0.12, 'sine', 0.16), 70);
    },
    craft() {
      tone(520, 0.07, 'square', 0.1);
      setTimeout(() => tone(780, 0.1, 'square', 0.1), 80);
    },
    denied() {
      tone(180, 0.16, 'sawtooth', 0.12, 120);
    },
    eat() {
      tone(420, 0.08, 'sine', 0.18, 300);
      setTimeout(() => tone(540, 0.1, 'sine', 0.16), 90);
    },
    swing() {
      noise(0.12, 0.12, 2400);
    },
    hit() {
      tone(220, 0.1, 'square', 0.16, 90);
      noise(0.06, 0.18, 1200);
    },
    hurt() {
      tone(160, 0.25, 'sawtooth', 0.2, 60);
    },
    growl() {
      tone(85, 0.7, 'sawtooth', 0.1, 55);
    },
    wolfDie() {
      tone(300, 0.4, 'sawtooth', 0.14, 50);
    },
    fireLit() {
      noise(0.5, 0.14, 700);
      tone(196, 0.3, 'sine', 0.12, 392);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sine', 0.18), i * 130));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.16), i * 160));
    },
    dawn() {
      [440, 554, 659].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'sine', 0.1), i * 110));
    },
  };
}
