import { Music } from './music.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAUNTS = ['Хм. Не.', 'Студено.', 'Само едно пиле знае отговора.', 'Пак. Вярвам в теб.'];
const ITER = 310000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);
const norm = (s) => s.normalize('NFC').toLowerCase().replace(/[^\p{L}]/gu, '');

let payloadP = null;
function getPayload() {
  if (!payloadP) {
    payloadP = fetch('payload.bin', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error('payload'); return r.arrayBuffer(); });
    payloadP.catch(() => { payloadP = null; });
  }
  return payloadP;
}
getPayload().catch(() => {});
const LOAD_FAIL = 'Нещо не се зареди. Провери интернета и опитай пак.';
const sceneP = import('./scene.js').catch((e) => { console.warn('scene unavailable'); return null; });

const gate = $('#gate'), form = $('#gate-form'), word = $('#word'), btn = $('#gate-btn'), taunt = $('#taunt');
let tauntIdx = 0, busy = false, solved = false;

function growInput() { word.style.width = Math.min(Math.max(6.2, word.value.length * 0.95 + 1.5), 40) + 'ch'; }
word.addEventListener('input', growInput);
addEventListener('pointerdown', () => Music.unlock(), { once: true, passive: true });

async function decrypt(pw, raw) {
  const buf = new Uint8Array(raw);
  const salt = buf.slice(0, 16), iv = buf.slice(16, 28), ct = buf.slice(28);
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  try {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
    return JSON.parse(new TextDecoder().decode(plain));
  } catch (e) { return null; }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (busy || solved) return;
  Music.unlock();
  const typed = word.value.trim();
  busy = true; btn.disabled = true;
  let data = null;
  const pw = norm(typed);
  let raw = null;
  try { raw = await getPayload(); } catch (err) { raw = null; }
  if (!raw) {
    busy = false; btn.disabled = false;
    taunt.textContent = LOAD_FAIL;
    word.focus();
    return;
  }
  if (pw) { try { data = await decrypt(pw, raw); } catch (err) { data = null; } }
  busy = false; btn.disabled = false;
  if (!data) {
    taunt.textContent = TAUNTS[tauntIdx++ % TAUNTS.length];
    form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
    word.focus();
    return;
  }
  solved = true;
  unlockSequence(pw, data);
});

function fishSvg(size, color) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('class', 'fx-fish');
  s.setAttribute('width', size); s.setAttribute('height', size * 0.6);
  s.setAttribute('viewBox', '0 0 40 24');
  s.style.color = color;
  s.innerHTML = '<use href="#fish"/>';
  return s;
}

async function unlockSequence(typed, data) {
  const rect = word.getBoundingClientRect();
  const cs = getComputedStyle(word);
  gate.classList.add('won');
  word.blur();
  Music.chime();
  const echoes = $('#echoes');
  if (!RM) {
    [[0.82, 0.7, 26, -34], [0.66, 0.46, 54, -66], [0.5, 0.26, 86, -104]].forEach(([sc, op, dx, dy], i) => {
      const el = document.createElement('div');
      el.className = 'echo'; el.textContent = typed + '…';
      el.style.left = rect.left + 'px'; el.style.top = rect.top + 'px'; el.style.fontSize = cs.fontSize;
      el.style.transformOrigin = '0 50%';
      echoes.appendChild(el);
      el.animate([
        { opacity: 0, transform: 'translate(0,0) scale(1)' },
        { opacity: op, transform: `translate(${dx * 0.35}px,${dy * 0.35}px) scale(${(1 + sc) / 2})`, offset: 0.25 },
        { opacity: 0, transform: `translate(${dx}px,${dy}px) scale(${sc})` },
      ], { duration: 1900, delay: 150 + i * 480, easing: 'ease-out', fill: 'both' });
    });
    // school of fish crossing the screen once
    const vw = innerWidth, vh = innerHeight;
    const cols = ['#F58CA6', '#FFC866', '#F6F1F4', '#9FD3F2', '#F58CA6', '#FFC866'];
    const order = [[0, 0], [1, -1], [1, 1], [2, -2], [2, 0], [2, 2], [3, -1], [3, 1], [4, 0], [3, -3], [4, -2], [4, 2]];
    const baseY = vh * 0.42;
    order.forEach(([row, lane], i) => {
      const size = rand(26, 44) * (1 - row * 0.06);
      const f = fishSvg(size, cols[i % cols.length]);
      document.body.appendChild(f);
      const y0 = baseY + lane * vh * 0.075 + rand(-8, 8);
      const dur = 3600 + rand(-200, 300), amp = rand(8, 16), ph = rand(0, 6);
      const kf = [];
      for (let k = 0; k <= 12; k++) {
        const p = k / 12;
        kf.push({ transform: `translate(${-80 + p * (vw + 160)}px, ${y0 + Math.sin(p * 9 + ph) * amp}px) rotate(${Math.cos(p * 9 + ph) * 9}deg)`, offset: p });
      }
      f.animate(kf, { duration: dur, delay: 450 + row * 210 + rand(0, 120), easing: 'linear', fill: 'both' }).finished.then(() => f.remove()).catch(() => f.remove());
    });
  }
  const t0 = performance.now();
  const reveal = reveal_(data);
  await sleep(RM ? 500 : 3500 - (performance.now() - t0));
  await reveal;
  gate.classList.add('out');
  $('#app').hidden = false;
  $('#app').animate([{ opacity: 0 }, { opacity: 1 }], { duration: RM ? 400 : 1100, easing: 'ease', fill: 'backwards' });
  word.value = '';
  document.body.classList.add('ready');
  await sleep(1100);
  gate.hidden = true;
  echoes.remove();
}

async function reveal_(data) {
  const app = $('#app');
  app.innerHTML = data.html;
  const urls = {};
  await Promise.all(Object.entries(data.assets).map(async ([k, v]) => { urls[k] = URL.createObjectURL(await (await fetch(v)).blob()); }));
  $$('[data-asset]', app).forEach((img) => { img.src = urls[img.dataset.asset]; });
  const cfg = JSON.parse($('#cfg', app).textContent);
  buildStamps(app);
  setupEnvelope(app);
  setupSunday(app);
  setupFinale(app, cfg);
  setupSound(app, cfg);
  const sc = await sceneP;
  if (sc) { try { await sc.init({ canvas: $('#gl'), carUrl: urls['chicks-car'], reduced: RM }); } catch (e) { console.warn('scene init failed', e && e.stack || e); } }
}

function buildStamps(app) {
  $$('.stamp', app).forEach((el) => {
    const l1 = el.dataset.l1, l2 = el.dataset.l2;
    const waves = [34, 46, 58, 70].map((y) => `<path d="M108 ${y}q6-7 12 0t12 0t12 0t12 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`).join('');
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', `${l1}, ${l2}`);
    el.innerHTML = `<svg viewBox="0 0 170 104" aria-hidden="true" focusable="false"><circle cx="52" cy="52" r="50" fill="rgba(246,241,244,.93)" stroke="currentColor" stroke-width="3"/><circle cx="52" cy="52" r="44" fill="none" stroke="currentColor" stroke-width="1.1" stroke-dasharray="2.5 3"/><text x="52" y="49" text-anchor="middle" font-family="Sofia Sans, sans-serif" font-size="12.8" font-weight="700" fill="currentColor">${l1}</text><text x="52" y="67" text-anchor="middle" font-family="Sofia Sans, sans-serif" font-size="12.8" font-weight="600" fill="currentColor">${l2}</text>${waves}</svg>`;
  });
}

function setupEnvelope(app) {
  const env = $('#env-btn', app), stage = $('#envelope', app);
  let opened = false;
  env.addEventListener('click', () => {
    if (opened) return;
    opened = true;
    env.classList.add('open');
    env.setAttribute('aria-expanded', 'true');
    Music.start();
    const snd = $('#snd', app); snd.hidden = false;
    setTimeout(() => {
      stage.classList.add('done');
      document.body.classList.remove('locked');
      document.documentElement.classList.remove('locked');
      $('#letter', app).scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
    }, RM ? 900 : 1900);
  });
}

function setupSound(app, cfg) {
  const b = $('#snd', app);
  const paint = () => { b.classList.toggle('muted', Music.muted); b.setAttribute('aria-label', Music.muted ? cfg.sndOff : cfg.sndOn); };
  b.addEventListener('click', () => { Music.setMuted(!Music.muted); paint(); });
  paint();
}

const state = { choice: null };
function setupSunday(app) {
  const btns = $$('.choice', app);
  const hint = $('.choice-hint', app), saved = $('.saved', app);
  btns.forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.choice;
    state.choice = k;
    btns.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    hint.hidden = true;
    $$('.choice-pane', app).forEach((p) => { p.hidden = p.dataset.pane !== k; });
    saved.textContent = b.dataset.saved; saved.hidden = false;
    dispatchEvent(new CustomEvent('sunday-choice', { detail: k }));
  }));
}

function bits(x, y) {
  if (RM) return;
  const fx = $('#fx');
  const cols = ['#F58CA6', '#FFC866', '#F6F1F4', '#8E1F3C', '#9FD3F2'];
  for (let i = 0; i < 38; i++) {
    const heart = i % 3 !== 2;
    const size = rand(18, 40);
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('class', 'fx-bit');
    s.setAttribute('width', size); s.setAttribute('height', heart ? size * 0.92 : size * 0.6);
    s.setAttribute('viewBox', heart ? '0 0 24 22' : '0 0 40 24');
    s.style.color = cols[i % cols.length];
    s.innerHTML = `<use href="#${heart ? 'heart' : 'fish'}"/>`;
    fx.appendChild(s);
    const a = rand(-Math.PI, 0), v = rand(110, 330);
    const dx = Math.cos(a) * v, dy = Math.sin(a) * v;
    const rot = rand(-60, 60);
    s.animate([
      { transform: `translate(${x}px,${y}px) scale(.3) rotate(0deg)`, opacity: 1 },
      { transform: `translate(${x + dx}px,${y + dy}px) scale(1) rotate(${rot * 0.6}deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${x + dx * 1.15}px,${y + dy + 220}px) scale(.9) rotate(${rot}deg)`, opacity: 0 },
    ], { duration: rand(1500, 2200), easing: 'cubic-bezier(.2,.7,.4,1)', delay: rand(0, 220), fill: 'both' }).finished.then(() => s.remove()).catch(() => s.remove());
  }
}

function setupFinale(app, cfg) {
  const yes = $('#yes', app), no = $('#no', app), ask = $('#ask', app), done = $('#done', app), share = $('#share', app), fin = $('#finale', app);
  let n = 0, final = false, armedAt = 0, lastHit = 0, running = false, answered = false;

  const vp = () => {
    const v = window.visualViewport;
    return v ? { x: v.offsetLeft, y: v.offsetTop, w: v.width, h: v.height } : { x: 0, y: 0, w: innerWidth, h: innerHeight };
  };
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
  document.body.appendChild(probe);
  const insets = () => { const s = getComputedStyle(probe); return { t: parseFloat(s.paddingTop) || 0, r: parseFloat(s.paddingRight) || 0, b: parseFloat(s.paddingBottom) || 0, l: parseFloat(s.paddingLeft) || 0 }; };
  const hit = (a, b, pad) => !(a.right + pad < b.left || a.left - pad > b.right || a.bottom + pad < b.top || a.top - pad > b.bottom);
  const snd = () => $('#snd', app);
  // allowed box for the button's top-left corner, given its measured size
  function bounds(w, h) {
    const v = vp(), s = insets(), m = 10;
    const sb = snd(); let top = v.y + s.t + m;
    if (sb && !sb.hidden) top = Math.max(top, sb.getBoundingClientRect().bottom + m); // stay below the sound button
    return { x0: v.x + s.l + m, x1: v.x + v.w - s.r - m - w, y0: top, y1: v.y + v.h - s.b - m - h };
  }
  function ok(l, t, w, h) {
    const b = bounds(w, h);
    if (l < b.x0 - 0.5 || l > b.x1 + 0.5 || t < b.y0 - 0.5 || t > b.y1 + 0.5) return false;
    const r = { left: l, top: t, right: l + w, bottom: t + h };
    if (hit(r, yes.getBoundingClientRect(), 16)) return false;
    const sb = snd(); if (sb && !sb.hidden && hit(r, sb.getBoundingClientRect(), 8)) return false;
    return true;
  }
  // choose a position for the CURRENT size of the button (call after the label changed)
  function place(minDist) {
    const w = no.offsetWidth, h = no.offsetHeight, b = bounds(w, h);
    const cl = parseFloat(no.style.left) || 0, ct = parseFloat(no.style.top) || 0;
    for (let i = 0; i < 120; i++) {
      const l = b.x0 + Math.random() * Math.max(0, b.x1 - b.x0), t = b.y0 + Math.random() * Math.max(0, b.y1 - b.y0);
      if (!ok(l, t, w, h)) continue;
      if (minDist && Math.hypot(l - cl, t - ct) < minDist) continue;
      no.style.left = l + 'px'; no.style.top = t + 'px'; return;
    }
    // fallback: clamp into the box (may touch Да! only on tiny screens)
    no.style.left = Math.min(Math.max(cl, b.x0), Math.max(b.x0, b.x1)) + 'px';
    no.style.top = Math.min(Math.max(ct, b.y0), Math.max(b.y0, b.y1)) + 'px';
  }
  function refit() {
    if (!running) return;
    const w = no.offsetWidth, h = no.offsetHeight;
    const l = parseFloat(no.style.left) || 0, t = parseFloat(no.style.top) || 0;
    if (!ok(l, t, w, h)) place(0);
  }
  function dodge(ev) {
    if (final || answered) return;
    const now = performance.now();
    if (now - lastHit < 280) return;
    lastHit = now;
    if (ev && ev.type === 'pointerdown') ev.preventDefault();
    no.textContent = cfg.noLabels[Math.min(n, cfg.noLabels.length - 1)];
    n++;
    if (!running) { running = true; const r = no.getBoundingClientRect(); no.classList.add('run'); no.style.left = r.left + 'px'; no.style.top = r.top + 'px'; void no.offsetWidth; }
    if (n >= cfg.noLabels.length) { final = true; armedAt = now; no.style.transition = 'none'; refit(); return; }
    place(110);
  }
  no.addEventListener('pointerdown', dodge);
  no.addEventListener('touchstart', (e) => { dodge(e); if (!final) e.preventDefault(); }, { passive: false });
  no.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') dodge(e); });
  no.addEventListener('click', (e) => { if (final && performance.now() - armedAt > 450) onYes(no); else e.preventDefault(); });
  yes.addEventListener('click', () => onYes(yes));
  addEventListener('resize', refit);
  if (window.visualViewport) visualViewport.addEventListener('resize', refit);
  new IntersectionObserver(([en]) => { no.style.visibility = en.isIntersecting ? '' : 'hidden'; }, { threshold: 0 }).observe(fin);

  function onYes(src) {
    if (answered) return;
    answered = true;
    const r = src.getBoundingClientRect();
    bits(r.left + r.width / 2, r.top + r.height / 2);
    ask.hidden = true; done.hidden = false;
    done.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' });
    done.focus({ preventScroll: true });
  }

  share.addEventListener('click', async () => {
    const text = cfg.share[state.choice || 'none'];
    if (navigator.share) {
      try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
      const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
      try { ok = document.execCommand('copy'); } catch (e2) { /* ignore */ } t.remove();
    }
    if (ok) share.textContent = cfg.copied;
  });
}
