'use strict';
const places = [
  {
    name: '노을마루 마을',
    bg: 'village',
    min: 555,
    max: 748,
    sub: '호숫가 언덕 위, 여행자가 쉬어 가는 마을',
  },
  { name: '호박빛 숲', bg: 'grove', min: 553, max: 725, sub: '석등을 따라 종탑으로 이어지는 오래된 숲' },
  { name: '별잠의 종탑', bg: 'shrine', min: 520, max: 740, sub: '별의 수호자가 지키는 고대의 종탑' },
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const $ = (s) => document.querySelector(s);
const scene = $('#scene'),
  g = scene.getContext('2d', { alpha: false });
const images = {},
  keys = new Set();
const heroes = ['kyle', 'luna'];
const view = { x: 0, w: 1600 };
let way = null,
  points = [],
  nearest = null,
  clock = 0,
  step = 0,
  following,
  moving = false;
let sparks = [],
  streaks = [],
  quake = 0;
const assetNames = [
  'village',
  'grove',
  'shrine',
  'inn',
  'cat',
  'chest',
  'rowen',
  'moth',
  'stag',
  'wolf',
  ...heroes,
  ...heroes.flatMap((h) => [0, 1, 2, 3].map((n) => h + '-' + n)),
  'portrait-0',
  'portrait-1',
  'portrait-2',
];
async function preload() {
  // Bound concurrent requests for small local HTTP servers.
  for (let i = 0; i < assetNames.length; i += 4) {
    await Promise.all(
      assetNames.slice(i, i + 4).map(
        (name) =>
          new Promise((resolve, reject) => {
            const img = (images[name] = new Image());
            let retries = 0;
            img.onload = resolve;
            img.onerror = () => {
              if (retries++ < 2)
                setTimeout(() => {
                  img.src = 'assets/' + name + '.webp';
                }, 190);
              else reject(name);
            };
            img.src = 'assets/' + name + '.webp';
          })
      )
    );
  }
}
function resize() {
  const { clientWidth: w, clientHeight: h } = scene;
  const W = $('#game').clientWidth,
    H = $('#game').clientHeight;
  const d = Math.min(devicePixelRatio || 1, 2, 2600 / w, 1900 / h);
  scene.width = Math.round(w * d);
  scene.height = Math.round(h * d);
  view.ratio = w / h;
  document.documentElement.style.fontSize =
    (W / H <= 1.08 ? Math.min(W / 510, H / (battle ? 875 : 600)) : Math.min(W / 1440, H / 740)) + 'px';
  frameCamera();
}
function frameCamera() {
  view.w = battle ? 1600 : clamp(view.ratio * 985, 745, 1560);
  view.x = battle
    ? 0
    : clamp((1600 - view.w) * 0.5 + (state.x - 800) * (view.w < 1300 ? 1 : 0.34), 0, 1600 - view.w);
}
function place(node, x, y) {
  node.style.left = ((x - view.x) * 100) / view.w + '%';
  node.style.top = y / 9 + '%';
}
function resetWalk() {
  way = null;
  moving = false;
  keys.clear();
  nearest = null;
  following = { x: clamp(state.x - state.face * 126, 68, 1532), y: state.y - 20, face: state.face };
  frameCamera();
}
function fieldPoints() {
  const p = [];
  function add(id, x, y, h, label, sprite = id, mark = '', reach = 150) {
    p.push({ id, x, y, h, label, sprite, mark, reach });
  }
  if (state.area === 0) {
    add('inn', 323, 585, 121, '여관 · 상점', 'inn', 'chat');
    add('cat', 483, 683, 56, '고양이 쓰다듬기');
    add(
      'rowen',
      1085,
      611,
      139,
      '로웬과 대화',
      'rowen',
      state.stage === 0 || state.stage === 5 ? 'quest' : 'chat'
    );
    if (!state.chests[0]) add('chest', 1366, 601, 75, '상자 열기');
  }
  if (state.area === 1) {
    if (state.stage === 1) add('wolf', 645, 642, 133, '잿빛 늑대', 'wolf', 'enemy', 192);
    if (!state.chests[1]) add('chest', 852, 563, 77, '상자 열기');
    if (state.stage <= 2) add('moth', 1170, 640, 117, '불꽃나방 무리', 'moth', 'enemy', 192);
    for (const [i, x] of [431, 1173].entries()) {
      if (state.stage > i + 1 && !state.memories[i])
        add('light' + i, x, 557, i ? 176 : 216, '석등 살펴보기', null, 'memory', 163);
    }
  }
  if (state.area === 2) {
    if (state.stage === 3) add('stag', 991, 660, 318, '별의 수호자', 'stag', 'quest', 240);
    else
      add(
        'bell',
        812,
        528,
        173,
        state.stage === 4 ? '종 울리기' : '별의 시련',
        null,
        state.stage === 4 ? 'quest' : 'chat',
        180
      );
  }
  if (state.area > 0) add('west', 38, 658, 0, places[state.area - 1].name, null, 'exit', 116);
  if (state.area < 2) add('east', 1562, 658, 0, places[state.area + 1].name, null, 'exit', 116);
  return p;
}
function setupPoints() {
  $('#game').style.setProperty('--area', 'url("assets/' + places[state.area].bg + '.webp")');
  const root = $('#points');
  root.replaceChildren();
  points = fieldPoints();
  for (const p of points) {
    const el = (p.el = document.createElement('button'));
    el.className = 'point ' + p.id + ' ' + p.mark;
    el.setAttribute('aria-label', p.label);
    el.style.setProperty('--ph', p.h / 9 + '%');
    if (p.mark === 'exit') el.innerHTML = icon('right') + `<span>${p.label}</span>`;
    else {
      const symbol = {
        quest: '!',
        enemy: icon('sword'),
        chat: '<i></i><i></i><i></i>',
        memory: icon('star'),
      }[p.mark];
      el.innerHTML =
        (symbol ? `<span class="badge">${symbol}</span>` : '') +
        `<span class="prompt"><kbd>E</kbd>${p.label}</span>`;
    }
    el.onclick = () => headTo(p);
    root.append(el);
  }
  syncPoints();
}
function syncPoints() {
  let best = Infinity,
    active = null;
  for (const p of points) {
    const dist = Math.hypot(p.x - state.x, (p.y - state.y) * 0.86);
    if (dist < p.reach && dist < best) {
      best = dist;
      active = p;
    }
    place(p.el, p.x, p.y);
    if (p.mark !== 'exit') {
      p.el.style.width = ((p.mark === 'memory' ? 118 : Math.max(80, p.h * 0.85)) * 100) / view.w + '%';
      p.el.style.setProperty('--ph', (p.h * (p.sprite ? heightRatio() : 1)) / 9 + '%');
    }
  }
  nearest = active;
  for (const p of points) p.el.classList.toggle('near', active === p && !moving);
}
function headTo(p) {
  if (battle || screenMode !== 'field') return;
  if (Math.hypot(p.x - state.x, (p.y - state.y) * 0.86) < p.reach) {
    interact(p);
    return;
  }
  const dist = p.mark === 'exit' ? 38 : p.id === 'stag' ? 190 : p.id === 'cat' ? 75 : 114;
  way = { x: p.x + Math.sign(state.x - p.x) * dist, y: p.y, point: p };
}
function navigate(e) {
  if (screenMode !== 'field' && screenMode !== 'battle') return;
  const rect = scene.getBoundingClientRect(),
    area = places[state.area];
  const x = view.x + ((e.clientX - rect.left) / rect.width) * view.w,
    y = ((e.clientY - rect.top) / rect.height) * 900;
  if (battle) {
    if (battle.busy) return;
    const hit = targets().find(
      ({ foe: f }) => Math.abs(f.x - x) < f.h * 0.9 && y > f.y - f.h - 60 && y < f.y
    );
    if (hit) {
      battle.target = hit.i;
      updateCombat();
    }
    return;
  }
  if (state.area === 0 && x > 283 && x < 406 && y > 350 && y < 526)
    return headTo(points.find((p) => p.id === 'inn'));
  if (state.area === 2 && y < 420 && x > 680 && x < 960) return headTo(points[0]);
  way = { x: clamp(x, 64, 1536), y: clamp(y, area.min, area.max), t: clock };
}
function inputAxis(plus, minus) {
  return Number(plus.some((k) => keys.has(k))) - Number(minus.some((k) => keys.has(k)));
}
function walk(dt) {
  let dx = inputAxis(['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']);
  let dy = inputAxis(['KeyS', 'ArrowDown'], ['KeyW', 'ArrowUp']);
  const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 575 : 405;
  const area = places[state.area];
  if (dx || dy) way = null;
  if (way) {
    dx = way.x - state.x;
    dy = (way.y - state.y) * 1.4;
    if (Math.hypot(dx, dy) < dt * speed + 1) {
      const p = way.point;
      way = null;
      moving = false;
      following.moving = false;
      if (p) interact(p);
      return;
    }
  }
  const n = Math.hypot(dx, dy) || 1;
  const px = state.x,
    py = state.y;
  if (Math.abs(dx / n) > 0.05) state.face = Math.sign(dx);
  state.x = clamp(px + (dx / n) * dt * speed, 61, 1539);
  state.y = clamp(py + (dy / n) * dt * speed * 0.72, area.min, area.max);
  // Brushing past a monster starts its encounter, even when walking to the exit.
  const foe = points.find((p) => p.mark === 'enemy' || p.id === 'stag');
  if (foe && state.x >= foe.x - (foe.id === 'stag' ? 160 : 95)) {
    state.x = foe.x - (foe.id === 'stag' ? 161 : 96);
    return interact(foe);
  }
  const travel = Math.hypot(px - state.x, py - state.y);
  moving = travel > 0.01;
  if (moving) {
    const before = step;
    step += travel / 36;
    if (Math.floor(step / 2) !== Math.floor(before / 2)) music.play('step');
  }
  const fx = state.x - following.x,
    fy = state.y - following.y - 18;
  const gap = Math.hypot(fx, fy);
  following.moving = gap > 132;
  if (gap > 132) {
    const ratio = (gap - 131) / gap;
    following.x += fx * ratio;
    following.y += fy * ratio;
    following.face = fx > 0 ? 1 : -1;
  } else if (!moving && gap < 110) {
    const side = state.x < 170 ? -1 : state.x > 1430 ? 1 : state.face;
    following.x = lerp(following.x, state.x - side * 120, dt * 8);
    following.y = lerp(following.y, state.y - 22, dt * 8);
    following.face = state.face;
  }
  if ((state.x >= 1539 && dx > 0 && state.area < 2) || (state.x <= 61 && dx < 0 && state.area > 0)) {
    return interact(points.find((p) => p.id === (dx > 0 ? 'east' : 'west')));
  }
  frameCamera();
  syncPoints();
}
function glow(x, y, r, color, strength = 1) {
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha *= strength;
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, color);
  gr.addColorStop(1, 'transparent');
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
  g.restore();
}
function shade(x, y, w, h, alpha = 0.6) {
  g.save();
  g.translate(x, y);
  g.scale(w, h);
  const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  grad.addColorStop(0, 'rgba(17,8,23,' + alpha + ')');
  grad.addColorStop(0.62, 'rgba(20,9,35,' + alpha * 0.75 + ')');
  grad.addColorStop(1, 'rgba(24,5,28,0)');
  g.fillStyle = grad;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}
function sprite({
  id,
  x,
  y,
  h,
  face = 1,
  run = false,
  frame = 0,
  hit = false,
  cast = false,
  opacity = 1,
  shadow = true,
}) {
  const isHero = heroes.includes(id),
    flying = id === 'moth';
  const phase = clock * 2.6 + x * 0.01;
  const name = cast ? id + '-3' : isHero && run ? id + '-' + [0, 1, 2, 1][Math.floor(frame) % 4] : id;
  const img = images[name],
    w = (h * img.width) / img.height;
  const lift = flying ? 45 + Math.sin(clock * 5) * 11 : run ? Math.sin((frame + 0.4) * Math.PI) ** 2 * 8 : 0;
  const axis = cast
    ? id === 'kyle'
      ? 0.51
      : 0.39
    : id === 'kyle'
      ? 0.69
      : id === 'luna'
        ? 0.55
        : id === 'rowen'
          ? 0.58
          : id === 'stag'
            ? 0.61
            : 0.5;
  g.save();
  g.globalAlpha = opacity;
  if (shadow) {
    shade(x, y - 2, h * (flying ? 0.4 : 0.54), h * 0.12, flying ? 0.3 : 0.66);
    if (!flying) shade(x, y - 1, h * 0.34, h * 0.065, 0.84);
  }
  g.translate(Math.round(x), Math.round(y - lift));
  g.scale(face, 1);
  if (hit) g.filter = 'brightness(2.3) saturate(.3)';
  const bob = id === 'chest' || run || cast ? 0 : Math.round(1.4 * Math.sin(phase));
  g.drawImage(img, Math.round(-axis * w), Math.round(-h + bob), Math.round(w), Math.round(h - bob));
  g.restore();
}
function heightRatio() {
  return clamp((view.ratio * 900) / view.w, 0.71, 1.13);
}
function drawField() {
  const render = points
    .filter((p) => p.sprite)
    .map((p) => ({
      ...p,
      id: p.sprite,
      face: ['moth', 'wolf', 'stag'].includes(p.sprite) ? -1 : 1,
    }));
  const factor = (y) => 1 + (y - 640) * 0.0011;
  render.push(
    {
      id: 'kyle',
      x: state.x,
      y: state.y,
      h: 151 * factor(state.y),
      face: state.face,
      run: moving,
      frame: step,
    },
    { id: 'luna', ...following, h: 143 * factor(following.y), run: following.moving, frame: step + 0.8 }
  );
  if (way && !way.point) {
    g.save();
    g.strokeStyle = '#fff4b0';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(way.x, way.y, 19 + Math.sin(clock * 12) * 3, 8, 0, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
  render
    .sort((a, b) => a.y - b.y)
    .forEach((unit) => {
      g.save();
      g.translate(unit.x, unit.y);
      g.scale(Math.min(1, 1 / heightRatio()), Math.min(1, heightRatio()));
      g.translate(-unit.x, -unit.y);
      sprite(unit);
      g.restore();
    });
  for (const p of points) {
    if (p.id === 'rowen') glow(p.x - 48, p.y - 52, 37, '#ffa536', 0.38 + 0.13 * Math.sin(clock * 4));
    if (p.id === 'chest') twinkle(p.x + 24, p.y - 67, 14, Math.max(0, Math.sin(clock * 2)) ** 6);
  }
}
const lights = [
  [
    [289, 405],
    [454, 390],
    [1303, 228],
    [1354, 297],
    [256, 283],
    [340, 145],
  ],
  [
    [431, 337],
    [1173, 381],
  ],
  [
    [646, 372],
    [986, 372],
    [818, 294],
  ],
];
const specks = Array.from({ length: 95 }, () => [
  Math.random() * 1700,
  Math.random() * 920,
  Math.random() * 6.28,
  Math.random(),
]);
function twinkle(x, y, size, a) {
  if (a < 0.01) return;
  glow(x, y, size * 1.6, '#ffbf47', a * 0.72);
  g.save();
  g.globalAlpha *= a;
  g.fillStyle = '#fffad0';
  g.translate(x, y);
  for (let i = 0; i < 4; i++) {
    g.rotate(Math.PI / 2);
    g.beginPath();
    g.moveTo(0, -size);
    g.lineTo(size * 0.17, 0);
    g.lineTo(-size * 0.17, 0);
    g.fill();
  }
  g.restore();
}
function environment(front) {
  const t = clock,
    area = state.area;
  if (!front) {
    g.drawImage(images[places[area].bg], 0, 0, 1600, 900);
    for (const [i, [x, y]] of lights[area].entries()) {
      if (area === 1) {
        if (state.stage <= i + 1) {
          shade(x, y, 60, 55, 0.89);
          continue;
        }
        glow(x, y, 109, '#ff9616', 0.52 + 0.08 * Math.sin(t * 3));
        twinkle(x, y, 21, 0.83);
      }
      glow(x, y, 47, '#ffab35', 0.28 + 0.1 * Math.sin(t * 5 + x));
    }
    if (!area) {
      glow(590, 85, 210, '#ffcd74', 0.22 + 0.045 * Math.sin(t));
      for (let i = 0; i < 19; i++)
        twinkle(
          820 + Math.sin(i * 23) * 58,
          385 + ((i * 41) % 70),
          2.6 + Math.sin(i * 12),
          Math.max(0, Math.sin(i * 7 + t * 2.7)) * 0.86
        );
      // The flock follows a shallow arc over the valley.
      for (let i = 0; i < 5; i++) {
        const x = ((t * 34 + 690 - 28 * i) % 2400) - 60,
          y = 221 + 32 * Math.cos(x / 217) + 9 * Math.abs(i - 2) + i * 3;
        if (x < 540 || x > 1140) continue;
        const wing = Math.sin(9 * t + i) * 4;
        g.save();
        g.strokeStyle = '#302337aa';
        g.lineWidth = 2;
        g.globalAlpha = clamp(Math.min(x - 540, 1140 - x) / 50, 0, 1);
        g.beginPath();
        g.moveTo(x - 8, y - wing);
        g.quadraticCurveTo(x - 3, y - 2, x, y + 2);
        g.quadraticCurveTo(x + 3, y - 2, x + 8, y - wing);
        g.stroke();
        g.restore();
      }
    }
    if (battle) {
      g.fillStyle = '#0a102661';
      g.fillRect(0, 0, 1600, 900);
    }
  }
  for (let i = front ? 62 : 0; i < (front ? 95 : 62); i++) {
    const [u, v, p, z] = specks[i],
      age = t * (0.35 + z * 0.7);
    const a = (0.56 + 0.44 * Math.sin(p + 2.3 * age)) * (battle ? 0.45 : 0.85);
    if (i < 78 || area === 2) {
      const x = ((u + age * 9) % 1690) - 40 + 14 * Math.sin(age + p),
        y = ((v + 940 - ((age * 14) % 940)) % 940) - 25 + 13 * Math.cos(age + p);
      const r = front ? 2 + z * 2 : 1.1 + z;
      g.save();
      g.globalAlpha = a;
      glow(x, y, 6 * r, area === 2 ? '#57b9ff' : '#ffad26', 0.52);
      g.fillStyle = area === 2 ? '#c2ffff' : '#ffec9e';
      g.fillRect(x - r * 0.5, y - r * 0.5, r, r);
      g.restore();
    } else {
      const x = ((u + t * (27 + z * 19) + 42 * Math.sin(age * 1.3 + p)) % 1730) - 73;
      const y = ((v + t * (42 + z * 35)) % 970) - 28 + 14 * Math.sin(age * 2);
      g.save();
      g.translate(x, y);
      g.rotate(age * 2 + p);
      g.scale(0.45 + z, 0.25 + 0.7 * Math.abs(Math.sin(age + p)));
      g.globalAlpha = battle ? 0.35 : 0.84;
      g.fillStyle = i % 2 ? '#ee8726' : '#bd4122';
      g.fillRect(-7, -2, 14, 4);
      g.fillRect(-4, -4, 8, 8);
      g.fillStyle = '#ffc047';
      g.fillRect(-3, -3, 8, 2);
      g.restore();
    }
  }
}
function draw(dt) {
  clock += dt;
  g.setTransform(scene.width / view.w, 0, 0, scene.height / 900, (-scene.width * view.x) / view.w, 0);
  if (quake > 0) {
    g.translate((Math.random() - 0.5) * quake, (Math.random() - 0.5) * quake);
    quake = Math.max(0, quake - dt * 65);
  }
  environment(false);
  if (battle) drawBattle(dt);
  else drawField();
  environment(true);
}
