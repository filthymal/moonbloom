// MOONBLOOM audio — all synthesized Web Audio on buses (no Phaser, no
// audio files): a soft night pad + plucked-note loop, and one-shot SFX.
// Pitch varies slightly on repeats. Music ducks while a shrine credit
// shimmer plays.
export function createAudio() {
  let ctx = null;
  let master = null;
  let musicBus = null;
  let sfxBus = null;
  let padNodes = null;
  let musicTimer = null;
  let muted = false;
  let duckUntil = 0;
  const PLUCK_SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24]; // minor pentatonic
  let pluckStep = 0;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(ctx.destination);
      musicBus = ctx.createGain();
      musicBus.gain.value = 0.32;
      musicBus.connect(master);
      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.6;
      sfxBus.connect(master);
      startPad();
      startPlucks();
      return true;
    } catch {
      return false;
    }
  }

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function startPad() {
    // Two detuned triangle oscillators through a lowpass = soft night pad.
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    const gain = ctx.createGain();
    gain.gain.value = 0.05;
    filter.connect(gain);
    gain.connect(musicBus);
    const oscs = [57, 60, 64].map((m, i) => {
      const o = ctx.createOscillator();
      o.type = i === 2 ? 'sine' : 'triangle';
      o.frequency.value = midiToFreq(m);
      o.detune.value = i === 1 ? 4 : -3;
      o.connect(filter);
      o.start();
      return o;
    });
    padNodes = { oscs, gain };
  }

  function startPlucks() {
    // A slow plucked-note loop, one note every ~0.9s, wandering the scale.
    const tick = () => {
      if (!ctx) return;
      const now = ctx.currentTime;
      const ducked = now < duckUntil;
      const m = 69 + PLUCK_SCALE[pluckStep % PLUCK_SCALE.length] + (Math.random() < 0.2 ? 12 : 0);
      pluckStep += 1 + (Math.random() < 0.3 ? 1 : 0);
      pluck(midiToFreq(m), now, ducked ? 0.05 : 0.11, 1.4);
      musicTimer = window.setTimeout(tick, 750 + Math.random() * 450);
    };
    musicTimer = window.setTimeout(tick, 400);
  }

  function pluck(freq, when, vol, dur) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq * (1 + (Math.random() - 0.5) * 0.01);
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = freq * 2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    const g2 = ctx.createGain();
    g2.gain.value = 0.25;
    o.connect(g);
    o2.connect(g2);
    g2.connect(g);
    g.connect(musicBus);
    o.start(when);
    o2.start(when);
    o.stop(when + dur + 0.05);
    o2.stop(when + dur + 0.05);
  }

  function tone(freq, dur, type = 'sine', vol = 0.2, when = 0, slideTo = null) {
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(sfxBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function noise(dur, vol = 0.15, filterFreq = 1200, when = 0) {
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f);
    f.connect(g);
    g.connect(sfxBus);
    src.start(t);
  }

  const sfx = {
    splash() { ensure(); noise(0.25, 0.22, 900); tone(320, 0.18, 'sine', 0.08, 0, 140); },
    pop() { ensure(); tone(520 + Math.random() * 120, 0.09, 'triangle', 0.22, 0, 880); },
    thud() { ensure(); tone(110, 0.14, 'sine', 0.3, 0, 55); noise(0.08, 0.1, 300); },
    chime(mult = 1) {
      ensure();
      const base = 660 * Math.pow(1.059, Math.min(mult, 8) - 1);
      [0, 4, 7].forEach((iv, i) => tone(base * Math.pow(2, iv / 12), 0.5, 'sine', 0.16, i * 0.06));
    },
    hoot() { ensure(); tone(330, 0.16, 'sine', 0.2); tone(280, 0.22, 'sine', 0.2, 0.2); },
    mew() { ensure(); tone(620, 0.22, 'sine', 0.14, 0, 940); tone(880, 0.18, 'sine', 0.1, 0.12, 660); },
    shimmer() {
      ensure();
      if (ctx) duckUntil = ctx.currentTime + 0.9;
      [880, 1108, 1318, 1760].forEach((f, i) => tone(f, 0.7, 'sine', 0.12, i * 0.07));
    },
    denied() { ensure(); tone(180, 0.12, 'square', 0.08, 0, 140); },
    coin() { ensure(); tone(988, 0.1, 'triangle', 0.18); tone(1319, 0.16, 'triangle', 0.18, 0.07); },
    shoo() { ensure(); noise(0.15, 0.18, 2400); tone(700, 0.1, 'sine', 0.12, 0, 1200); },
  };

  return {
    unlock() { ensure(); },
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.9;
      return muted;
    },
    sfx,
    dispose() {
      if (musicTimer) window.clearTimeout(musicTimer);
      if (padNodes) padNodes.oscs.forEach((o) => { try { o.stop(); } catch { /* already stopped */ } });
      if (ctx) void ctx.close();
      ctx = null;
    },
  };
}
