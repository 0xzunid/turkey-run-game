// Turkey Run: all sound is synthesised with WebAudio — no audio files,
// no network. One clear job: gobbles, chirps, thuds and fanfares.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, when = 0, lowpass = 1200) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + when;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    // Call from the first user gesture; browsers block audio before it.
    unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') c.resume();
    },
    setMuted(m) {
      muted = m;
    },
    isMuted() {
      return muted;
    },
    // The turkey's war-cry: three descending clucks.
    gobble() {
      tone(520, 0.09, 'square', 0.22, 0, 380);
      tone(460, 0.09, 'square', 0.22, 0.1, 330);
      tone(400, 0.14, 'square', 0.24, 0.2, 260);
    },
    // A soft hop chirp.
    hop() {
      tone(620, 0.08, 'sine', 0.16, 0, 880);
    },
    // Corn picked up: bright two-note chirp, higher with the combo.
    pickup(combo = 0) {
      const base = 740 + Math.min(combo, 6) * 40;
      tone(base, 0.07, 'sine', 0.2);
      tone(base * 1.335, 0.1, 'sine', 0.2, 0.06);
    },
    // Pumpkin pie: a warm little arpeggio.
    pie() {
      tone(523, 0.09, 'triangle', 0.22);
      tone(659, 0.09, 'triangle', 0.22, 0.08);
      tone(784, 0.14, 'triangle', 0.24, 0.16);
    },
    // Golden feather: a sparkle.
    feather() {
      tone(880, 0.08, 'sine', 0.18);
      tone(1174, 0.08, 'sine', 0.18, 0.07);
      tone(1568, 0.16, 'sine', 0.18, 0.14);
    },
    // Hitting an oven or a knife: a dull thud plus a scrape.
    hit() {
      noise(0.18, 0.5, 0, 700);
      tone(140, 0.2, 'sawtooth', 0.28, 0, 60);
    },
    // The farmer lunges: a low warning grumble.
    farmerClose() {
      tone(180, 0.25, 'sawtooth', 0.2, 0, 110);
      tone(180, 0.25, 'sawtooth', 0.2, 0.28, 110);
    },
    // Caught: a sad descending slide.
    caught() {
      tone(392, 0.22, 'triangle', 0.26, 0, 330);
      tone(330, 0.22, 'triangle', 0.26, 0.2, 277);
      tone(262, 0.4, 'triangle', 0.28, 0.4, 196);
      noise(0.3, 0.2, 0.4, 500);
    },
    // Escaped: a little Thanksgiving fanfare.
    escaped() {
      const notes = [523, 659, 784, 1046, 784, 1046];
      notes.forEach((n, i) => tone(n, 0.16, 'triangle', 0.24, i * 0.11));
      tone(1318, 0.4, 'triangle', 0.22, 0.7);
    },
    // Knife whoosh as one drops in.
    whoosh() {
      noise(0.16, 0.22, 0, 2400);
    },
  };
}
