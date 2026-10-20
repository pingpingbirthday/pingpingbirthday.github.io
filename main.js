/* =========================================================================
   main.js —— 逻辑。文案都在 content.js，这里只负责"怎么出现"。
   所有视觉（彩带、气球、蛋糕、蜡烛）都是代码画的，0 张图片。
   ========================================================================= */
(() => {
'use strict';

const C = window.BIRTHDAY || {};
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const get = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), C);

let confettiBurst = () => {};

/* ── 0. 标题 & 静态文案 ──────────────────────────────── */
if (C.title) document.title = C.title;

function fillStatic() {
  $$('[data-c]').forEach((el) => {
    const v = get(el.dataset.c);
    if (typeof v === 'string') el.innerHTML = v;
  });
}

/* ── 1. 声音：用 Web Audio 现场合成的小铃铛（0 个音频文件） ── */
let AC = null, master = null, soundOn = true;
const SCALE = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66];

function ensureAudio() {
  if (AC) return true;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return false;
  AC = new Ctor();
  master = AC.createGain();
  master.gain.value = 0.18;
  master.connect(AC.destination);
  return true;
}

function chime(note, delay) {
  if (!soundOn || !ensureAudio()) return;
  if (AC.state === 'suspended') { try { AC.resume(); } catch (e) {} }

  const f = SCALE[((note % SCALE.length) + SCALE.length) % SCALE.length];
  const t = AC.currentTime + (delay || 0);

  const o1 = AC.createOscillator(); o1.type = 'sine'; o1.frequency.value = f;
  const o2 = AC.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2.01;
  const g2 = AC.createGain(); g2.gain.value = 0.22;

  const g = AC.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(1, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0008, t + 1.1);

  o1.connect(g);
  o2.connect(g2); g2.connect(g);
  g.connect(master);

  o1.start(t); o2.start(t);
  o1.stop(t + 1.2); o2.stop(t + 1.2);
}

function melody(notes) {
  notes.forEach((n, i) => chime(n, i * 0.1));
}

function initSoundBtn() {
  const btn = $('#sound');
  if (!btn) return;
  btn.setAttribute('aria-pressed', 'true');
  btn.setAttribute('aria-label', '关闭声音');
  btn.addEventListener('click', () => {
    soundOn = !soundOn;
    btn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    btn.setAttribute('aria-label', soundOn ? '关闭声音' : '打开声音');
    if (soundOn) chime(4);
  });
}

/* ── 2. 各种列表 ─────────────────────────────────────── */
function li(html, cls) {
  const el = document.createElement('li');
  if (cls) el.className = cls;
  if (html != null) el.innerHTML = html;
  return el;
}
function stagger(el, i, step) {
  el.style.transitionDelay = (i * (step || 0.1)).toFixed(2) + 's';
}

function renderLists() {
  const hints = $('#gateHints');
  if (hints && C.gate) C.gate.hints.forEach((h) => hints.appendChild(li(h)));

  const keys = $('#keys');
  if (keys && C.keywords) {
    C.keywords.keys.forEach((k, i) => {
      const el = li('<span class="w"></span><span class="c"></span>');
      el.querySelector('.w').textContent = k[0];
      el.querySelector('.c').textContent = k[1];
      stagger(el, i, 0.09);
      keys.appendChild(el);
    });
  }

  const ql = $('#quotesList');
  if (ql && C.quotes) {
    C.quotes.list.forEach((raw, i) => {
      const mark = raw.charAt(0) === '*';
      const text = mark ? raw.slice(1) : raw;
      const el = li(null, mark ? 'mark' : null);
      if (mark) {
        const hl = document.createElement('span');
        hl.className = 'hl';
        hl.textContent = text;
        el.appendChild(hl);
      } else {
        el.textContent = text;
      }
      stagger(el, i, 0.05);
      ql.appendChild(el);
    });
  }

  /* 圣诞三行文案 */
  const xl = $('#xmasLines');
  if (xl && C.day && C.day.xmas) {
    C.day.xmas.forEach((t) => {
      const p = document.createElement('p');
      p.className = 'xline';
      p.textContent = t;
      xl.appendChild(p);
    });
  }
}

/* ── 3. 标题拆字（"生日快乐"四个字弹进来） ───────────── */
function initPopText() {
  $$('[data-pop]').forEach((el) => {
    const text = el.textContent;
    el.textContent = '';
    Array.from(text).forEach((ch, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = ch === ' ' ? '\u00a0' : ch;
      s.style.transitionDelay = (0.1 * i).toFixed(2) + 's';
      el.appendChild(s);
    });
  });
}

/* ── 4. 序幕打字机 ───────────────────────────────────── */
function typewriter() {
  const el = $('#type');
  if (!el || !C.prologue) return;
  if (reduce) { el.innerHTML = C.prologue.join('<br>'); return; }

  const lines = C.prologue;
  const caret = '<span class="caret"></span>';
  let html = '', l = 0, c = 0;

  (function step() {
    if (l >= lines.length) { el.innerHTML = html; return; }
    if (c === 0 && l > 0) html += '<br>';
    html += lines[l][c];
    c += 1;
    el.innerHTML = html + caret;
    if (c >= lines[l].length) { l += 1; c = 0; window.setTimeout(step, 950); }
    else window.setTimeout(step, 115 + Math.random() * 85);
  })();
}

/* ── 5. 密码门 ───────────────────────────────────────── */
function initGate() {
  const form = $('#gateForm'), input = $('#gateInput'), msg = $('#gateMsg');
  if (!form) return;

  input.placeholder = (C.gate && C.gate.placeholder) || '她的生日是几号';
  let tries = 0;

  function shake() {
    if (reduce) return;
    input.animate(
      [{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' },
       { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }],
      { duration: 340, easing: 'ease-in-out' }
    );
  }

  function unlock(text) {
    if (msg) { msg.textContent = text || ''; msg.classList.add('warn'); }
    try { sessionStorage.setItem('bday:unlocked', '1'); } catch (e) {}
    document.body.classList.remove('locked');

    confettiBurst(80, window.innerWidth / 2, window.innerHeight * 0.42);
    melody([0, 2, 4]);

    window.setTimeout(() => {
      const day = $('#day');
      if (day) day.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      onScroll();
    }, reduce ? 0 : 900);
  }

  function check(raw) {
    const s = String(raw || '').trim();
    if (!s) return false;
    if (/摩羯/.test(s)) {
      unlock('（你输入的是星座，不是日子——不过没关系。）门开了。');
      return true;
    }
    let v = s.replace(/\s+/g, '');
    if (/二十[六6]|廿[六6]/.test(v)) v = '26';
    v = v.replace(/\D/g, '');
    if (!v) return false;
    const answers = (C.gate && C.gate.answer) || ['26'];
    if (answers.some((a) => v === a || v.endsWith(a))) {
      unlock((C.gate && C.gate.unlockMsg) || '门开了。');
      return true;
    }
    return false;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (check(input.value)) return;
    tries += 1;
    input.value = '';
    shake();
    if (msg) {
      msg.classList.remove('warn');
      msg.textContent = tries === 1 ? '再想想。'
        : ((C.gate && C.gate.hintAfter) || '再想想。');
    }
  });

  try {
    if (sessionStorage.getItem('bday:unlocked') === '1') {
      document.body.classList.remove('locked');
    }
  } catch (e) {}
}

/* ── 6. 逐屏出现 + 数字滚动 ─────────────────────────── */
const REVEAL = '.reveal,.hbd,.keys li,.quotes li';

function animateNums(root) {
  $$('.num', root).forEach((el) => {
    if (el.dataset.counted) return;
    const txt = el.textContent.trim();
    if (!/^\d+$/.test(txt)) return;
    el.dataset.counted = '1';
    const to = parseInt(txt, 10);
    if (reduce || to < 3) return;

    const dur = 1100, t0 = performance.now();
    (function tick(now) {
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(to * e));
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = txt;
    })(t0);
  });
}

/* 圣诞分镜：滚到就播一次，礼盒落进手里时撒一把彩带 */
let xmasDone = false;
function updateXmas() {
  if (xmasDone) return;
  const scene = $('#xmasScene');
  if (!scene) return;
  const r = scene.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return;
  if (r.top > window.innerHeight * 0.85 || r.bottom < 0) return;

  xmasDone = true;
  scene.classList.add('play');

  if (!reduce) {
    // 礼盒飞进手臂的时间点，撒一把彩带
    window.setTimeout(() => {
      const arms = scene.querySelector('.xm-arms');
      if (!arms) return;
      const b = arms.getBoundingClientRect();
      confettiBurst(20, b.left + b.width / 2, b.top + b.height * 0.45);
      melody([4, 7, 5]);
    }, 4400);
  }
}

function initSceneObservers() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      if (el.id === 'xmasScene' && !el.classList.contains('play')) {
        el.classList.add('play');
        if (!reduce) {
          window.setTimeout(() => {
            const arms = el.querySelector('.xm-arms');
            if (arms) {
              const b = arms.getBoundingClientRect();
              confettiBurst(20, b.left + b.width / 2, b.top + b.height * 0.45);
              melody([4, 7, 5]);
            }
          }, 4400);
        }
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -10% 0px' });
}
function updateReveals() {
  const vh = window.innerHeight;
  $$(REVEAL).forEach((el) => {
    if (el.classList.contains('in')) return;
    const r = el.getBoundingClientRect();
    // display:none 的元素尺寸为 0 —— 不要提前触发（否则最后一屏的动画会白播）
    if (r.width === 0 && r.height === 0) return;
    if (r.top < vh * 0.9 && r.bottom > -24) {
      el.classList.add('in');
      animateNums(el);
    }
  });
  updateXmas();
}

/* ── 7. 滚动 ─────────────────────────────────────────── */
let confettiDensity = 0.4;
let partyDone = false;

function onScroll() {
  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const p = Math.min(1, Math.max(0, window.pageYOffset / max));

  const locked = document.body.classList.contains('locked');
  const fin = $('#finale');
  const fr = fin ? fin.getBoundingClientRect() : null;
  const party = !locked && !!fr && fr.top < window.innerHeight * 0.6;

  if (party && !partyDone) {
    partyDone = true;
    confettiBurst(90, window.innerWidth / 2, window.innerHeight * 0.78);
    melody([0, 2, 4, 5]);
  }
  document.body.classList.toggle('party', party);

  confettiDensity = 0.34 + p * 0.5;
  updateReveals();
}

/* ── 8. 彩带（Canvas） ───────────────────────────────── */
function initConfetti() {
  const cvs = $('#confetti');
  if (!cvs) return;
  const ctx = cvs.getContext('2d');
  if (!ctx) return;

  const COLORS = ['#ffb3c7', '#c8a2e0', '#a8e6cf', '#ffe0a3', '#ffc6a8', '#a8d8f0'];
  let w = 0, h = 0, dpr = 1, raf = 0, running = false, cur = 0.4;
  let ambient = [], bursts = [];

  function pick() { return COLORS[(Math.random() * COLORS.length) | 0]; }

  function fresh(p, spread) {
    p.x = Math.random() * w;
    p.y = spread ? Math.random() * (h + 60) : -20 - Math.random() * 80;
    p.w = 5 + Math.random() * 6;
    p.h = 8 + Math.random() * 9;
    p.c = pick();
    p.vy = 0.4 + Math.random() * 1.2;
    p.vx = (Math.random() - 0.5) * 0.7;
    p.rot = Math.random() * 6.283;
    p.vr = (Math.random() - 0.5) * 0.07;
    p.sway = Math.random() * 6.283;
    p.swaySpd = 0.006 + Math.random() * 0.018;
    p.tri = Math.random() < 0.3;
    return p;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    cvs.width = Math.floor(w * dpr);
    cvs.height = Math.floor(h * dpr);
    cvs.style.width = w + 'px';
    cvs.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const n = Math.round((w * h) / 26000) + 26;
    ambient = Array.from({ length: n }, () => fresh({}, true));
    if (reduce) { paint(); }
  }

  function drawPiece(p, alpha) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = p.c;
    if (p.tri) {
      ctx.beginPath();
      ctx.moveTo(0, -p.h / 2);
      ctx.lineTo(p.w / 2, p.h / 2);
      ctx.lineTo(-p.w / 2, p.h / 2);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    }
    ctx.restore();
  }

  function paint() {
    ctx.clearRect(0, 0, w, h);
    const n = Math.max(0, Math.round(ambient.length * cur));
    for (let i = 0; i < n; i++) drawPiece(ambient[i], 0.9);
    bursts.forEach((p) => drawPiece(p, 1 - p.life / p.max));
  }

  function frame() {
    if (!running) return;
    cur += (confettiDensity - cur) * 0.03;

    ctx.clearRect(0, 0, w, h);

    const n = Math.max(0, Math.round(ambient.length * cur));
    for (let i = 0; i < n; i++) {
      const p = ambient[i];
      p.sway += p.swaySpd;
      p.x += p.vx + Math.sin(p.sway) * 0.5;
      p.y += p.vy;
      p.rot += p.vr;
      if (p.y - 30 > h) fresh(p);
      drawPiece(p, 0.9);
    }

    for (let i = bursts.length - 1; i >= 0; i--) {
      const p = bursts[i];
      p.x += p.vx; p.y += p.vy;
      p.vy += 0.3; p.vx *= 0.99; p.rot += p.vr;
      p.life += 1;
      drawPiece(p, 1 - p.life / p.max);
      if (p.life > p.max || p.y > h + 60) bursts.splice(i, 1);
    }

    raf = requestAnimationFrame(frame);
  }

  function start() { if (running) return; running = true; frame(); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => window.setTimeout(resize, 300));

  if (reduce) return;

  confettiBurst = (count, ox, oy) => {
    const c = count || 60;
    const x = ox == null ? w / 2 : ox;
    const y = oy == null ? h * 0.6 : oy;
    for (let i = 0; i < c; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
      const sp = 5 + Math.random() * 9;
      bursts.push({
        x: x, y: y,
        w: 5 + Math.random() * 6, h: 8 + Math.random() * 9,
        c: pick(),
        vx: Math.cos(a) * sp + (Math.random() - 0.5) * 3,
        vy: Math.sin(a) * sp,
        rot: Math.random() * 6.283,
        vr: (Math.random() - 0.5) * 0.3,
        life: 0,
        max: 70 + Math.random() * 50,
        tri: Math.random() < 0.3
      });
    }
  };

  start();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop(); else start();
  });
}

/* ── 9. 气球（CSS 画的） ─────────────────────────────── */
function initBalloons() {
  const box = $('#balloons');
  if (!box || reduce) return;
  const COLORS = ['#ffb3c7', '#c8a2e0', '#a8e6cf', '#ffe0a3', '#ffc6a8', '#a8d8f0'];
  const n = window.innerWidth < 620 ? 5 : 8;

  for (let i = 0; i < n; i++) {
    const b = document.createElement('div');
    b.className = 'balloon';
    const s = 0.72 + Math.random() * 0.7;

    b.style.setProperty('--c', COLORS[i % COLORS.length]);
    b.style.left = (3 + Math.random() * 90).toFixed(1) + '%';
    b.style.width = Math.round(34 * s) + 'px';
    b.style.height = Math.round(42 * s) + 'px';
    b.style.opacity = (0.16 + Math.random() * 0.18).toFixed(2);

    const dur = 26 + Math.random() * 22;
    b.style.animationDuration = dur.toFixed(1) + 's';
    b.style.animationDelay = (-Math.random() * dur).toFixed(1) + 's';
    box.appendChild(b);
  }
}

function boot() {
  fillStatic();
}

/* ── 11. 扭蛋机（老虎机式上滚） ─────────────────────── */
function initGacha() {
  const btn = $('#gachaBtn'), out = $('#gachaOut');
  if (!btn || !out || !C.gacha) return;

  const lines = C.gacha.lines || [];
  if (!lines.length) return;

  const SEQ = [60, 60, 60, 70, 70, 80, 90, 100, 120, 140, 170, 200];
  let rolling = false, last = -1;

  btn.addEventListener('click', () => {
    if (rolling) return;
    rolling = true;

    out.classList.remove('show');
    out.classList.add('rolling');

    let k = 0;
    (function tick() {
      if (k < SEQ.length) {
        out.textContent = lines[(Math.random() * lines.length) | 0];
        const d = SEQ[k]; k += 1;
        window.setTimeout(tick, d);
        return;
      }

      let i = (Math.random() * lines.length) | 0;
      let guard = 0;
      while (i === last && guard++ < 8) i = (Math.random() * lines.length) | 0;
      last = i;

      out.classList.remove('rolling');
      out.textContent = lines[i];
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => out.classList.add('show'));
      });

      const r = btn.getBoundingClientRect();
      confettiBurst(22, r.left + r.width / 2, r.top + r.height / 2);
      melody([2, 4]);
      rolling = false;
    })();

    if (!reduce) {
      btn.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(.94)' }, { transform: 'scale(1)' }],
        { duration: 760, easing: 'cubic-bezier(.34,1.56,.64,1)' }
      );
    }
  });
}

/* ── 12. 时间胶囊 ────────────────────────────────────── */
function initCapsule() {
  const form = $('#capsuleForm'), input = $('#capsuleInput'), msg = $('#capsuleMsg');
  if (!form || !C.capsule) return;

  const KEY = 'bday:capsule:v2';

  function sealed(text) {
    form.style.display = 'none';
    if (msg) msg.textContent = '';

    const card = document.createElement('div');
    card.className = 'capsule-saved';

    const head = document.createElement('strong');
    head.textContent = C.capsule.sealed;
    card.appendChild(head);

    const q = document.createElement('span');
    q.className = 'q';
    q.textContent = '「' + text + '」';
    card.appendChild(q);

    const note = document.createElement('span');
    note.textContent = C.capsule.sealedNote;
    card.appendChild(note);

    if (C.capsule.eggWord && text.indexOf(C.capsule.eggWord) >= 0) {
      const egg = document.createElement('span');
      egg.className = 'egg';
      egg.textContent = C.capsule.egg;
      card.appendChild(egg);
    }

    form.parentNode.insertBefore(card, form.nextSibling);
  }

  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (saved) sealed(saved);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = input.value.trim();
    if (!v) { if (msg) msg.textContent = C.capsule.empty; return; }
    try { localStorage.setItem(KEY, v); } catch (e) {}
    sealed(v);
    melody([0, 2, 5]);
  });
}

/* ── 13. 切回来的时候，标题会变 ─────────────────────── */
function initTitleEgg() {
  const base = document.title;
  let timer = 0;
  document.addEventListener('visibilitychange', () => {
    window.clearTimeout(timer);
    if (document.hidden) return;
    document.title = '← 回来啦';
    timer = window.setTimeout(() => { document.title = base; }, 6000);
  });
}

/* ── 14. 启动 ────────────────────────────────────────── */
function boot() {
  fillStatic();
  initPopText();
  renderLists();
  typewriter();
  initGate();
  initGacha();
  initCapsule();
  initSoundBtn();
  initTitleEgg();
  initBalloons();
  initConfetti();

  let ticking = false;
  const kick = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => { onScroll(); ticking = false; });
  };
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick);
  window.addEventListener('load', kick);
  onScroll();
  initSceneObservers();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

})();
