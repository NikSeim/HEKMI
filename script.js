/* =====================================================================
   ТЕКСТЫ ИГРЫ — всё, что видит игрок, лежит здесь (можно править)
   ===================================================================== */
const TEXT = {
  title: 'HEKMI',
  subtitle: 'Unikni z vesmírnej lode',
  start: 'Začať',
  about: 'O nás',
  close: 'Zavrieť',
  aboutTitle: 'O HRE',
  aboutBody: [
    ['O hre', 'Prebudíš sa na vesmírnej lodi a nikto nie je nablízku. Aby si sa dostal von, musíš prejsť desiatimi miestnosťami, nájsť skryté kódy a vlajky (flagy) a otvoriť dvere do ďalšej miestnosti.'],
    ['Ako to funguje', 'Preskúmaj miestnosť a hľadaj stopy. Klikni na dvere, zadaj kód na termináli a pokračuj ďalej. Poslednú miestnosť otvoríš zložením troch častí vlajky.'],
    ['O nás', 'Toto je náš vlastný projekt – hra v štýle CTF. (Sem doplňte mená členov tímu.)']
  ],
  level: 'ÚROVEŇ',
  codeSticker: 'KÓD:',
  speaker: 'ASTRO',
  robotName: 'ROBO',
  next: '▶',
  consoleTitle: 'TERMINÁL DVERÍ · prístup zamknutý',
  consoleHint: 'Zadaj vlajku v tvare FLAG{...} a stlač Enter',
  consoleOk: 'Prístup povolený. Dvere sa otvárajú...',
  consoleBad: 'Prístup zamietnutý: nesprávna vlajka',
  endTitle: 'Ďalšia úroveň ešte nie je hotová.',
  home: 'Späť do menu'
};

/* ===================================================================== */
/* ОБЩИЕ ФУНКЦИИ                                                         */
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

/* Проверка ответа: либо cfg.hash (SHA-256, безопаснее), либо cfg.answer (обычный текст) */
async function isCorrect(input, cfg) {
  input = input.trim();
  if (cfg.hash) return (await sha256(input)) === cfg.hash;
  return input === cfg.answer;
}

/* ===================================================================== */
/* ГЛАВНАЯ СТРАНИЦА (index.html)                                         */
/* ===================================================================== */
function initHome() {
  // звёзды
  const stars = document.getElementById('stars');
  for (let i = 0; i < 130; i++) {
    const s = el('div', 'star');
    const size = Math.random() * 2.5 + 0.5;
    Object.assign(s.style, {
      left: Math.random() * 100 + '%', top: Math.random() * 100 + '%',
      width: size + 'px', height: size + 'px',
      animationDelay: Math.random() * 3 + 's'
    });
    stars.appendChild(s);
  }

  // тексты
  document.getElementById('title').textContent = TEXT.title;
  document.getElementById('subtitle').textContent = TEXT.subtitle;
  document.getElementById('startBtn').textContent = TEXT.start;
  document.getElementById('aboutBtn').textContent = TEXT.about;

  // окно «О нас»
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
/* КОСМОС: звёзды с лёгким дрейфом, мерцанием и редкими метеорами      */
/* ===================================================================== */
function initSpace() {
  const cv = document.createElement('canvas'); cv.id = 'space';
  document.body.prepend(cv);
  const ctx = cv.getContext('2d');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LAYERS = [ { n: 90, v: 4,  r: [0.4, 0.9], p: 4 },    // далёкие
                   { n: 50, v: 9,  r: [0.7, 1.3], p: 10 },
                   { n: 22, v: 18, r: [1.1, 2.0], p: 22 } ]; // ближние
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
      ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(s.r), Math.ceil(s.r));   // квадратные «пиксельные» звёзды
    }
    ctx.globalAlpha = 1;
    // редкая падающая звезда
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
/* ПЕРСОНАЖ: выезжает слева, снизу печатает реплики. Клик / Enter / Пробел */
/* ===================================================================== */
const POSES = 3;                       // сколько поз у персонажа: IMGS/hero1.png ... hero3.png
const POSE_PATTERN = [1, 2, 1, 3, 2, 3, 1, 3, 2];   // порядок поз, если у реплики не указан pose
function makeRobotChar() {
  const robot = el('div'); robot.id = 'robotChar';
  const ri = el('img'); ri.alt = ''; ri.draggable = false; ri.src = '../IMGS/robot.png';
  robot.appendChild(ri);
  document.body.appendChild(robot);
  return robot;
}
let dialogActive = false;
function startDialog(rawLines, onDone, opts) {
  opts = opts || {};
  if (!rawLines || !rawLines.length || dialogActive) return;
  dialogActive = true;
  // реплика: строка, либо объект { t: 'текст', pose: 2, who: 'robot' }  (who: 'hero' по умолчанию)
  const L = rawLines.map((l, i) => {
    const o = typeof l === 'string' ? { t: l } : l;
    return { t: o.t, who: o.who || 'hero', pose: o.pose || POSE_PATTERN[i % POSE_PATTERN.length] };
  });
  for (let p = 1; p <= POSES; p++) { const pre = new Image(); pre.src = '../IMGS/hero' + p + '.png'; }
  const firstHero = L.find(l => l.who === 'hero') || L[0];
  const hero = el('div'); hero.id = 'hero';
  const heroImg = el('img'); heroImg.alt = ''; heroImg.draggable = false; heroImg.src = '../IMGS/hero' + firstHero.pose + '.png';
  hero.appendChild(heroImg); let curPose = firstHero.pose;
  document.body.appendChild(hero);

  // робот справа — только если в диалоге есть его реплики
  let robot = null, robotWasThere = false;
  if (L.some(l => l.who === 'robot')) {
    robot = document.getElementById('robotChar');            // робот уже стоит справа (после первого разговора)
    robotWasThere = !!robot;
    if (!robot) robot = makeRobotChar();
  }
  const box = el('div'); box.id = 'dlg';
  box.innerHTML = '<div class="name"></div><div class="txt"></div><div class="next">' + TEXT.next + '</div>';
  document.body.appendChild(box);
  const nameEl = box.querySelector('.name'), txt = box.querySelector('.txt'), nextEl = box.querySelector('.next');
  let i = 0, pos = 0, timer = null, typing = false, closed = false;

  function setSpeaker() {
    const robotTalks = L[i].who === 'robot';
    nameEl.textContent = robotTalks ? TEXT.robotName : TEXT.speaker;
    box.classList.toggle('robot', robotTalks);
    hero.classList.toggle('dim', !!robot && robotTalks);          // тот, кто молчит, затемнён
    if (robot) robot.classList.toggle('dim', !robotTalks);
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
    hero.classList.remove('in'); box.classList.remove('in');
    if (robot && !opts.keepRobot) robot.classList.remove('in');
    if (robot && opts.keepRobot) { robot.classList.remove('dim'); robot.classList.add('idle'); }
    document.removeEventListener('keydown', onKey);
    setTimeout(() => { hero.remove(); box.remove(); if (robot && !opts.keepRobot) robot.remove(); dialogActive = false; if (onDone) onDone(); }, 800);
  }
  function onKey(e) {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); advance(); }
  }
  box.addEventListener('click', advance);
  document.addEventListener('keydown', onKey);
  requestAnimationFrame(() => requestAnimationFrame(() => { hero.classList.add('in'); box.classList.add('in'); if (robot) robot.classList.add('in'); }));
  setTimeout(type, robotWasThere ? 400 : 700);
}

/* ===================================================================== */
/* УРОВЕНЬ (lvlN.html вызывает setupLevel({...}))                        */
/* ===================================================================== */
const TERMINAL_IMG = '../IMGS/terminal.png';
const TW = 688, TH = 864;                                  // размер terminal.png
const COLS = [[104, 252], [272, 418], [440, 586]];          // колонки кнопок (px)
const ROWS = [[328, 425], [444, 541], [562, 659], [672, 776]]; // ряды кнопок (px)
const KEYS = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['X', '0', 'OK']];

/* ===================================================================== */
/* ОБЪЕКТ НА КАРТИНКЕ, НА КОТОРЫЙ МОЖНО НАЖАТЬ (дверь, робот...)         */
/* при наведении: объект светлеет, от контура расходятся чёрточки блеска  */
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
  poly.remove_ = () => { svg.remove(); glow.remove(); rays.remove(); };   // убрать объект с картинки
  return poly;
}

function setupLevel(cfg) {
  initSpace();
  const room = document.getElementById('room');
  const modal = el('div'); modal.id = 'modal'; document.body.appendChild(modal);
  let busy = false;

  /* --- комната: картинка, дверь, подписи --- */
  const img = el('img'); img.draggable = false; img.src = cfg.image; img.alt = cfg.title; room.appendChild(img);

  /* дверь: многоугольник (точки в % от картинки) или прямоугольник door:{x,y,w,h} */
  const pts = cfg.doorPoly || [
    [cfg.door.x, cfg.door.y], [cfg.door.x + cfg.door.w, cfg.door.y],
    [cfg.door.x + cfg.door.w, cfg.door.y + cfg.door.h], [cfg.door.x, cfg.door.y + cfg.door.h]
  ];
  const door = makeHotspot(room, cfg.image, pts);

  /* робот: cfg.robot = { poly, dialog, hint }.
     1) на картинке на него можно нажать ОДИН раз: идёт первый разговор;
     2) потом робот остаётся справа, и на него можно нажимать, чтобы получить подсказку (cfg.robot.hint) */
  if (cfg.robot) {
    const spot = makeHotspot(room, cfg.image, cfg.robot.poly);
    spot.addEventListener('click', () => {
      if (dialogActive) return;
      spot.remove_();                                             // на картинке его больше нет
      startDialog(cfg.robot.dialog, () => {
        const rc = document.getElementById('robotChar');
        rc.addEventListener('click', () => startDialog(cfg.robot.hint || cfg.robot.dialog, null, { keepRobot: true }));
      }, { keepRobot: true });
    });
  }

  room.appendChild(el('div', 'hud', cfg.level + '/10'));

  if (location.hash === '#debug') enableDebug(room);

  /* персонаж и его реплики в начале уровня */
  startDialog(cfg.dialog);

  /* --- открыть / закрыть терминал --- */
  function open() {
    modal.innerHTML = '';
    modal.classList.add('open');
    modal.appendChild(cfg.mode === 'text' ? buildConsole() : buildKeypad());
  }
  function close() { if (!busy) modal.classList.remove('open'); }
  door.addEventListener('click', open);
  modal.addEventListener('mousedown', e => { if (e.target === modal) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  /* --- успех: переход на следующий уровень --- */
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

  /* ---------------- цифровая панель ---------------- */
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

  /* ---------------- текстовая консоль (для флагов) ---------------- */
  function buildConsole() {
    const box = el('div', 'console');
    box.innerHTML =
      '<div class="dim">' + TEXT.consoleTitle + '</div>' +
      '<div class="dim">' + TEXT.consoleHint + '</div>' +
      '<div id="clog"></div>' +
      '<div class="line">&gt; <input id="cin" placeholder="FLAG{...}" autocomplete="off" spellcheck="false"></div>';
    const input = box.querySelector('#cin'), log = box.querySelector('#clog');
    setTimeout(() => input.focus(), 50);

    input.addEventListener('keydown', async e => {
      if (e.key !== 'Enter' || busy) return;
      const v = input.value; input.value = '';
      if (!v.trim()) return;
      if (await isCorrect(v, cfg)) {
        beep(660, .1); setTimeout(() => beep(880, .2), 110);
        log.appendChild(el('div', 'good', TEXT.consoleOk));
        success();
      } else {
        beep(110, .3);
        log.appendChild(el('div', 'bad', TEXT.consoleBad));
      }
    });
    return box;
  }
}

/* ===================================================================== */
/* РЕЖИМ НАСТРОЙКИ ДВЕРИ: откройте страницу с  #debug  в конце адреса     */
/* и обведите мышью дверь — внизу появятся готовые проценты.             */
/* ===================================================================== */
function enableDebug(room) {
  const out = el('div');
  Object.assign(out.style, { position: 'fixed', left: '10px', bottom: '10px', zIndex: 99,
    background: '#000c', color: '#ff0', padding: '8px 12px', font: '13px monospace', borderRadius: '4px' });
  out.textContent = 'DEBUG: обведите дверь мышью';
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

/* нельзя выделять и таскать картинки */
document.addEventListener('dragstart', e => e.preventDefault());
document.addEventListener('selectstart', e => { if (!e.target.closest || !e.target.closest('input')) e.preventDefault(); });
