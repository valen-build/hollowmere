// Every sound is synthesised with Web Audio: the whoosh of a cast, the plop of the lure, the tick of
// a nibble, the bloop of a bite, splashes, the reel's clicking (faster and higher under tension),
// a line's twang as it snaps, the jingle of a catch, and the lake around you: lapping water, birds
// by day and crickets by night. Nothing is loaded.

export function createAudio() {
  let ac = null;
  let master = null;
  let noiseBuffer = null;
  let ambience = null;
  let reelClock = 0;
  let chirpClock = 2;

  function unlock() {
    if (ac !== null) {
      if (ac.state === 'suspended') ac.resume();
      return;
    }
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    ac = new Context();
    master = ac.createGain();
    master.gain.value = 0.55;
    master.connect(ac.destination);
    noiseBuffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < data.length; i += 1) {
      const white = Math.random() * 2 - 1;
      brown = (brown + 0.02 * white) / 1.02;
      data[i] = i % 2 === 0 ? white : brown * 3.5;
    }
    startAmbience();
  }

  function noise(duration, filterType, freq, gain, when = 0, q = 1) {
    if (!ac) return null;
    const t = ac.currentTime + when;
    const src = ac.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ac.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, t);
    filter.Q.value = q;
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + duration);
    src.connect(filter).connect(g).connect(master);
    src.start(t, Math.random() * 1.5);
    src.stop(t + duration + 0.05);
    return filter;
  }

  function tone(type, from, to, duration, gain, when = 0) {
    if (!ac) return;
    const t = ac.currentTime + when;
    const osc = ac.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + duration);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, t + duration);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  }

  function splash(size) {
    const filter = noise(0.35 + size * 0.004, 'bandpass', 1400, 0.25 + Math.min(0.35, size * 0.004), 0, 0.8);
    if (filter) filter.frequency.exponentialRampToValueAtTime(400, ac.currentTime + 0.3);
    tone('sine', 260, 90, 0.18, 0.15);
  }

  function startAmbience() {
    const src = ac.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const g = ac.createGain();
    g.gain.value = 0.05;
    const lfo = ac.createOscillator();
    lfo.frequency.value = 0.17;
    const lfoGain = ac.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(g.gain);
    src.connect(filter).connect(g).connect(master);
    src.start();
    lfo.start();
    ambience = g;
  }

  const SOUNDS = {
    cast: () => {
      const f = noise(0.4, 'bandpass', 600, 0.18, 0, 1.4);
      if (f) f.frequency.exponentialRampToValueAtTime(2400, ac.currentTime + 0.35);
    },
    land: () => {
      tone('sine', 420, 140, 0.16, 0.22);
      noise(0.12, 'highpass', 1800, 0.08);
    },
    nibble: () => tone('triangle', 1300, 900, 0.05, 0.12),
    bite: () => {
      tone('sine', 520, 85, 0.3, 0.35);
      splash(12);
    },
    hook: () => {
      tone('sawtooth', 220, 660, 0.12, 0.12);
      splash(20);
    },
    leap: () => splash(50),
    splash: () => splash(80),
    landed: () => {
      [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, 0.22, 0.16, i * 0.09));
      splash(20);
    },
    snapped: () => {
      tone('sawtooth', 1500, 160, 0.4, 0.16);
      noise(0.08, 'highpass', 3000, 0.2);
    },
    threw: () => [392, 311].forEach((f, i) => tone('triangle', f, f * 0.98, 0.25, 0.14, i * 0.16)),
    snagged: () => [330, 262].forEach((f, i) => tone('triangle', f, f * 0.97, 0.25, 0.14, i * 0.16)),
    spook: () => noise(0.18, 'bandpass', 900, 0.12),
    stolen: () => tone('sine', 700, 300, 0.12, 0.1),
    twitch: () => noise(0.06, 'bandpass', 2200, 0.08),
    jerk: () => noise(0.06, 'bandpass', 1600, 0.06),
    coin: () => [1318, 1760].forEach((f, i) => tone('sine', f, f, 0.18, 0.12, i * 0.07)),
    click: () => tone('triangle', 900, 700, 0.04, 0.08),
    mood: () => {},
  };

  return {
    unlock,
    play(event) {
      if (!ac) return;
      const sound = SOUNDS[event.type];
      if (sound) sound(event);
      if (event.type === 'mood' && event.mood === 'run') noise(0.5, 'bandpass', 2600, 0.06, 0, 4);
    },
    /** Called each frame: the reel's ticks while reeling, and birdsong or crickets by the hour. */
    update(dt, reeling, tension, light) {
      if (!ac) return;
      if (reeling) {
        reelClock -= dt;
        if (reelClock <= 0) {
          reelClock = 0.075 - Math.min(0.04, tension * 0.03);
          tone('square', 1800 + tension * 900, 1500, 0.02, 0.035);
        }
      }
      chirpClock -= dt;
      if (chirpClock <= 0) {
        chirpClock = 1.5 + Math.random() * 3.5;
        if (light > 0.55) {
          const base = 2200 + Math.random() * 1400;
          for (let i = 0; i < 3; i += 1) tone('sine', base, base * 1.3, 0.07, 0.025, i * 0.1);
        } else if (light < 0.35) {
          for (let i = 0; i < 4; i += 1) tone('sine', 4400, 4300, 0.03, 0.012, i * 0.06);
        }
      }
      if (ambience) ambience.gain.value = 0.05;
    },
  };
}
