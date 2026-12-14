'use strict';
const elements = { sword: '검', fire: '불', ice: '얼음', bolt: '번개' };
const arts = [
  [
    { name: '검 공격', symbol: 'sword', type: 'sword', power: 20 },
    { name: '연속 베기', symbol: 'double', type: 'sword', power: 16, hits: 2, cost: 5 },
    { name: '화염 베기', symbol: 'fire', type: 'fire', power: 43, cost: 7 },
  ],
  [
    { name: '얼음 화살', symbol: 'ice', type: 'ice', power: 19 },
    { name: '낙뢰', symbol: 'bolt', type: 'bolt', power: 28, all: true, cost: 6 },
    { name: '별의 치유', symbol: 'heal', type: 'heal', power: 44, cost: 7 },
  ],
].map((list) =>
  list.concat([
    { name: '방어', symbol: 'guard', type: 'guard' },
    { name: '물약', symbol: 'potion', type: 'item' },
  ])
);
const monsters = {
  wolf: { name: '잿빛 늑대', hp: 288, shield: 3, weak: ['sword', 'bolt'], power: 27, h: 206 },
  moth: { name: '불꽃나방', hp: 316, shield: 3, weak: ['ice', 'fire'], power: 24, h: 155 },
  stag: { name: '별의 수호자', hp: 1340, shield: 5, weak: ['sword', 'ice'], power: 51, h: 357 },
};
function enemy(id, x, y) {
  const spec = monsters[id];
  return { ...spec, id, x, y, max: spec.hp, armor: spec.shield, broken: 0, cycles: 0 };
}
function beginBattle(kind) {
  let foes = [enemy('wolf', 422, 490)];
  if (kind === 2) foes = [enemy('wolf', 620, 498), enemy('moth', 242, 465)];
  if (kind >= 3) foes = [enemy('stag', 453, 502)];
  if (kind === 4) {
    const foe = foes[0];
    foe.hp = foe.max = 1880 + Math.min(state.trials, 10) * 120;
    foe.power = 58 + Math.min(state.trials, 10) * 3;
    foe.armor = foe.shield = 6;
  }
  const startBP = state.memories.every(Boolean) ? 2 : 1;
  battle = {
    kind,
    foes,
    bp: [startBP, startBP],
    turn: 1,
    boost: 0,
    active: 0,
    target: 0,
    fast: false,
    busy: false,
    choice: 0,
    guard: [false, false],
    message: '',
    pos: [
      { id: 'kyle', x: 1102, y: 463, h: 174 },
      { id: 'luna', x: 1304, y: 586, h: 165 },
    ],
    hp: [...state.hp],
    sp: [...state.sp],
    items: [...state.items],
  };
  sparks = [];
  streaks = [];
  keys.clear();
  way = null;
  $('#toast').classList.remove('show');
  $('#game').classList.add('fighting');
  resize();
  resumeBattle();
  music.play('travel');
  $('#curtain').animate([{ opacity: 0.7 }, { opacity: 0 }], { duration: 380 });
}
function resumeBattle() {
  screenMode = 'battle';
  layer.hidden = true;
  field.hidden = true;
  combat.hidden = false;
  updateCombat();
}
function bpGems(i) {
  const b = battle;
  return `<div class="bp">BP ${[1, 2, 3].map((v) => `<i class="${v > b.bp[i] ? '' : b.active === i && v <= b.boost ? 'lit' : 'filled'}"></i>`).join('')}</div>`;
}
function targets() {
  return battle.foes.map((foe, i) => ({ foe, i })).filter((z) => z.foe.hp > 0);
}
function coming(foe) {
  return (
    !foe.broken &&
    ((foe.id === 'stag' && battle.turn % 3 === 0) || (foe.id === 'wolf' && battle.turn % 3 === 0))
  );
}
function brief(move) {
  const count = (move.hits || 1) + battle.boost;
  if (move.type === 'guard') return '이번 턴 피해 70% 감소 · SP +8 · BP +1';
  if (move.type === 'heal') return `일행 전체의 HP를 ${move.power + battle.boost * 32} 회복합니다.`;
  if (move.type === 'item') return '한 명의 HP 또는 SP를 회복합니다.';
  return `${move.all ? '적 전체' : '적 하나'}에게 ${elements[move.type]} 속성 공격 × ${count}`;
}
function actButton(m, i) {
  const b = battle;
  const disabled = state.sp[b.active] < (m.cost || 0);
  return `<button class="${i === b.choice ? 'selected' : ''}" data-act="${i}" ${disabled ? 'disabled' : ''}>
    ${icon(m.symbol)}<span>${m.name}</span><small>${m.cost ? m.cost + ' SP' : ''}</small></button>`;
}
function updateCombat() {
  const b = battle;
  if (!b) return;
  const enemies = targets(),
    currently = arts[b.active]?.[b.choice];
  let order = b.pos
    .concat(b.foes)
    .map((u, i) => {
      if (i < 2 ? !state.hp[i] : !u.hp) return '';
      return `<div class="turn-icon ${b.active === i ? 'lit' : ''} ${u.broken ? 'stun' : ''}"><img src="assets/${i < 2 ? 'portrait-' + i : u.id}.webp" alt="${i < 2 ? names[i] : u.name}"></div>`;
    })
    .join('');
  let labels = enemies
    .map(({ foe: f, i }) => {
      const on = (b.target === i || currently?.all) && !b.busy;
      const weak = f.weak.map((type) => `<span>${icon(type)}${elements[type]}</span>`).join('');
      return `<button data-target="${i}" class="enemy-info ${on ? 'aim' : ''}" style="left:${f.x / 16}%;top:${f.y / 9}%">
      <span class="targetZone" style="height:${f.h * 0.87}rem"></span>
      <div>${on ? icon('right') : ''}<strong>${f.name}</strong><small>${f.hp} / ${f.max}</small></div>
      <div class="meter"><i style="width:${(100 * f.hp) / f.max}%"></i></div>
      <div class="weak">${f.broken ? '<b>균열 · 피해 2배</b>' : `<span class="shields">${icon('guard')}${f.shield}</span><small>약점</small>${weak}`}</div>
    </button>`;
    })
    .join('');
  const alert = enemies.some(({ foe }) => coming(foe));
  const guidance = alert
    ? '강한 공격이 다가옵니다. 방어하거나 방패를 깨세요.'
    : enemies.some(({ foe }) => foe.broken)
      ? '균열이 생겼습니다. 증폭으로 큰 피해를 주세요.'
      : enemies.length > 1
        ? '적을 누르거나 ← →로 공격할 대상을 바꾸세요.'
        : '약점 속성으로 방패를 깨면 적이 한 턴 더 멈춥니다.';
  const active = b.active < 2 && !b.busy;
  const bottom = active
    ? `<div class="combat-list">
     ${arts[b.active].map(actButton).join('')}
     <button data-boost class="boost ${b.boost ? 'using' : ''}" ${!b.bp[b.active] ? 'disabled' : ''}>${icon('star')}증폭 ${b.boost ? `+${b.boost}` : ''}<small>Q</small></button></div>
    <div class="combat-desc"><h3>${names[b.active]}<i></i>${currently.name}</h3><p>${brief(currently)}</p><div>${guidance}</div></div>`
    : `<div class="report">${icon('star')}${b.message}${icon('star')}</div>`;
  combat.innerHTML = `
    <div class="order"><em>TURN <b>${b.turn}</b></em>${order}</div>
    <div class="fight-tools">
    <button class="round" data-tool="speed" title="전투 속도 변경" aria-label="전투 속도 변경">${b.fast ? '2×' : '1×'}</button>
    ${tool(music.enabled ? 'audio' : 'muted', '소리', 'audio')}
    <button class="round" data-tool="help" aria-label="전투 도움말" ${b.busy ? 'disabled' : ''}>?</button></div>
    <div class="targets">${labels}</div>
    <div class="battle-scene">${active ? `<div class="active-gem" style="left:${b.pos[b.active].x / 16}%;top:${(b.pos[b.active].y - 207) / 9}%">◆</div>` : ''}</div>
    <div class="battle-footer">${bottom}<div class="battle-party">${partyCards()}</div></div>`;
}
function cycleBoost() {
  const b = battle;
  b.boost = (b.boost + 1) % (b.bp[b.active] + 1);
  music.play(b.boost ? 'boost' : 'page');
  updateCombat();
}
function battleKey(k) {
  const b = battle;
  if (b.busy) return;
  if (k === 'KeyQ') return cycleBoost();
  if (k === 'Escape') return help(resumeBattle);
  if (k === 'KeyA' || k === 'KeyD' || k === 'ArrowLeft' || k === 'ArrowRight' || k === 'Tab') {
    const list = targets();
    b.target = list[(list.findIndex((f) => f.i === b.target) + 1) % list.length].i;
    updateCombat();
    return;
  }
  if (confirmKey(k)) return useArt(b.choice);
  const change = ['KeyW', 'ArrowUp'].includes(k) ? -1 : ['KeyS', 'ArrowDown'].includes(k) ? 1 : 0;
  if (change) {
    do b.choice = (b.choice + change + 5) % 5;
    while ((arts[b.active][b.choice].cost || 0) > state.sp[b.active]);
    music.play('page');
    updateCombat();
  }
}
combat.addEventListener('click', (e) => {
  const b = battle,
    el = e.target.closest('button');
  if (!b || b.busy || !el || el.disabled || screenMode !== 'battle') return;
  if (el.hasAttribute('data-boost')) return cycleBoost();
  if (el.dataset.target !== undefined) {
    b.target = Number(el.dataset.target);
    return updateCombat();
  }
  if (el.dataset.act !== undefined) useArt(+el.dataset.act);
});
combat.addEventListener('pointerover', (e) => {
  const b = battle,
    el = e.target.closest('[data-act]');
  if (e.pointerType !== 'mouse' || !b || b.busy || !el || el.disabled || +el.dataset.act === b.choice) return;
  b.choice = +el.dataset.act;
  combat.querySelector('.selected')?.classList.remove('selected');
  el.classList.add('selected');
  const m = arts[b.active][b.choice];
  $('.combat-desc h3').innerHTML = names[b.active] + '<i></i>' + m.name;
  $('.combat-desc p').textContent = brief(m);
});
function battleItems() {
  const opts = [];
  for (const k of [0, 1])
    for (const i of [0, 1]) {
      const amt = k ? state.sp[i] : state.hp[i],
        max = k ? maxSP(i) : maxHP(i);
      opts.push(
        item(
          `${supplies[k]} × ${state.items[k]}`,
          `${names[i]}　${k ? 'SP' : 'HP'} ${amt} / ${max}`,
          'potion',
          () => {
            const gain = restore(k, i);
            resumeBattle();
            if (gain) useArt(4, { gain, i, k });
          },
          !state.items[k] || amt >= max || (!state.hp[i] && k)
        )
      );
    }
  panel(
    '물약 사용',
    '물약과 대상을 선택하세요. 한 번의 행동을 사용합니다.',
    opts.concat(item('취소', '', 'back', resumeBattle)),
    resumeBattle
  );
}
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, battle?.fast ? ms / 2 : ms));
}
function report(s) {
  battle.message = s;
  updateCombat();
}
function hurt(foe, move) {
  const b = battle,
    weak = foe.weak.includes(move.type);
  const damage = Math.round(
    move.power * (1 + 0.13 * (state.level - 1)) * (state.ring ? 1.15 : 1) * (foe.broken ? 2 : weak ? 1.25 : 1)
  );
  foe.hp = Math.max(0, foe.hp - damage);
  let shattered = false;
  if (!foe.broken && weak && --foe.shield === 0) {
    foe.broken = 2;
    foe.cycles++;
    shattered = true;
    music.play('break');
  }
  impact(foe, move.type, damage, shattered ? '균열!' : weak && !foe.broken ? '약점' : '', shattered);
}
async function useArt(index, supply) {
  const b = battle;
  if (!b || b.busy || b.active > 1) return;
  const i = b.active,
    move = arts[i][index],
    who = names[i],
    actor = b.pos[i];
  if ((move.cost || 0) > state.sp[i]) return;
  if (index === 4 && !supply) return battleItems();
  b.busy = true;
  b.choice = index;
  const canBoost = index <= 2;
  const boost = canBoost ? b.boost : 0;
  b.bp[i] -= boost;
  b.boost = 0;
  state.sp[i] -= move.cost || 0;
  report(who + ' · ' + (supply ? supplies[supply.k] : move.name) + (boost ? '  +' + boost : ''));
  if (supply) {
    impact(b.pos[supply.i], 'heal', '+' + supply.gain, supply.k ? 'SP' : 'HP');
  } else if (move.type === 'guard') {
    b.guard[i] = true;
    state.sp[i] = Math.min(maxSP(i), state.sp[i] + 8);
    b.bp[i] = Math.min(3, b.bp[i] + 1);
    impact(actor, 'guard', '방어', '');
  } else {
    actor.swing = clock;
    actor.duration = (0.44 + ((move.hits || 1) - 1 + boost) * 0.222) / (b.fast ? 2 : 1);
    actor.swingTarget = i === 0 ? b.foes[b.target] : null;
    await delay(205);
    if (move.type === 'heal') {
      for (let j = 0; j < 2; j++)
        if (state.hp[j] > 0) {
          const add = Math.min(move.power + 32 * boost, maxHP(j) - state.hp[j]);
          state.hp[j] += add;
          impact(b.pos[j], 'heal', '+' + add, '');
        }
    } else {
      for (let h = 0; h < (move.hits || 1) + boost; h++) {
        const list = targets().filter(({ i }) => move.all || i === b.target);
        if (!list.length) break;
        list.forEach(({ foe }) => hurt(foe, move));
        updateCombat();
        await delay(222);
      }
    }
  }
  updateCombat();
  await delay(410);
  if (!targets().length) return victory();
  if (!b.foes[b.target].hp) b.target = targets()[0].i;
  if (!i && state.hp[1] > 0) {
    b.active = 1;
    ready();
  } else await enemyTurn();
}
function ready() {
  battle.busy = false;
  battle.choice = 0;
  battle.message = '';
  updateCombat();
}
async function enemyTurn() {
  const b = battle;
  for (const { foe: f, i } of targets()) {
    b.active = 2 + i;
    if (f.broken) {
      report(f.name + ' · 균열로 행동 불가');
      await delay(470);
      f.broken--;
      if (!f.broken) {
        f.shield = f.armor;
        if (f.id === 'stag') f.weak = f.cycles % 2 ? ['fire', 'bolt'] : ['sword', 'ice'];
      }
      continue;
    }
    const heavy = coming(f),
      area = heavy || f.id === 'moth';
    const title = heavy
      ? f.id === 'stag'
        ? '별의 폭풍'
        : '달빛 포효'
      : f.id === 'stag'
        ? '별의 뿔'
        : area
          ? '잿불 바람'
          : '날카로운 송곳니';
    report(f.name + ' · ' + title);
    const first = (b.turn + i + 1) % 2;
    const target = state.hp[first] ? first : 1 - first;
    f.swing = clock;
    f.duration = b.fast ? 0.31 : 0.62;
    f.swingTarget = area ? null : b.pos[target];
    await delay(300);
    for (let j = 0; j < 2; j++) {
      if (!state.hp[j] || (!area && target !== j)) continue;
      const power = Math.round(f.power * (heavy ? 1.3 : f.id === 'moth' ? 0.7 : 1) * (b.guard[j] ? 0.3 : 1));
      state.hp[j] = Math.max(0, state.hp[j] - power);
      impact(
        b.pos[j],
        f.id === 'moth' ? 'fire' : f.id === 'stag' ? 'bolt' : 'sword',
        power,
        b.guard[j] ? '방어' : ''
      );
    }
    updateCombat();
    await delay(590);
    if (!state.hp.some(Boolean)) return defeat();
  }
  b.guard = [false, false];
  b.turn++;
  b.bp = b.bp.map((n) => Math.min(3, n + 1));
  b.active = state.hp[0] ? 0 : 1;
  ready();
}
function endBattle() {
  battle = null;
  sparks = [];
  streaks = [];
  quake = 0;
  $('#floaters').replaceChildren();
  combat.hidden = true;
  field.hidden = true;
  $('#game').classList.remove('fighting');
  resize();
  resetWalk();
}
function victory() {
  const { kind, turn } = battle;
  const money = [0, 45, 75, 120, 100][kind];
  const levelUp = kind < 4,
    forest = kind < 3;
  endBattle();
  if (levelUp) {
    state.level++;
    state.stage = kind + 1;
  } else state.trials++;
  state.gold += money;
  if (forest) {
    for (let i = 0; i < 2; i++) {
      state.hp[i] = clamp(state.hp[i] + 30, maxHP(i) / 2, maxHP(i));
      state.sp[i] = clamp(state.sp[i] + 8, 12, maxSP(i));
    }
  } else fullHeal();
  save();
  music.play('win');
  panel(
    '전투 승리',
    `<div class="ending"><h3>${turn}턴 만에 승리　·　${money} G 획득</h3>
    <p>${levelUp ? '카일과 루나가 레벨 ' + state.level + '에 도달했습니다.' : '별의 시련 ' + state.trials + '회 완료'}</p>
    <p>${forest ? '일행이 잠시 쉬며 HP와 SP를 회복했습니다.' : '일행의 HP와 SP가 모두 회복되었습니다.'}</p>
    <p class="gold">${['', '첫 번째 석등에서 목소리가 들립니다.', '두 번째 석등에서 목소리가 들립니다.', '수호자를 감싸던 그림자가 사라졌습니다.', '다음 시련이 열렸습니다.'][kind]}</p></div>`,
    [item('계속하기', '', 'right', goField)],
    null
  );
}
function defeat() {
  const { hp, sp, items, kind } = battle;
  endBattle();
  Object.assign(state, { hp, sp, items });
  music.play('lose');
  panel(
    '쓰러진 일행',
    '전투 직전으로 돌아갑니다. 적의 강한 공격을 방어하고, 약점에 맞춰 증폭해 보세요.',
    [
      item('다시 도전', '', 'repeat', () => beginBattle(kind)),
      item('마을로 돌아가기', '', 'moon', () => travel(0)),
    ],
    null
  );
}
const hues = {
  sword: '#ffeabc',
  fire: '#ff702c',
  bolt: '#ffe359',
  ice: '#66ddff',
  heal: '#68ffc2',
  guard: '#75abff',
};
function impact(unit, type, value, tag, shattered = false) {
  const pos = unit.x,
    y = unit.y - unit.h * 0.59 - (unit.id === 'moth' ? 40 : 0);
  const friendly = type === 'heal' || type === 'guard';
  const color = hues[type];
  if (!friendly) {
    unit.hit = clock;
    quake = shattered ? 24 : 10;
  }
  const label = document.createElement('div');
  label.className =
    'damage' + (friendly ? ' good' : heroes.includes(unit.id) ? ' bad' : '') + (shattered ? ' shatter' : '');
  label.innerHTML = `<span>${tag}</span>${value}`;
  place(label, pos + (Math.random() - 0.5) * 74, y);
  $('#floaters').append(label);
  const anim = label.animate(
    [
      { opacity: 0, transform: 'translate(-50%,-35%) scale(.5)' },
      { opacity: 1, transform: 'translate(-50%,-83%) scale(1.22)', offset: 0.15 },
      { opacity: 1, transform: 'translate(-50%,-122%)', offset: 0.64 },
      { opacity: 0, transform: 'translate(-50%,-170%)' },
    ],
    { duration: battle.fast ? 640 : 925, easing: 'ease-out' }
  );
  anim.onfinish = () => label.remove();
  music.play(type);
  for (let n = 0; n < (shattered ? 75 : 29); n++) {
    const direction = Math.random() * 6.283,
      speed = 125 + Math.random() * 370;
    sparks.push({
      x: pos,
      y,
      vx: Math.cos(direction) * speed,
      vy: Math.sin(direction) * speed - 85,
      color,
      ttl: 0.23 + Math.random() * 0.37,
      size: 2 + Math.random() * 6,
    });
  }
  streaks.push({ x: pos, y, color, type, at: clock, side: Math.random() > 0.5 ? -1 : 1 });
}
function drawBattle(dt) {
  const b = battle;
  for (const [i, u] of [...b.pos, ...b.foes].entries()) {
    const hero = i < 2;
    if (!hero && !u.hp) continue;
    const defeated = hero && !state.hp[i];
    const age = clock - u.swing;
    const hit = clock - u.hit < 0.17,
      casting = age < u.duration;
    const approach = casting
      ? Math.sin(
          Math.PI * 0.5 * clamp(Math.min(age, u.duration - age) / Math.min(0.17, u.duration * 0.36), 0, 1)
        )
      : 0;
    const target = u.swingTarget;
    const endX = target ? target.x + (hero ? 178 : u.id === 'stag' ? -234 : -165) : u.x + (hero ? -76 : 92);
    const endY = target ? target.y - (target.id === 'moth' ? 42 : 0) : u.y;
    const x = lerp(u.x, endX, approach) + (hit ? Math.sin(clock * 59) * 12 : 0);
    const y = lerp(u.y, endY, approach) - Math.sin(Math.PI * approach) * 28;
    const opacity = u.broken ? 0.62 : defeated ? 0.38 : 1;
    if (hero && b.guard[i]) glow(x, u.y - 66, 115, '#5287ff', 0.65);
    if (i === b.active && !b.busy) {
      const c = b.boost ? '#ffaf3c' : '#ffe4a4';
      g.save();
      g.beginPath();
      g.ellipse(x, u.y, 103 + 5 * Math.cos(clock * 5), 23, 0, 0, Math.PI * 2);
      g.lineWidth = 3;
      g.strokeStyle = c;
      g.stroke();
      g.fillStyle = c + '44';
      g.fill();
      g.restore();
      if (b.boost) glow(x, u.y - 80, 155, c, 0.36 + b.boost * 0.09);
    }
    const ratio = clamp((view.ratio * 900) / 1600, 0.78, 1.2);
    g.save();
    g.translate(x, y);
    g.scale(Math.min(1, 1 / ratio), Math.min(1, ratio));
    g.translate(-x, -y);
    sprite({ ...u, x, y, cast: hero && casting, face: hero ? -1 : 1, opacity, hit });
    g.restore();
    if (u.broken)
      for (let j = 0; j < 3; j++) twinkle(x + Math.sin(clock * 5 + j * 2.1) * 54, u.y - u.h - 21, 11, 0.9);
  }
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (const fx of streaks) {
    const t = (clock - fx.at) * 2.6;
    if (t > 1) continue;
    g.save();
    g.translate(fx.x, fx.y);
    g.globalAlpha = 1 - t;
    g.strokeStyle = fx.color;
    glow(0, 0, 132, fx.color, 0.7);
    g.lineWidth = (1 - t) * 9;
    if (fx.type === 'sword' || fx.type === 'fire') {
      g.rotate(fx.side * 0.68);
      g.beginPath();
      g.moveTo(-181, 0);
      g.quadraticCurveTo(-16, 24, 188, 0);
      g.quadraticCurveTo(10, -12, -181, 0);
      g.fillStyle = fx.color;
      g.fill();
    } else if (fx.type === 'bolt') {
      g.beginPath();
      g.moveTo(7, -510);
      for (let j = 7; j >= 0; j--) g.lineTo(j ? Math.random() * 77 - 35 : 0, -j * 56);
      g.stroke();
    } else if (fx.type === 'ice') {
      for (let j = 0; j < 7; j++) {
        g.rotate(0.9);
        g.fillStyle = '#94e6ff';
        g.beginPath();
        g.moveTo(0, 20);
        g.lineTo(-13, 62);
        g.lineTo(0, 146);
        g.lineTo(13, 62);
        g.fill();
      }
    }
    g.beginPath();
    g.arc(0, 0, 39 + 94 * t, 0, 2 * Math.PI);
    g.stroke();
    g.restore();
  }
  for (const s of sparks) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 560 * dt;
    s.ttl -= dt;
    g.globalAlpha = clamp(s.ttl * 3, 0, 1);
    g.fillStyle = s.color;
    g.fillRect(s.x, s.y, s.size, s.size);
  }
  g.restore();
  sparks = sparks.filter((s) => s.ttl > 0);
  streaks = streaks.filter((s) => clock - s.at < 0.39);
}
