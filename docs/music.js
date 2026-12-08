// WebAudio music box: "We Wish You a Merry Christmas" (traditional), no audio files.
const F = { D: 587.33, E: 659.25, 'F#': 739.99, G: 783.99, A: 880, B: 987.77, C2: 1046.5, D2: 1174.66 };
const Q = 60 / 104; // quarter note in seconds
const LEN = { q: 1, e: 0.5, h: 2, hd: 3 };

// [pitch, length] ; '|' markers are bars (bass plays on the first note after each marker)
const VERSE = 'D:q | G:q G:e A:e G:e F#:e | E:q E:q E:q | A:q A:e B:e A:e G:e | F#:q D:q D:q | B:q B:e C2:e B:e A:e | G:q E:q D:e D:e | E:q A:q F#:q | G:h';
const REFRAIN = 'D:q | G:q G:q G:q | F#:h F#:q | G:q F#:q E:q | D:h A:q | B:q A:q G:q | D2:q D:q D:e D:e | E:q A:q F#:q | G:h';
// two octaves below the melody pitch class
const BASS = { G: 196, C: 261.63, A: 220, D: 146.83, B: 246.94, E: 164.81 };
const BASS_VERSE = 'G C A D B E D G'.split(' ');
const BASS_REFRAIN = 'G D D D G G D G'.split(' ');

function parse(src, bass) {
  const ev = [];
  let t = 0, bar = -1;
  for (const bt of src.split('|')) {
    const notes = bt.trim().split(/\s+/);
    let first = true;
    for (const n of notes) {
      const [p, l] = n.split(':');
      if (first && bar >= 0) ev.push({ t, f: BASS[bass[bar]], bass: true });
      first = false;
      ev.push({ t, f: F[p], d: LEN[l] * Q });
      t += LEN[l] * Q;
    }
    bar++;
  }
  return { ev, len: t };
}
const parts = [parse(VERSE, BASS_VERSE), parse(REFRAIN, BASS_REFRAIN), parse(VERSE, BASS_VERSE)];
const SONG = [];
let songLen = 0;
for (const p of parts) { for (const e of p.ev) SONG.push({ ...e, t: e.t + songLen }); songLen += p.len; }
const LOOP = songLen + 3; // 3 s of silence

let ctx = null, master = null, send = null, chimeBus = null;
let started = false, muted = false, timer = 0, nextLoop = 0, idx = 0;
const MASTER = 0.18;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* ignore */ }
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 3800; lp.Q.value = 0.5;
  lp.connect(master); master.connect(ctx.destination);
  // music-box bus with feedback delay
  send = ctx.createGain();
  const dl = ctx.createDelay(1); dl.delayTime.value = 0.33;
  const fb = ctx.createGain(); fb.gain.value = 0.25;
  send.connect(lp); send.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(lp);
  // chime bus: longer, clearly audible echo
  chimeBus = ctx.createGain();
  const cd = ctx.createDelay(1); cd.delayTime.value = 0.29;
  const cf = ctx.createGain(); cf.gain.value = 0.55;
  const cg = ctx.createGain(); cg.gain.value = 0.35;
  chimeBus.connect(ctx.destination); chimeBus.connect(cd); cd.connect(cf); cf.connect(cd); cd.connect(cg); cg.connect(ctx.destination);
  return ctx;
}

function note(bus, f, t, dur, gain, bassNote) {
  const partials = bassNote ? [[1, 1]] : [[1, 1], [2, 0.32], [3.01, 0.14]];
  for (const [m, a] of partials) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * m;
    const g = ctx.createGain();
    const peak = gain * a;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (bassNote ? 1.3 : 1.6));
    o.connect(g); g.connect(bus);
    o.start(t); o.stop(t + 1.8);
  }
}

function pump() {
  if (!ctx || ctx.state === 'closed') return;
  const horizon = ctx.currentTime + 1.2;
  while (true) {
    const e = SONG[idx];
    const at = nextLoop + e.t;
    if (at > horizon) break;
    if (at >= ctx.currentTime - 0.05) note(send, e.f, Math.max(at, ctx.currentTime), e.d, e.bass ? 0.5 : 0.8, e.bass);
    idx++;
    if (idx >= SONG.length) { idx = 0; nextLoop += LOOP; }
  }
}

export const Music = {
  unlock() { const c = ensure(); if (c && c.state === 'suspended') c.resume(); return !!c; },
  chime() {
    if (!this.unlock()) return;
    const prev = master.gain.value;
    const t = ctx.currentTime + 0.05;
    [F.G, F.B, F.D2].forEach((f, i) => note(chimeBus, f, t + i * 0.2, 1, 0.22, false));
    return prev;
  },
  start() {
    if (!this.unlock() || started) return;
    started = true;
    nextLoop = ctx.currentTime + 0.2; idx = 0;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.gain.linearRampToValueAtTime(muted ? 0 : MASTER, ctx.currentTime + 1);
    pump();
    timer = setInterval(pump, 250);
  },
  setMuted(m) {
    muted = m;
    if (!ctx) return;
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(m ? 0 : MASTER, t + 0.25);
  },
  get muted() { return muted; },
  get started() { return started; },
};

document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend(); else if (started || ctx.state === 'suspended') ctx.resume();
});
