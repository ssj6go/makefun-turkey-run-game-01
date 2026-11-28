// All sound is synthesised with WebAudio: short oscillator and noise blips,
// so the game ships no audio files and makes no network request. The context
// is created on the first user gesture; until then every call is a no-op.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freqStart, freqEnd, seconds, type, volume, when = 0) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  function noise(seconds, volume, lowpass) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const t0 = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(t0);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    // Two quick descending gobbles: the turkey's own voice.
    gobble() { tone(420, 240, 0.09, 'square', 0.12); tone(360, 180, 0.12, 'square', 0.12, 0.11); },
    jump() { tone(280, 620, 0.16, 'sine', 0.16); },
    land() { noise(0.07, 0.08, 500); },
    pickup() { tone(660, 660, 0.07, 'triangle', 0.14); tone(990, 990, 0.1, 'triangle', 0.14, 0.07); },
    hit() { noise(0.22, 0.25, 900); tone(180, 60, 0.25, 'sawtooth', 0.16); },
    hide() { tone(500, 300, 0.2, 'sine', 0.1); },
    found() { tone(300, 900, 0.18, 'square', 0.12); },
    // A short rising fanfare for slipping through the forest gate.
    fanfare() {
      [523, 659, 784, 1047].forEach((freq, i) => tone(freq, freq, 0.22, 'triangle', 0.16, i * 0.13));
    },
    // A falling sting for the farmer's grab.
    sting() { tone(392, 392, 0.2, 'sawtooth', 0.14); tone(311, 311, 0.2, 'sawtooth', 0.14, 0.2); tone(233, 110, 0.5, 'sawtooth', 0.16, 0.4); },
  };
}
