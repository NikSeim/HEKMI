/* ===================================================================== */
/* GAME TEXTS: everything the player sees lives here (edit freely) */
/* ===================================================================== */
const TEXT = {
  title: 'ORION-7',
  subtitle: 'Unikni z vesmírnej lode',
  start: 'Začať',
  about: 'O hre',
  close: 'Zavrieť',
  aboutTitle: 'O HRE',
  aboutBody: [
    ['O hre', 'Prebudíš sa na vesmírnej lodi a nikto nie je nablízku. Aby si sa dostal von, musíš prejsť desiatimi miestnosťami pomocou flagov vo formáte FLAG{...}.'],
    ['Ako funguje', 'Preskúmaj miestnosť a hľadaj stopy. Klikni na dvere, zadaj flag do terminálu a pokračuj ďalej. Poslednú miestnosť otvoríš zložením troch častí vlajky.'],
    ['O nás', 'Táto hra je projekt žiakov Súkromného Gymnázia Banskobystického (Mykyta Piatosin, Jakub Seredy).']
  ],
  level: 'ÚROVEŇ',
  codeSticker: 'KÓD:',
  speaker: 'ASTRO',
  robotName: 'ROBO',
  next: '▶',
  consoleTitle: 'TERMINÁL DVERÍ · prístup zamknutý',
  consoleHint: 'Zadaj vlajku v tvare FLAG{...} a stlač Enter',
  robotNoHint: [{ t: "Pre túto miestnosť nemám žiadnu radu. Rozhliadni sa po dverách.", who: 'robot' }],
  consoleOk: 'Prístup povolený. Dvere sa otvárajú...',
  consoleBad: 'Prístup zamietnutý: nesprávna vlajka',
  endTitle: 'Ďalšia úroveň ešte nie je hotová.',
  home: 'Späť do menu'
};

/* ===================================================================== */
/* COMMON FUNCTIONS */
/* ===================================================================== */
function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
}

let audioCtx = null;
function beep(freq, dur) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = 'square'; o.frequency.value = freq; g.gain.value = 0.05;
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) {}
}

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/* Answer check: either cfg.hash (SHA-256, safer) or cfg.answer (plain text) */
async function isCorrect(input, cfg) {
  input = input.trim();
  if (cfg.hash) return (await sha256(input)) === cfg.hash;
  return input === cfg.answer;
}

/* ===================================================================== */
/* HOME PAGE (index.html) */
/* ===================================================================== */
function initHome() {
  initSpace();

  document.getElementById('title').textContent = TEXT.title;
  document.getElementById('subtitle').textContent = TEXT.subtitle;
  document.getElementById('startBtn').textContent = TEXT.start;
  document.getElementById('aboutBtn').textContent = TEXT.about;

  const about = document.getElementById('about');
  about.querySelector('.about-box').innerHTML =
    '<h2>' + TEXT.aboutTitle + '</h2>' +
    TEXT.aboutBody.map(([h, p]) => '<h3>' + h + '</h3><p>' + p + '</p>').join('') +
    '<button class="btn" id="closeAbout">' + TEXT.close + '</button>';

  document.getElementById('startBtn').onclick = () => {
    document.body.classList.add('fade');
    setTimeout(() => { window.location.href = 'LVL1/lvl1.html'; }, 700);
  };
  document.getElementById('aboutBtn').onclick = () => about.classList.add('open');
  about.addEventListener('mousedown', e => { if (e.target === about) about.classList.remove('open'); });
  document.getElementById('closeAbout').onclick = () => about.classList.remove('open');
  document.addEventListener('keydown', e => { if (e.key === 'Escape') about.classList.remove('open'); });
}
if (document.body.classList.contains('home')) initHome();


/* ===================================================================== */
/* SPACE: stars with a slight drift, twinkling and rare meteors */
/* ===================================================================== */
function initSpace() {
  const cv = document.createElement('canvas'); cv.id = 'space';
  document.body.prepend(cv);
  const ctx = cv.getContext('2d');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LAYERS = [ { n: 90, v: 4,  r: [0.4, 0.9], p: 4 },
                   { n: 50, v: 9,  r: [0.7, 1.3], p: 10 },
                   { n: 22, v: 18, r: [1.1, 2.0], p: 22 } ];
  const COLORS = ['#ffffff', '#cfe9ff', '#bff7f1', '#ffe9c4'];
  let W, H, stars = [], meteor = null, nextMeteor = 4;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = [];
    LAYERS.forEach((L, li) => {
      const count = Math.round(L.n * (W * H) / (1280 * 720));
      for (let i = 0; i < count; i++) stars.push({
        l: li, x: Math.random() * W, y: Math.random() * H,
        r: L.r[0] + Math.random() * (L.r[1] - L.r[0]),
        ph: Math.random() * 6.28, tw: 0.6 + Math.random() * 1.6,
        c: COLORS[Math.floor(Math.random() * COLORS.length)]
      });
    });
  }
  window.addEventListener('resize', resize); resize();

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    ctx.clearRect(0, 0, W, H);
    for (const s of stars) {
      const L = LAYERS[s.l];
      if (!still) { s.x -= L.v * dt; if (s.x < -3) s.x = W + 3; }
      const a = still ? 0.8 : 0.45 + 0.55 * Math.abs(Math.sin(now / 1000 * s.tw + s.ph));
      const x = s.x, y = s.y;
      ctx.globalAlpha = a; ctx.fillStyle = s.c;
      ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(s.r), Math.ceil(s.r));
    }
    ctx.globalAlpha = 1;
    if (!still) {
      nextMeteor -= dt;
      if (!meteor && nextMeteor <= 0) {
        meteor = { x: Math.random() * W * 0.8 + W * 0.2, y: -10, vx: -260, vy: 150, life: 0 };
        nextMeteor = 7 + Math.random() * 8;
      }
      if (meteor) {
        meteor.x += meteor.vx * dt; meteor.y += meteor.vy * dt; meteor.life += dt;
        const g = ctx.createLinearGradient(meteor.x, meteor.y, meteor.x - meteor.vx * 0.25, meteor.y - meteor.vy * 0.25);
        g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = g; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(meteor.x, meteor.y);
        ctx.lineTo(meteor.x - meteor.vx * 0.25, meteor.y - meteor.vy * 0.25); ctx.stroke();
        if (meteor.x < -100 || meteor.y > H + 100) meteor = null;
      }
      requestAnimationFrame(frame);
    }
  }
  requestAnimationFrame(frame);
}


/* ===================================================================== */
/* CHARACTER: slides in from the left and types its lines at the bottom. Click / Enter / Space */
/* ===================================================================== */
const POSES = 3;
const POSE_PATTERN = [1, 2, 1, 3, 2, 3, 1, 3, 2];
/* robot: three emotions (IMGS/robot1.png ... robot3.png), switched randomly */
const ROBOT_EMOS = 3;
let robotEmo = 0;
function randomRobotEmo() {
  let n;
  do { n = 1 + Math.floor(Math.random() * ROBOT_EMOS); } while (n === robotEmo && ROBOT_EMOS > 1);
  return (robotEmo = n);
}
function setRobotEmo(robot, n) { robot.querySelector('img').src = '../IMGS/robot' + n + '.png'; }
function makeRobotChar() {
  for (let n = 1; n <= ROBOT_EMOS; n++) { const pre = new Image(); pre.src = '../IMGS/robot' + n + '.png'; }
  const robot = el('div'); robot.id = 'robotChar';
  const ri = el('img'); ri.alt = ''; ri.draggable = false; ri.src = '../IMGS/robot' + randomRobotEmo() + '.png';
  robot.appendChild(ri);
  document.body.appendChild(robot);
  return robot;
}
let dialogActive = false;
/* companion robot: after the first meeting it stands on the left; click it for a hint */
function parkRobot(robot) {
  robot.classList.remove('in', 'dim');
  robot.classList.add('away', 'home', 'idle');
  void robot.offsetWidth;
  robot.classList.remove('away');
}
/* remember the first meeting in three places (if one is blocked, another still works) */
const ROBOT_KEY = 'orion7_robot';
function robotMet() {
  try { if (localStorage.getItem(ROBOT_KEY) === '1') return true; } catch (_) {}
  try { if (sessionStorage.getItem(ROBOT_KEY) === '1') return true; } catch (_) {}
  try { if ((window.name || '').split('|').includes(ROBOT_KEY)) return true; } catch (_) {}
  return false;
}
function markRobotMet() {
  try { localStorage.setItem(ROBOT_KEY, '1'); } catch (_) {}
  try { sessionStorage.setItem(ROBOT_KEY, '1'); } catch (_) {}
  try { if (!(window.name || '').split('|').includes(ROBOT_KEY)) window.name = (window.name ? window.name + '|' : '') + ROBOT_KEY; } catch (_) {}
}

let heroHints = [], heroHintIdx = 0;
function startDialog(rawLines, onDone, opts) {
  opts = opts || {};
  if (!rawLines || !rawLines.length || dialogActive) return;
  dialogActive = true;
  const L = rawLines.map((l, i) => {
    const o = typeof l === 'string' ? { t: l } : l;
    return { t: o.t, who: o.who || 'hero', emo: o.emo, pose: o.pose || POSE_PATTERN[i % POSE_PATTERN.length] };
  });
  for (let p = 1; p <= POSES; p++) { const pre = new Image(); pre.src = '../IMGS/hero' + p + '.png'; }
  const firstHero = L.find(l => l.who === 'hero') || L[0];
  /* the astronaut stays on the left after the dialog; a new dialog reuses the same element */
  let hero = document.getElementById('hero');
  let heroImg;
  if (hero) { heroImg = hero.querySelector('img'); hero.classList.remove('idle'); }
  else {
    hero = el('div'); hero.id = 'hero';
    heroImg = el('img'); heroImg.alt = ''; heroImg.draggable = false;
    hero.appendChild(heroImg);
    const hit = el('div'); hit.id = 'heroHit'; hit.title = 'ASTRO';
    hit.addEventListener('click', () => {
      if (dialogActive || !heroHints.length) return;
      const t = heroHints[heroHintIdx++ % heroHints.length];
      startDialog([{ t: t, pose: 1 + (heroHintIdx % POSES) }]);
    });
    hero.appendChild(hit);
    document.body.appendChild(hero);
  }
  heroImg.src = '../IMGS/hero' + firstHero.pose + '.png'; let curPose = firstHero.pose;

  let robot = null, robotWasThere = false;
  const rc0 = document.getElementById('robotChar');
  if (L.some(l => l.who === 'robot')) {
    robot = rc0;
    robotWasThere = !!rc0;
    if (!robot) robot = makeRobotChar();
  }
  const parked = rc0 && rc0.classList.contains('home') ? rc0 : null;
  if (parked) parked.classList.add('away');
  const box = el('div'); box.id = 'dlg';
  box.innerHTML = '<div class="name"></div><div class="txt"></div><div class="next">' + TEXT.next + '</div>';
  document.body.appendChild(box);
  const nameEl = box.querySelector('.name'), txt = box.querySelector('.txt'), nextEl = box.querySelector('.next');
  let i = 0, pos = 0, timer = null, typing = false, closed = false;

  function setSpeaker() {
    const robotTalks = L[i].who === 'robot';
    nameEl.textContent = robotTalks ? TEXT.robotName : TEXT.speaker;
    box.classList.toggle('robot', robotTalks);
    hero.classList.toggle('dim', !!robot && robotTalks);
    if (robot) robot.classList.toggle('dim', !robotTalks);
    if (robotTalks && robot) setRobotEmo(robot, L[i].emo || randomRobotEmo());
    if (!robotTalks && L[i].pose !== curPose) { curPose = L[i].pose; heroImg.src = '../IMGS/hero' + curPose + '.png'; }
  }
  function type() {
    setSpeaker();
    clearInterval(timer); pos = 0; typing = true; nextEl.style.visibility = 'hidden'; txt.textContent = '';
    timer = setInterval(() => {
      pos++; txt.textContent = L[i].t.slice(0, pos);
      if (pos % 3 === 0) beep((L[i].who === 'robot' ? 260 : 420) + (pos % 5) * 20, .02);
      if (pos >= L[i].t.length) finishTyping();
    }, 32);
  }
  function finishTyping() { clearInterval(timer); typing = false; txt.textContent = L[i].t; nextEl.style.visibility = 'visible'; }
  function advance() {
    if (closed) return;
    if (typing) return finishTyping();
    if (++i < L.length) return type();
    close();
  }
  function close() {
    closed = true; clearInterval(timer);
    hero.classList.remove('dim'); hero.classList.add('idle'); box.classList.remove('in');
    if (robot) { robot.classList.remove('in'); robot.classList.remove('dim'); }
    document.removeEventListener('keydown', onKey);
    setTimeout(() => { box.remove(); if (robot && !opts.keepRobot) robot.remove();
      if (robot && opts.keepRobot) parkRobot(robot);
      else if (parked) parked.classList.remove('away');
      dialogActive = false; if (onDone) onDone(); }, 800);
  }
  function onKey(e) {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); advance(); }
  }
  box.addEventListener('click', advance);
  document.addEventListener('keydown', onKey);
  requestAnimationFrame(() => requestAnimationFrame(() => { hero.classList.add('in'); box.classList.add('in'); 
    if (robot) {
      if (parked) setTimeout(() => { robot.classList.remove('home', 'idle', 'away'); void robot.offsetWidth; robot.classList.add('in'); }, 350);
      else robot.classList.add('in');
    }
  }));
  setTimeout(type, robotWasThere && !parked ? 400 : 700);
}

/* ===================================================================== */
/* LEVEL (lvlN.html calls setupLevel({...})) */
/* ===================================================================== */
const AVAILABLE_LEVELS = [1, 2, 3, 4, 5];
const TERMINAL_IMG = '../IMGS/terminal.png';
const TW = 688, TH = 864;
const COLS = [[104, 252], [272, 418], [440, 586]];
const ROWS = [[328, 425], [444, 541], [562, 659], [672, 776]];
const KEYS = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['X', '0', 'OK']];

/* ===================================================================== */
/* CLICKABLE OBJECT ON THE PICTURE (door, robot...): lights up on hover, short shine rays spread from its outline */
/* shine: short lines spread away from the door */
/* ===================================================================== */
function makeHotspot(room, image, pts) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('class', 'hs-layer');
  const poly = document.createElementNS(NS, 'polygon');
  poly.setAttribute('class', 'hs');
  poly.setAttribute('points', pts.map(p => p.join(',')).join(' '));
  svg.appendChild(poly); room.appendChild(svg);

  const glow = el('div', 'hs-glow');
  glow.style.backgroundImage = 'url(' + image + ')';
  glow.style.clipPath = 'polygon(' + pts.map(p => p[0] + '% ' + p[1] + '%').join(',') + ')';
  room.insertBefore(glow, svg);

  const rays = document.createElementNS(NS, 'svg'); rays.setAttribute('class', 'hs-rays');
  room.appendChild(rays);
  function buildRays() {
    const r = room.getBoundingClientRect(), W = r.width, H = r.height;
    rays.setAttribute('viewBox', '0 0 ' + W + ' ' + H); rays.innerHTML = '';
    const P = pts.map(p => [p[0] * W / 100, p[1] * H / 100]);
    const cx = P.reduce((a, p) => a + p[0], 0) / P.length, cy = P.reduce((a, p) => a + p[1], 0) / P.length;
    const step = Math.max(14, W * 0.022);
    let k = 0;
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.round(len / step));
      for (let j = 0; j < n; j++, k++) {
        const t = (j + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
        const d = Math.hypot(x - cx, y - cy) || 1, ux = (x - cx) / d, uy = (y - cy) / d;
        const L = W * (0.008 + (k % 3) * 0.004);
        const ln = document.createElementNS(NS, 'line');
        ln.setAttribute('x1', x + ux * 4); ln.setAttribute('y1', y + uy * 4);
        ln.setAttribute('x2', x + ux * (4 + L)); ln.setAttribute('y2', y + uy * (4 + L));
        ln.style.setProperty('--dx', ux * W * 0.012 + 'px'); ln.style.setProperty('--dy', uy * W * 0.012 + 'px');
        ln.style.animationDelay = ((k * 0.37) % 1.2).toFixed(2) + 's';
        rays.appendChild(ln);
      }
    });
  }
  poly.addEventListener('mouseenter', () => { buildRays(); glow.classList.add('on'); rays.classList.add('on'); });
  poly.addEventListener('mouseleave', () => { glow.classList.remove('on'); rays.classList.remove('on'); });
  poly.remove_ = () => { svg.remove(); glow.remove(); rays.remove(); };
  return poly;
}

function setupLevel(cfg) {
  initSpace();
  const room = document.getElementById('room');
  const modal = el('div'); modal.id = 'modal'; document.body.appendChild(modal);
  let busy = false;

  
  const img = el('img'); img.draggable = false; img.src = cfg.image; img.alt = cfg.title; room.appendChild(img);

  
  const pts = cfg.doorPoly || [
    [cfg.door.x, cfg.door.y], [cfg.door.x + cfg.door.w, cfg.door.y],
    [cfg.door.x + cfg.door.w, cfg.door.y + cfg.door.h], [cfg.door.x, cfg.door.y + cfg.door.h]
  ];
  const door = makeHotspot(room, cfg.image, pts);

  /* computers: cfg.screens = [{ poly, title, output | html | logs }] - click opens a screen (running symbols that end with the text output, a free-form window, or a log viewer) */
  (cfg.screens || []).forEach(sc => {
    const h = makeHotspot(room, cfg.image, sc.poly);
    h.addEventListener('click', () => openScreen(sc));
  });

  /* blinking lights: cfg.blinkLayers = [png, ...] - transparent overlays that darken exact LED pixels, each fades on its own rhythm */
  (cfg.blinkLayers || []).forEach((src, i) => {
    const scr = /scr\d|disp[5-8]/.test(src);                      // screen layers: slow, soft fade; LED layers: quick blink
    const im = el('img', 'ledlayer' + (scr ? ' scr' : '')); im.src = src; im.alt = ''; im.draggable = false;
    if (scr) im.style.animationDuration = [2.4, 3.6, 2.9, 4.2][i % 4] + 's';
    else if (/err\d/.test(src)) { const n = +src.match(/err(\d)/)[1]; im.style.animationName = 'errflick' + n; im.style.animationDuration = [5.3, 7.1, 6.2, 8.6][n - 1] + 's'; }   // ERROR board
    else if (/ups/.test(src)) { im.style.animationName = 'upspulse'; im.style.animationDuration = '3.6s'; im.style.animationTimingFunction = 'ease-in-out'; }   // UPS: slow pulse
    else if (/lamp_w/.test(src)) { im.style.animationName = 'lampflicker'; im.style.animationDuration = (7.3 + (i % 2) * 4.1).toFixed(1) + 's'; }   // wall lamps: each its own rare flicker
    else if (/lamp/.test(src)) { im.style.animationName = 'lampflicker'; im.style.animationDuration = '9s'; }   // wall lamp: rare irregular flicker
    else {                                              // every LED layer: own period, own on/off ratio (3 keyframe variants), own phase
      im.style.animationName = 'ledblink' + (i % 3 + 1);
      im.style.animationDuration = (0.8 + ((i * 37) % 27) / 10).toFixed(2) + 's';
    }
    im.style.animationDelay = (/ups/.test(src) ? -0.9 : /lamp_w/.test(src) ? -(i * 3.3 + 1.4) : /lamp/.test(src) ? -2 : /err\d/.test(src) ? -1.7 * i : -((i * 53) % 31) / 10).toFixed(2) + 's';
    room.appendChild(im);
  });

  /* sparks from a broken device: cfg.sparks = [[x%, y%], ...] - short blue-white flashes flying out in random directions */
  (cfg.sparks || []).forEach((sp, k) => {
    const box = el('div', 'spark'); box.style.left = sp[0] + '%'; box.style.top = sp[1] + '%';
    for (let i = 0; i < 7; i++) {
      const p = el('i'), a = (i / 7) * Math.PI * 2 + k + (i % 2) * 0.5, d = 9 + (i * 5) % 11;
      p.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px'); p.style.setProperty('--dy', (Math.sin(a) * d * 0.8 + 3).toFixed(1) + 'px');
      p.style.animationDelay = (-(i % 3) * 2.3 - (i * 0.07)).toFixed(2) + 's';
      p.style.animationDuration = (6.5 + (i % 3) * 0.9).toFixed(1) + 's';
      box.appendChild(p);
    }
    room.appendChild(box);
  });

  /* bubbles in a water jug: cfg.bubbles = [[x%, y%, rise%], ...] */
  (cfg.bubbles || []).forEach((b, i) => {
    const d = el('div', 'bub');
    d.style.left = b[0] + '%'; d.style.setProperty('--y0', b[1] + '%'); d.style.setProperty('--y1', (b[1] - b[2]) + '%');
    d.style.animationDuration = (3.4 + i * 0.9).toFixed(1) + 's'; d.style.animationDelay = (-i * 1.9).toFixed(1) + 's';
    room.appendChild(d);
  });

  /* screen effects: cfg.screenFx = [{ t: 'scan' | 'radar', p: [[x, y], ...] }] in picture pixels, cfg.fxSize = [w, h] */
  if (cfg.screenFx) {
    const [FW, FH] = cfg.fxSize;
    cfg.screenFx.forEach((f, i) => {
      const xs = f.p.map(q => q[0]), ys = f.p.map(q => q[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const bw = x1 - x0, bh = y1 - y0;
      const box = el('div', 'fx ' + f.t);
      box.style.left = (x0 / FW * 100) + '%'; box.style.top = (y0 / FH * 100) + '%';
      box.style.width = (bw / FW * 100) + '%'; box.style.height = (bh / FH * 100) + '%';
      box.style.clipPath = 'polygon(' + f.p.map(q => ((q[0] - x0) / bw * 100).toFixed(1) + '% ' + ((q[1] - y0) / bh * 100).toFixed(1) + '%').join(',') + ')';
      const inner = el('i');
      if (f.t === 'radar') {
        const m = Math.hypot(bw, bh);
        inner.style.width = (m / bw * 100) + '%'; inner.style.height = (m / bh * 100) + '%';
        inner.style.animationDuration = '3.6s';
      } else {
        inner.style.animationDuration = (3 + (i % 4) * 0.7).toFixed(1) + 's';
      }
      inner.style.animationDelay = (-i * 0.9).toFixed(1) + 's';
      box.appendChild(inner); room.appendChild(box);
    });
  }

  /* plain hotspots: cfg.hotspots = [{ poly, dialog }] - click starts an astronaut dialog */
  (cfg.hotspots || []).forEach(hs => {
    const h = makeHotspot(room, cfg.image, hs.poly);
    h.addEventListener('click', () => { if (!dialogActive) startDialog(hs.dialog); });
  });

  /* level counter with arrows */
  const hud = el('div', 'hud');
  const goTo = n => {
    document.body.classList.add('fade');
    setTimeout(() => { window.location.href = '../LVL' + n + '/lvl' + n + '.html'; }, 400);
  };
  const mkArrow = (dir, label) => {
    const target = AVAILABLE_LEVELS.includes(cfg.level + dir) ? cfg.level + dir : null;
    const b = el('button', 'hud-arrow', label);
    b.type = 'button'; b.setAttribute('aria-label', dir < 0 ? 'Predchádzajúca úroveň' : 'Ďalšia úroveň');
    if (target === null) b.disabled = true; else b.addEventListener('click', () => goTo(target));
    return b;
  };
  hud.appendChild(mkArrow(-1, '◀'));
  hud.appendChild(el('span', 'hud-num', cfg.level + '/10'));
  hud.appendChild(mkArrow(1, '▶'));
  room.appendChild(hud);

  if (location.hash === '#debug') enableDebug(room);

  
  heroHints = cfg.hint || [];
  startDialog(cfg.dialog);

  
  function open() {
    modal.innerHTML = '';
    modal.classList.add('open');
    modal.appendChild(cfg.mode === 'text' ? buildConsole() : buildKeypad());
  }
  function close() { if (!busy) modal.classList.remove('open'); }
  /* vending machine interface: picture of the machine + clickable keypad, 2-digit codes */
  function buildVending(items, img) {
    const box = el('div', 'vmx');
    let code = '', busy = false;
    const W = 864, H = 1152;
    const pc = (v, t) => (v / t * 100).toFixed(2) + '%';
    const colX = [177, 245, 316, 385, 453, 521], rowY = [[295, 425], [480, 605], [660, 795]];
    let h = '<img class="vmx-img" alt="" draggable="false" src="' + img + '">';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
      h += '<div class="vmx-slot" data-c="' + (r + 1) + '' + c + '" style="left:' + pc(colX[c] - 33, W) + ';top:' + pc(rowY[r][0], H) +
        ';width:' + pc(66, W) + ';height:' + pc(rowY[r][1] - rowY[r][0], H) + '"></div>';
    }
    const kx = [648, 675, 702], ky = [576, 601, 626, 652], kl = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
    kl.forEach((k, i) => {
      h += '<div class="vmx-k" data-k="' + k + '" style="left:' + pc(kx[i % 3] - 13, W) + ';top:' + pc(ky[Math.floor(i / 3)] - 11, H) +
        ';width:' + pc(26, W) + ';height:' + pc(22, H) + '"></div>';
    });
    h += '<div class="vmx-lcd" style="left:' + pc(636, W) + ';top:' + pc(468, H) + ';width:' + pc(80, W) + ';height:' + pc(46, H) + '"></div>';
    h += '<div class="vmx-go" style="left:' + pc(633, W) + ';top:' + pc(717, H) + ';width:' + pc(86, W) + ';height:' + pc(30, H) + '"></div>';
    h += '<div class="vmx-tray" style="left:' + pc(225, W) + ';top:' + pc(978, H) + ';width:' + pc(255, W) + ';height:' + pc(90, H) + '"></div>';
    box.innerHTML = h;
    const lcd = box.querySelector('.vmx-lcd'), tray = box.querySelector('.vmx-tray');
    const show = (a, b) => { lcd.innerHTML = '<span>' + a + '</span><b>' + (b || '') + '</b>'; };
    const idle = () => show('CREDIT:', '0 CR');
    idle();
    function openNote(it) {
      const n = el('div', 'vm-note');
      n.innerHTML = '<div class="vm-note-h">' + it.name + '</div><pre></pre><div class="vm-note-x">klikni pre zatvorenie</div>';
      n.querySelector('pre').textContent = it.note;
      n.addEventListener('mousedown', e => e.stopPropagation());
      n.addEventListener('click', () => n.remove());
      box.appendChild(n); beep(520, .05);
    }
    function dispense(c) {
      const it = items.find(x => x.code === c);
      code = '';
      if (!it) { show('NEPLATNÝ', 'KÓD'); beep(180, .15); setTimeout(idle, 1200); return; }
      if (it.note === null) { show('VYPREDANÉ', c); beep(180, .2); setTimeout(idle, 1400); return; }
      busy = true; show('VYDÁVAM', c); let n = 0;
      const t = setInterval(() => { beep(300 + (n++ % 4) * 60, .04); }, 150);
      setTimeout(() => {
        clearInterval(t); beep(700, .1);
        tray.innerHTML = '';
        const p = el('div', 'vmx-item', it.name); p.style.setProperty('--c1', it.c1); p.style.setProperty('--c2', it.c2);
        p.title = 'Zober'; p.addEventListener('click', () => { openNote(it); });
        tray.appendChild(p); show('ZOBER', 'SI'); busy = false;
        setTimeout(() => { if (!busy && !code) idle(); }, 2500);
      }, 1100);
    }
    function press(k) {
      if (busy) return;
      beep(480, .03);
      if (k === '*') { code = ''; idle(); return; }
      if (k === '#') { if (code.length === 2) dispense(code); return; }
      if (code.length < 2) { code += k; show('KÓD:', code + (code.length < 2 ? '_' : '')); }
    }
    box.querySelectorAll('.vmx-k').forEach(b => b.addEventListener('click', () => press(b.dataset.k)));
    box.querySelector('.vmx-go').addEventListener('click', () => {
      if (busy) return; beep(480, .03);
      if (code.length === 2) dispense(code); else { show('KÓD:', '__'); beep(180, .1); }
    });
    box.querySelectorAll('.vmx-slot').forEach(s => s.addEventListener('click', () => {
      if (busy) return; beep(480, .03); dispense(s.dataset.c);
    }));
    return box;
  }

  function openScreen(sc) {
    modal.innerHTML = '';
    modal.classList.add('open');
    if (sc.vending) { modal.appendChild(buildVending(sc.vending, sc.vendingImg)); beep(520, .06); return; }
    if (sc.html) {                                       // free-form window (notes, papers, photos)
      if (sc.bare) {                                     // no window frame: only the object itself (click outside or Esc closes)
        const o = el('div', 'bare', sc.html);
        modal.appendChild(o);
        beep(520, .06);
        return;
      }
      const pc = el('div', 'pc');
      pc.innerHTML = '<div class="pc-bar"><span>' + sc.title + '</span><span class="pc-x" title="Esc">✕</span></div>' +
        '<div class="pc-out doc">' + sc.html + '</div>';
      modal.appendChild(pc);
      pc.querySelector('.pc-x').addEventListener('click', close);
      beep(520, .06);
      return;
    }
    if (sc.logs) {
      const pc = el('div', 'pc');
      pc.innerHTML = '<div class="pc-bar"><span>' + sc.title + '</span><span class="pc-x" title="Esc">✕</span></div>' +
        '<div class="logs-filter"><span>grep</span><input id="lgf" placeholder="napr. ERROR" autocomplete="off" spellcheck="false"></div>' +
        '<div class="pc-out logs"></div>';
      modal.appendChild(pc);
      pc.querySelector('.pc-x').addEventListener('click', close);
      const box = pc.querySelector('.logs'), inp = pc.querySelector('#lgf');
      const rows = sc.logs.map(t => { const d = el('div', 'lg'); d.textContent = t; if (/\[ERROR\]/.test(t)) d.classList.add('e'); else if (/\[WARN\]/.test(t)) d.classList.add('w'); box.appendChild(d); return d; });
      inp.addEventListener('input', () => { const q = inp.value.toLowerCase(); rows.forEach(d => d.hidden = q && !d.textContent.toLowerCase().includes(q)); });
      beep(520, .06); setTimeout(() => inp.focus(), 50);
      return;
    }
    const pc = el('div', 'pc');
    pc.innerHTML = '<div class="pc-bar"><span>' + sc.title + '</span><span class="pc-x" title="Esc">✕</span></div>' +
      '<pre class="pc-out"></pre><div class="pc-foot">' + (TEXT.pcRunning || 'dešifrujem…') + '</div>';
    modal.appendChild(pc);
    pc.querySelector('.pc-x').addEventListener('click', close);
    const out = pc.querySelector('.pc-out'), foot = pc.querySelector('.pc-foot');
    const CH = '01ABCDEF0123456789$#%&@*+=<>/|{}[]~^xyzXYZ';
    const rnd = n => { let t = ''; for (let k = 0; k < n; k++) t += CH[Math.floor(Math.random() * CH.length)]; return t; };
    const buf = [];
    const t0 = performance.now();
    const timer = setInterval(() => {
      if (!modal.contains(pc)) { clearInterval(timer); return; }
      if (performance.now() - t0 < 2600) {
        buf.push(rnd(30 + Math.floor(Math.random() * 6))); if (buf.length > 13) buf.shift();
        out.textContent = buf.join('\n');
        if (buf.length % 2) beep(180 + Math.random() * 300, .01);
      } else {
        clearInterval(timer);
        out.innerHTML = '';
        out.appendChild(el('div', 'dim', '> decode --stdin'));
        out.appendChild(el('div', 'dim', '> OK'));
        out.appendChild(el('div', 'final', sc.output));
        foot.textContent = '';
        beep(660, .08);
      }
    }, 70);
  }
  door.addEventListener('click', open);
  modal.addEventListener('mousedown', e => { if (e.target === modal) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  
  function success() {
    busy = true;
    setTimeout(() => {
      if (cfg.next) {
        document.body.classList.add('fade');
        setTimeout(() => { window.location.href = cfg.next; }, 800);
      } else {
        modal.classList.remove('open');
        const end = el('div'); end.id = 'end'; end.classList.add('open');
        end.innerHTML = '<div>' + TEXT.endTitle + '</div>' +
          '<a class="btn" href="../index.html" style="text-decoration:none">' + TEXT.home + '</a>';
        document.body.appendChild(end);
      }
    }, 1000);
  }

  
  function buildKeypad() {
    const len = cfg.length || (cfg.answer || '').length;
    const panel = el('div', 'panel');
    panel.appendChild(Object.assign(el('img'), { src: TERMINAL_IMG, alt: '' }));
    const screen = el('div', 'scr', ''.padEnd(len, '-'));
    panel.appendChild(screen);
    if (cfg.sticker) panel.appendChild(el('div', 'sticker', '<span class="lbl">' + TEXT.codeSticker + '</span><b>' + cfg.sticker + '</b>'));

    let code = '', lock = false;
    const render = () => { screen.textContent = code.padEnd(len, '-'); screen.style.color = '#5be3ea'; };
    const flash = (t, c, after) => {
      lock = true; screen.textContent = t; screen.style.color = c;
      setTimeout(() => { lock = false; if (after) after(); render(); }, 900);
    };

    async function press(k) {
      if (lock || busy) return;
      if (k === 'X') { code = code.slice(0, -1); beep(300, .06); return render(); }
      if (k === 'OK') {
        if (code.length < len) { beep(200, .15); return flash('????', '#ffb84d'); }
        lock = true;
        if (await isCorrect(code, cfg)) {
          beep(660, .1); setTimeout(() => beep(880, .2), 110);
          screen.textContent = 'OPEN'; screen.style.color = '#6ac577';
          return success();
        }
        lock = false;
        beep(110, .3); return flash('ERR', '#ff6b6b', () => { code = ''; });
      }
      if (code.length < len) { code += k; beep(520, .05); render(); }
    }

    KEYS.forEach((row, r) => row.forEach((key, c) => {
      const [x1, x2] = COLS[c], [y1, y2] = ROWS[r];
      const w = (x2 - x1) / TW, h = (y2 - y1) / TH, l = x1 / TW, t = y1 / TH;
      const b = el('div', 'k');
      Object.assign(b.style, {
        left: l * 100 + '%', top: t * 100 + '%', width: w * 100 + '%', height: h * 100 + '%',
        backgroundImage: 'url(' + TERMINAL_IMG + ')',
        backgroundSize: 100 / w + '% ' + 100 / h + '%',
        backgroundPosition: l / (1 - w) * 100 + '% ' + t / (1 - h) * 100 + '%'
      });
      const down = e => { e.preventDefault(); b.classList.add('lit'); press(key); };
      const up = () => b.classList.remove('lit');
      b.addEventListener('mousedown', down);
      b.addEventListener('touchstart', down, { passive: false });
      ['mouseup', 'mouseleave', 'touchend'].forEach(ev => b.addEventListener(ev, up));
      panel.appendChild(b);
    }));
    return panel;
  }

  
  function buildConsole() {
    const box = el('div', 'console');
    box.innerHTML =
      '<div class="con-bar"><span class="led"></span><span class="con-title">' + TEXT.consoleTitle + '</span>' +
      '<span class="con-state">ZAMKNUTÉ</span></div>' +
      '<div class="con-body">' +
        '<div class="con-head">' +
          '<svg class="lock" viewBox="0 0 12 14" shape-rendering="crispEdges" aria-hidden="true">' +
            '<rect class="sh-l" x="3" y="0" width="6" height="1"/><rect class="sh-l" x="2" y="1" width="2" height="4"/>' +
            '<rect class="sh-r" x="8" y="1" width="2" height="4"/>' +
            '<rect x="1" y="5" width="10" height="8"/><rect class="key" x="5" y="7" width="2" height="2"/><rect class="key" x="5.5" y="9" width="1" height="2"/>' +
          '</svg>' +
          '<div><div class="con-big">PRÍSTUP ZAMKNUTÝ</div><div class="dim">' + TEXT.consoleHint + '</div></div>' +
        '</div>' +
        '<div id="clog"></div>' +
        '<div class="line"><span class="ps">orion7@dvere:~$</span>' +
          '<input id="cin" placeholder="FLAG{...}" autocomplete="off" spellcheck="false"></div>' +
        '<div class="bar"><i></i></div>' +
      '</div>';
    const input = box.querySelector('#cin'), log = box.querySelector('#clog'), st = box.querySelector('.con-state');
    setTimeout(() => input.focus(), 50);

    input.addEventListener('keydown', async e => {
      if (e.key !== 'Enter' || busy) return;
      const v = input.value; input.value = '';
      if (!v.trim()) return;
      log.appendChild(el('div', 'dim', '> overujem…'));
      if (await isCorrect(v, cfg)) {
        beep(660, .1); setTimeout(() => beep(880, .2), 110);
        log.appendChild(el('div', 'good', TEXT.consoleOk));
        box.classList.add('ok'); st.textContent = 'ODOMKNUTÉ';
        success();
      } else {
        beep(110, .3);
        log.appendChild(el('div', 'bad', TEXT.consoleBad));
        st.textContent = 'ODMIETNUTÉ'; box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
        setTimeout(() => { if (!box.classList.contains('ok')) st.textContent = 'ZAMKNUTÉ'; }, 1400);
        while (log.children.length > 6) log.removeChild(log.firstChild);
      }
    });
    return box;
  }
}

/* ===================================================================== */
/* DOOR SETUP MODE: open the page with #debug at the end of the address and outline the door with the mouse - ready percentages appear at the bottom */

/* ===================================================================== */
function enableDebug(room) {
  const out = el('div');
  Object.assign(out.style, { position: 'fixed', left: '10px', bottom: '10px', zIndex: 99,
    background: '#000c', color: '#ff0', padding: '8px 12px', font: '13px monospace', borderRadius: '4px' });
  out.textContent = 'DEBUG: outline the door with the mouse';
  document.body.appendChild(out);
  const box = el('div');
  Object.assign(box.style, { position: 'absolute', border: '2px dashed #f0f', pointerEvents: 'none', display: 'none' });
  room.appendChild(box);
  let sx, sy, drag = false;
  const pos = e => { const r = room.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100]; };
  room.addEventListener('mousedown', e => { [sx, sy] = pos(e); drag = true; box.style.display = 'block'; e.preventDefault(); });
  window.addEventListener('mousemove', e => {
    if (!drag) return;
    const [x, y] = pos(e);
    Object.assign(box.style, { left: Math.min(sx, x) + '%', top: Math.min(sy, y) + '%', width: Math.abs(x - sx) + '%', height: Math.abs(y - sy) + '%' });
  });
  window.addEventListener('mouseup', e => {
    if (!drag) return; drag = false;
    const [x, y] = pos(e);
    const r = n => Math.round(n * 100) / 100;
    const txt = 'door: { x: ' + r(Math.min(sx, x)) + ', y: ' + r(Math.min(sy, y)) + ', w: ' + r(Math.abs(x - sx)) + ', h: ' + r(Math.abs(y - sy)) + ' }';
    out.textContent = txt; console.log(txt);
  });
}

/* no selecting or dragging pictures */
document.addEventListener('dragstart', e => e.preventDefault());
document.addEventListener('selectstart', e => { if (!e.target.closest || !e.target.closest('input, .pc-out, .sheet, .vm-note')) e.preventDefault(); });
