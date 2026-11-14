(() => {
  'use strict';

  // ---------- Setup ----------
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = 960, H = 540, PAD = 12;
  const TAU = Math.PI * 2;
  const SPAWN = { x: 92, y: H / 2, r: 40 };
  const GOAL = { x: W - 92, y: H / 2, r: 30 };

  const C = {
    ink: '#14171a', rubber: '#2c3238', rubberTop: '#4a535c',
    court: '#2b8266', line: '#f2f4f1', ball: '#ff7a1a',
    red: '#ec3750', steel: '#8b969e', shadow: 'rgba(6, 28, 20, 0.38)'
  };
  const DISPLAY = '800 150px "Big Shoulders Display", Impact, sans-serif';

  const el = {
    levelLabel: document.getElementById('hudLevelLabel'),
    name: document.getElementById('hudName'),
    bounces: document.getElementById('hudBounces'),
    score: document.getElementById('hudScore'),
    time: document.getElementById('hudTime'),
    overlay: document.getElementById('overlay'),
    title: document.getElementById('ovTitle'),
    text: document.getElementById('ovText'),
    btn: document.getElementById('startBtn'),
    label: document.getElementById('startLabel')
  };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- Levels ----------
  // npc: move { ax, ay } = patrol amplitude (px), freq = speed, phase = offset
  //      spread = bullets per shot, burst = shots per volley
  // walls: x, y, w, h (optional move, same format as npcs)
  const PI = Math.PI;
  const LEVELS = [
    { name: 'Warm up', npcs: [
      { x: 500, y: 70,  fire: 1.9, speed: 210 },
      { x: 500, y: 470, fire: 1.9, speed: 210, delay: 0.9 }
    ]},
    { name: 'Crossfire', npcs: [
      { x: 380, y: 270, fire: 1.5, speed: 250, move: { ay: 190, freq: 1.1 } },
      { x: 620, y: 270, fire: 1.5, speed: 250, move: { ay: 190, freq: 1.1, phase: PI }, delay: 0.7 },
      { x: 790, y: 70,  fire: 1.9, speed: 230 }
    ]},
    { name: 'Cover', walls: [
      { x: 260, y: 110, w: 36, h: 110 },
      { x: 260, y: 320, w: 36, h: 110 },
      { x: 520, y: 200, w: 36, h: 140 }
    ], npcs: [
      { x: 420, y: 60,  fire: 1.7, speed: 230 },
      { x: 420, y: 480, fire: 1.7, speed: 230, delay: 0.8 },
      { x: 740, y: 270, fire: 1.6, speed: 240, move: { ay: 170, freq: 1.0 } }
    ]},
    { name: 'Spread shot', npcs: [
      { x: 330, y: 80,  fire: 2.0, speed: 230, spread: 3 },
      { x: 330, y: 460, fire: 2.0, speed: 230, spread: 3, delay: 1.0 },
      { x: 600, y: 270, fire: 1.4, speed: 270, move: { ay: 210, freq: 1.4 } },
      { x: 800, y: 270, fire: 2.2, speed: 240, spread: 3, move: { ay: 120, freq: 0.8 }, delay: 0.5 }
    ]},
    { name: 'Burst', walls: [
      { x: 430, y: 0,   w: 34, h: 170 },
      { x: 430, y: 370, w: 34, h: 170 }
    ], npcs: [
      { x: 320, y: 270, fire: 2.4, speed: 260, burst: 3 },
      { x: 640, y: 100, fire: 2.6, speed: 260, burst: 3 },
      { x: 640, y: 440, fire: 2.6, speed: 260, burst: 3, delay: 1.2 },
      { x: 800, y: 270, fire: 1.8, speed: 240 }
    ]},
    { name: 'Corridor', walls: [
      { x: 240, y: 0,   w: 30, h: 200 },
      { x: 240, y: 340, w: 30, h: 200 },
      { x: 520, y: 0,   w: 30, h: 110 },
      { x: 520, y: 250, w: 30, h: 290 },
      { x: 700, y: 0,   w: 30, h: 300 },
      { x: 700, y: 430, w: 30, h: 110 }
    ], npcs: [
      { x: 390, y: 60,  fire: 1.5, speed: 240 },
      { x: 390, y: 480, fire: 1.5, speed: 240, delay: 0.7 },
      { x: 620, y: 60,  fire: 1.6, speed: 240 },
      { x: 620, y: 400, fire: 1.6, speed: 240, delay: 0.9 },
      { x: 830, y: 100, fire: 1.8, speed: 250 },
      { x: 830, y: 450, fire: 1.8, speed: 250, delay: 0.9 }
    ]},
    { name: 'Pendulum', npcs: [
      { x: 480, y: 90,  fire: 1.7, speed: 250, move: { ax: 280, freq: 0.9 } },
      { x: 480, y: 450, fire: 1.7, speed: 250, move: { ax: 280, freq: 0.9, phase: PI }, delay: 0.8 },
      { x: 800, y: 270, fire: 1.3, speed: 260, move: { ay: 230, freq: 1.5 } },
      { x: 300, y: 270, fire: 1.8, speed: 240, spread: 3, move: { ay: 200, freq: 1.2 }, delay: 0.4 }
    ]},
    { name: 'Sliding doors', walls: [
      { x: 300, y: 60,  w: 34, h: 200, move: { ay: 90, freq: 1.0 } },
      { x: 300, y: 340, w: 34, h: 200, move: { ay: 90, freq: 1.0, phase: PI } },
      { x: 600, y: 60,  w: 34, h: 200, move: { ay: 90, freq: 1.3, phase: 1.5 } },
      { x: 600, y: 340, w: 34, h: 200, move: { ay: 90, freq: 1.3, phase: 1.5 + PI } }
    ], npcs: [
      { x: 450, y: 270, fire: 1.6, speed: 250 },
      { x: 790, y: 100, fire: 2.4, speed: 260, burst: 3 },
      { x: 790, y: 440, fire: 2.4, speed: 260, burst: 3, delay: 1.2 }
    ]},
    { name: 'Pillars', walls: [
      { x: 220, y: 90,  w: 34, h: 90 },
      { x: 220, y: 360, w: 34, h: 90 },
      { x: 380, y: 200, w: 34, h: 140 },
      { x: 540, y: 90,  w: 34, h: 90 },
      { x: 540, y: 360, w: 34, h: 90 },
      { x: 700, y: 200, w: 34, h: 140 }
    ], npcs: [
      { x: 300, y: 270, fire: 1.3, speed: 290, move: { ay: 200, freq: 1.5 } },
      { x: 620, y: 270, fire: 1.3, speed: 290, move: { ay: 200, freq: 1.5, phase: PI }, delay: 0.6 },
      { x: 820, y: 90,  fire: 2.0, speed: 250, spread: 3, move: { ax: 70, freq: 1.0 } },
      { x: 820, y: 450, fire: 2.0, speed: 250, spread: 3, move: { ax: 70, freq: 1.0, phase: PI }, delay: 1.0 }
    ]},
    { name: 'Bounce back', walls: [
      { x: 300, y: 0,   w: 30, h: 150 },
      { x: 300, y: 390, w: 30, h: 150 },
      { x: 600, y: 170, w: 34, h: 200, move: { ay: 130, freq: 1.0 } }
    ], npcs: [
      { x: 200, y: 480, fire: 2.2, speed: 260, burst: 3, move: { ax: 70, freq: 1.2 } },
      { x: 200, y: 60,  fire: 2.2, speed: 260, burst: 3, move: { ax: 70, freq: 1.2, phase: PI }, delay: 0.9 },
      { x: 450, y: 270, fire: 1.2, speed: 300, spread: 3, move: { ay: 210, freq: 1.6 } },
      { x: 740, y: 100, fire: 1.5, speed: 270, spread: 3, move: { ax: 110, freq: 1.0 }, delay: 0.4 },
      { x: 740, y: 440, fire: 1.5, speed: 270, spread: 3, move: { ax: 110, freq: 1.0, phase: PI }, delay: 0.8 }
    ]}
  ];

  // ---------- State ----------
  let state = 'menu'; // menu | play | bounce | clear | win
  let levelIndex = 0;
  let bounces = 0, score = 0, time = 0;
  let npcs = [], walls = [], bullets = [], particles = [];
  let shake = 0, clearT = 0, introT = 0, now = 0;

  const p = {
    x: SPAWN.x, y: SPAWN.y, vx: 0, vy: 0, r: 16,
    z: 0, shield: 0, shieldCd: 0, invuln: 0, landT: 99, face: 0
  };
  const bounce = { t: 0, dur: 1, from: { x: 0, y: 0 }, height: 80 };
  const keys = { left: false, right: false, up: false, down: false };

  // ---------- Helpers ----------
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOutCubic = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  let actx = null;
  function sfx(f1, f2, dur, type = 'sine', vol = 0.06) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t = actx.currentTime;
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f1, t);
      o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(actx.destination);
      o.start(t);
      o.stop(t + dur);
    } catch (e) { /* audio is optional */ }
  }

  function burst(x, y, color, n, speed, life = 0.6, size = 6) {
    for (let i = 0; i < n && particles.length < 400; i++) {
      const a = Math.random() * TAU;
      const s = speed * (0.3 + Math.random() * 0.7);
      particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, color, size });
    }
  }

  function circleHitsRect(x, y, r, w) {
    const cx = clamp(x, w.x, w.x + w.w), cy = clamp(y, w.y, w.y + w.h);
    return (x - cx) * (x - cx) + (y - cy) * (y - cy) < r * r;
  }

  function pushOutOfWall(w) {
    const cx = clamp(p.x, w.x, w.x + w.w), cy = clamp(p.y, w.y, w.y + w.h);
    const dx = p.x - cx, dy = p.y - cy;
    const d = Math.hypot(dx, dy);
    if (d >= p.r) return;
    if (d > 0.0001) {
      const nx = dx / d, ny = dy / d;
      p.x = cx + nx * p.r;
      p.y = cy + ny * p.r;
      const vn = p.vx * nx + p.vy * ny;
      if (vn < 0) { p.vx -= vn * nx; p.vy -= vn * ny; }
    } else {
      const l = p.x - w.x, r = w.x + w.w - p.x, t = p.y - w.y, b = w.y + w.h - p.y;
      const m = Math.min(l, r, t, b);
      if (m === l) p.x = w.x - p.r;
      else if (m === r) p.x = w.x + w.w + p.r;
      else if (m === t) p.y = w.y - p.r;
      else p.y = w.y + w.h + p.r;
    }
  }

  function setOverlay(show, title, text, label) {
    if (title) el.title.textContent = title;
    if (text) el.text.textContent = text;
    if (label) el.label.textContent = label;
    el.overlay.classList.toggle('hidden', !show);
  }

  function formatTime(s) {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return m + ':' + String(sec).padStart(2, '0');
  }

  let lastHud = '';
  function updateHud() {
    const key = [levelIndex, bounces, score, Math.floor(time)].join('|');
    if (key === lastHud) return;
    lastHud = key;
    el.levelLabel.textContent = 'Level ' + (levelIndex + 1) + ' of ' + LEVELS.length;
    el.name.textContent = LEVELS[levelIndex].name;
    el.bounces.textContent = bounces;
    el.score.textContent = score;
    el.time.textContent = formatTime(time);
  }

  // ---------- Game flow ----------
  function loadLevel(i) {
    levelIndex = i;
    const L = LEVELS[i];
    walls = (L.walls || []).map(w => ({ ...w, bx: w.x, by: w.y, t: 0 }));
    npcs = L.npcs.map(n => ({
      ...n, bx: n.x, by: n.y, t: 0, r: 18,
      cd: n.delay !== undefined ? n.delay + 0.6 : n.fire,
      stun: 0, charge: 0, queue: 0, qt: 0, burst: n.burst || 1
    }));
    bullets = [];
    Object.assign(p, { x: SPAWN.x, y: SPAWN.y, vx: 0, vy: 0, z: 0, shield: 0, shieldCd: 0, invuln: 1, landT: 0 });
    introT = 1.8;
    state = 'play';
  }

  function startGame() {
    bounces = 0; score = 0; time = 0;
    particles = [];
    setOverlay(false);
    loadLevel(0);
    sfx(400, 800, 0.2, 'triangle');
  }

  function getHit(i) {
    const b = bullets[i];
    state = 'bounce';
    bounces++;
    bounce.t = 0;
    bounce.from = { x: p.x, y: p.y };
    const d = Math.hypot(p.x - SPAWN.x, p.y - SPAWN.y);
    bounce.dur = clamp(0.55 + d / 1100, 0.7, 1.2);
    bounce.height = clamp(40 + d * 0.12, 50, 110);
    shake = 10;
    burst(p.x, p.y, C.ball, 14, 240, 0.6, 7);
    burst(p.x, p.y, C.line, 8, 200, 0.5, 5);
    sfx(220, 70, 0.3, 'sawtooth', 0.07);
    bullets.splice(i, 1);
    return b;
  }

  function useShield() {
    if (state !== 'play' || p.shieldCd > 0) return;
    p.shield = 0.22;
    p.shieldCd = 0.7;
    sfx(500, 900, 0.12, 'triangle', 0.05);
  }

  function fire(n) {
    const lead = 0.25;
    const tx = p.x + p.vx * lead, ty = p.y + p.vy * lead;
    const base = Math.atan2(ty - n.y, tx - n.x);
    const count = n.spread || 1;
    for (let i = 0; i < count; i++) {
      const a = base + (i - (count - 1) / 2) * 0.3;
      bullets.push({
        x: n.x + Math.cos(a) * 20, y: n.y + Math.sin(a) * 20,
        vx: Math.cos(a) * n.speed, vy: Math.sin(a) * n.speed,
        r: 7, speed: n.speed, reflected: false
      });
    }
    sfx(320, 160, 0.1, 'square', 0.03);
  }

  // ---------- Update ----------
  function updateWalls(dt) {
    for (const w of walls) {
      w.t += dt;
      const m = w.move || {};
      const s = Math.sin(w.t * (m.freq || 0) + (m.phase || 0));
      w.x = w.bx + (m.ax || 0) * s;
      w.y = w.by + (m.ay || 0) * s;
    }
  }

  function updateNpcs(dt) {
    for (const n of npcs) {
      n.t += dt;
      const m = n.move || {};
      const s = Math.sin(n.t * (m.freq || 0) + (m.phase || 0));
      n.x = n.bx + (m.ax || 0) * s;
      n.y = n.by + (m.ay || 0) * s;

      if (n.stun > 0) { n.stun -= dt; n.charge = 0; n.queue = 0; continue; }
      if (state !== 'play') { n.charge = 0; continue; }

      if (n.queue > 0) {
        n.qt -= dt;
        if (n.qt <= 0) { fire(n); n.queue--; n.qt = 0.14; }
        continue;
      }
      n.cd -= dt;
      n.charge = n.cd < 0.4 ? 1 - Math.max(n.cd, 0) / 0.4 : 0;
      if (n.cd <= 0) {
        fire(n);
        n.cd = n.fire;
        n.charge = 0;
        if (n.burst > 1) { n.queue = n.burst - 1; n.qt = 0.14; }
      }
    }
  }

  function updatePlayer(dt) {
    if (state === 'play') {
      const ix = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      const iy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      const len = Math.hypot(ix, iy) || 1;
      const speed = 250;
      const k = 1 - Math.exp(-14 * dt); // frame-rate independent smoothing
      p.vx += ((ix / len) * speed - p.vx) * k;
      p.vy += ((iy / len) * speed - p.vy) * k;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      for (let pass = 0; pass < 2; pass++) for (const w of walls) pushOutOfWall(w);
      p.x = clamp(p.x, PAD + p.r, W - PAD - p.r);
      p.y = clamp(p.y, PAD + p.r, H - PAD - p.r);
      if (Math.hypot(p.vx, p.vy) > 20) p.face = Math.atan2(p.vy, p.vx);

      if (Math.hypot(p.x - GOAL.x, p.y - GOAL.y) < GOAL.r) {
        state = 'clear';
        clearT = 1.2;
        score += 500;
        burst(GOAL.x, GOAL.y, C.ball, 18, 320, 0.9, 8);
        burst(GOAL.x, GOAL.y, C.line, 14, 280, 0.8, 6);
        sfx(500, 1200, 0.4, 'triangle', 0.07);
      }
    } else if (state === 'bounce') {
      bounce.t += dt;
      const k = clamp(bounce.t / bounce.dur, 0, 1);
      const e = easeInOutCubic(k);
      p.x = lerp(bounce.from.x, SPAWN.x, e);
      p.y = lerp(bounce.from.y, SPAWN.y, e);
      p.z = Math.sin(PI * k) * bounce.height;
      p.vx = p.vy = 0;
      if (k >= 1) {
        state = 'play';
        p.z = 0;
        p.landT = 0;
        p.invuln = 1;
        burst(SPAWN.x, SPAWN.y, C.line, 12, 180, 0.45, 5);
        sfx(160, 80, 0.15, 'sine', 0.08);
      }
    }
    p.landT += dt;
    p.shield = Math.max(0, p.shield - dt);
    p.shieldCd = Math.max(0, p.shieldCd - dt);
    p.invuln = Math.max(0, p.invuln - dt);
  }

  function nearestNpc(x, y) {
    let best = null, bd = Infinity;
    for (const n of npcs) {
      const d = Math.hypot(n.x - x, n.y - y) + (n.stun > 0 ? 400 : 0);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }

  function updateBullets(dt) {
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < -40 || b.x > W + 40 || b.y < -40 || b.y > H + 40) { bullets.splice(i, 1); continue; }

      let blocked = false;
      for (const w of walls) {
        if (circleHitsRect(b.x, b.y, b.r, w)) { blocked = true; break; }
      }
      if (blocked) {
        burst(b.x, b.y, b.reflected ? C.line : C.red, 5, 140, 0.35, 4);
        bullets.splice(i, 1);
        continue;
      }

      if (b.reflected) {
        for (const n of npcs) {
          if (Math.hypot(n.x - b.x, n.y - b.y) < n.r + b.r) {
            n.stun = 2.2;
            score += 100;
            burst(n.x, n.y, C.red, 12, 260, 0.6, 7);
            burst(n.x, n.y, C.line, 8, 220, 0.5, 5);
            sfx(700, 200, 0.2, 'square', 0.06);
            shake = Math.max(shake, 6);
            bullets.splice(i, 1);
            break;
          }
        }
        continue;
      }

      if (state !== 'play') continue;
      const d = Math.hypot(p.x - b.x, p.y - b.y);
      if (p.shield > 0 && d < p.r + 28) {
        const target = nearestNpc(b.x, b.y);
        if (target) {
          const a = Math.atan2(target.y - b.y, target.x - b.x);
          b.vx = Math.cos(a) * b.speed * 1.6;
          b.vy = Math.sin(a) * b.speed * 1.6;
          b.reflected = true;
          score += 25;
          burst(b.x, b.y, C.line, 6, 200, 0.35, 5);
          sfx(800, 1200, 0.08, 'triangle', 0.05);
        }
      } else if (p.invuln <= 0 && d < p.r + b.r) {
        getHit(i);
      }
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const q = particles[i];
      q.life -= dt;
      if (q.life <= 0) { particles.splice(i, 1); continue; }
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vx *= 1 - 2.5 * dt;
      q.vy *= 1 - 2.5 * dt;
    }
  }

  function update(dt) {
    now += dt;
    if (state === 'play' || state === 'bounce') time += dt;
    if (state === 'play') introT = Math.max(0, introT - dt);
    updateWalls(dt);
    updateNpcs(dt);
    updatePlayer(dt);
    updateBullets(dt);
    updateParticles(dt);
    shake = Math.max(0, shake - 40 * dt);

    if (state === 'clear') {
      clearT -= dt;
      if (clearT <= 0) {
        if (levelIndex + 1 < LEVELS.length) {
          loadLevel(levelIndex + 1);
        } else {
          state = 'win';
          setOverlay(true, 'Court cleared',
            LEVELS.length + ' levels done in ' + formatTime(time) + ' with ' + bounces +
            (bounces === 1 ? ' bounce' : ' bounces') + '. Final score ' + score + '.',
            'Play again');
        }
      }
    }
    updateHud();
  }

  // ---------- Drawing ----------
  function drawFloor() {
    ctx.fillStyle = C.court;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let x = 0; x < W; x += 160) ctx.fillRect(x, 0, 80, H);

    ctx.strokeStyle = C.line;
    ctx.lineWidth = 3;
    ctx.strokeRect(PAD, PAD, W - PAD * 2, H - PAD * 2);

    ctx.strokeStyle = 'rgba(242,244,241,0.35)';
    ctx.beginPath();
    ctx.moveTo(W / 2, PAD);
    ctx.lineTo(W / 2, H - PAD);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, 56, 0, TAU);
    ctx.stroke();
  }

  function drawMarks() {
    // start circle
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(SPAWN.x, SPAWN.y, SPAWN.r, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(242,244,241,0.75)';
    ctx.font = '600 13px Archivo, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('start', SPAWN.x, SPAWN.y + SPAWN.r + 16);

    // hoop seen from above
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.strokeStyle = C.line;
    ctx.beginPath();
    ctx.arc(GOAL.x, GOAL.y, GOAL.r * 1.7, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(242,244,241,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      ctx.beginPath();
      ctx.moveTo(GOAL.x + Math.cos(a) * 6, GOAL.y + Math.sin(a) * 6);
      ctx.lineTo(GOAL.x + Math.cos(a) * GOAL.r * 0.75, GOAL.y + Math.sin(a) * GOAL.r * 0.75);
      ctx.stroke();
    }
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(GOAL.x, GOAL.y, GOAL.r * 0.85, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = C.ball;
    ctx.lineWidth = 6;
    ctx.stroke();
  }

  function drawBouncePath() {
    if (state !== 'bounce') return;
    const k0 = bounce.t / bounce.dur;
    ctx.fillStyle = C.line;
    for (let i = 0; i <= 20; i++) {
      const k = i / 20;
      if (k < k0) continue;
      const e = easeInOutCubic(k);
      const x = lerp(bounce.from.x, SPAWN.x, e);
      const y = lerp(bounce.from.y, SPAWN.y, e) - Math.sin(PI * k) * bounce.height;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, TAU);
      ctx.fill();
    }
  }

  function drawWalls() {
    for (const w of walls) {
      ctx.fillStyle = C.shadow;
      ctx.fillRect(w.x + 10, w.y + 14, w.w, w.h);
    }
    for (const w of walls) {
      ctx.fillStyle = '#0d0f11';
      ctx.fillRect(w.x, w.y + 8, w.w, w.h);
      ctx.fillStyle = C.rubber;
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = C.rubberTop;
      ctx.fillRect(w.x, w.y, w.w, 3);
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 3;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
    }
  }

  function drawNpcs() {
    for (const n of npcs) {
      const stunned = n.stun > 0;
      const aim = Math.atan2(p.y - n.y, p.x - n.x);

      ctx.fillStyle = C.shadow;
      ctx.beginPath();
      ctx.ellipse(n.x + 7, n.y + 10, n.r + 2, n.r - 2, 0, 0, TAU);
      ctx.fill();

      // barrel
      ctx.save();
      ctx.translate(n.x, n.y);
      ctx.rotate(aim);
      ctx.fillStyle = C.rubber;
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 3;
      ctx.fillRect(6, -7, n.r + 10, 14);
      ctx.strokeRect(6, -7, n.r + 10, 14);
      ctx.restore();

      // body
      ctx.fillStyle = stunned ? C.steel : C.red;
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, TAU);
      ctx.fill();
      ctx.stroke();

      if (stunned) {
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(n.x - 6, n.y - 6); ctx.lineTo(n.x + 6, n.y + 6);
        ctx.moveTo(n.x + 6, n.y - 6); ctx.lineTo(n.x - 6, n.y + 6);
        ctx.stroke();
      } else {
        ctx.fillStyle = C.line;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 7, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = C.ink;
        ctx.beginPath();
        ctx.arc(n.x + Math.cos(aim) * 2.5, n.y + Math.sin(aim) * 2.5, 3, 0, TAU);
        ctx.fill();
      }

      if (n.charge > 0) {
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r + 4 + (1 - n.charge) * 14, 0, TAU);
        ctx.stroke();
      }
    }
  }

  function drawBullets() {
    for (const b of bullets) {
      ctx.fillStyle = C.shadow;
      ctx.beginPath();
      ctx.ellipse(b.x + 5, b.y + 8, b.r, b.r * 0.8, 0, 0, TAU);
      ctx.fill();

      ctx.fillStyle = b.reflected ? C.line : C.red;
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, TAU);
      ctx.fill();
      ctx.stroke();
      if (!b.reflected) {
        ctx.fillStyle = C.line;
        ctx.beginPath();
        ctx.arc(b.x - 2, b.y - 2, 2, 0, TAU);
        ctx.fill();
      }
    }
  }

  function drawPlayer() {
    // shadow stays on the floor and shrinks as the ball rises
    const sh = 1 - Math.min(p.z / 170, 0.55);
    ctx.fillStyle = C.shadow;
    ctx.beginPath();
    ctx.ellipse(p.x + 6, p.y + 11, p.r * sh, p.r * 0.7 * sh, 0, 0, TAU);
    ctx.fill();

    // squash and stretch (damped spring after landing)
    let sx = 1;
    if (p.landT < 1.2) sx = 1 + 0.38 * Math.exp(-7 * p.landT) * Math.cos(20 * p.landT);
    if (state === 'bounce') sx = 1 - 0.15 * Math.sin(PI * (bounce.t / bounce.dur));

    if (p.invuln > 0 && Math.floor(now * 14) % 2 === 0) ctx.globalAlpha = 0.5;

    ctx.save();
    ctx.translate(p.x, p.y - p.z);
    ctx.scale(sx, 1 / sx);

    ctx.fillStyle = C.ball;
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, TAU);
    ctx.clip();
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-p.r * 1.35, 0, p.r * 0.85, -0.9, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(p.r * 1.35, 0, p.r * 0.85, PI - 0.9, PI + 0.9);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, TAU);
    ctx.stroke();

    const ex = Math.cos(p.face) * 2.5, ey = Math.sin(p.face) * 2.5;
    ctx.fillStyle = C.line;
    ctx.lineWidth = 2;
    for (const dx of [-5, 5]) {
      ctx.beginPath();
      ctx.arc(dx + ex, -2 + ey, 4.2, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = C.ink;
    for (const dx of [-5, 5]) {
      ctx.beginPath();
      ctx.arc(dx + ex * 1.6, -2 + ey * 1.6, 1.8, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;

    if (p.shield > 0) {
      const k = 1 - p.shield / 0.22;
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 5;
      ctx.setLineDash([12, 8]);
      ctx.lineDashOffset = -now * 60;
      ctx.beginPath();
      ctx.arc(p.x, p.y - p.z, p.r + 10 + k * 16, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function drawParticles() {
    for (const q of particles) {
      const s = q.size * (q.life / q.max);
      ctx.fillStyle = q.color;
      ctx.fillRect(q.x - s / 2, q.y - s / 2, s, s);
    }
  }

  function paintedText(text, y, alpha) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = DISPLAY;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = C.ink;
    ctx.fillText(text, W / 2 + 6, y + 6);
    ctx.fillStyle = C.line;
    ctx.fillText(text, W / 2, y);
    ctx.globalAlpha = 1;
  }

  function drawBanner() {
    if (state === 'play' && introT > 0) {
      paintedText(LEVELS[levelIndex].name, H / 2, Math.min(1, introT / 0.4));
    }
    if (state === 'clear') paintedText('Cleared', H / 2, 1);

    if (state === 'play' && p.shieldCd > 0) {
      ctx.fillStyle = C.ink;
      ctx.fillRect(W / 2 - 42, H - 30, 84, 10);
      ctx.fillStyle = C.line;
      ctx.fillRect(W / 2 - 40, H - 28, 80 * (1 - p.shieldCd / 0.7), 6);
    }
  }

  function draw() {
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    drawFloor();
    drawMarks();
    drawBouncePath();
    drawWalls();
    drawNpcs();
    drawBullets();
    drawPlayer();
    drawParticles();
    ctx.restore();
    drawBanner();
  }

  // ---------- Input ----------
  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down'
  };

  window.addEventListener('keydown', e => {
    if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); }
    if (e.repeat) return;
    if (e.code === 'Space' && state === 'play') { useShield(); e.preventDefault(); }
    if (e.code === 'Enter' && (state === 'menu' || state === 'win')) { startGame(); e.preventDefault(); }
    if (e.code === 'KeyR' && (state === 'play' || state === 'bounce')) loadLevel(levelIndex);
  });
  window.addEventListener('keyup', e => {
    if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false;
  });
  window.addEventListener('blur', () => { keys.left = keys.right = keys.up = keys.down = false; });
  canvas.addEventListener('pointerdown', useShield);
  el.btn.addEventListener('click', startGame);

  // ---------- Loop ----------
  let last = performance.now();
  function frame(t) {
    const dt = Math.min((t - last) / 1000, 1 / 30);
    last = t;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  loadLevel(0);
  state = 'menu';
  requestAnimationFrame(frame);
})();
