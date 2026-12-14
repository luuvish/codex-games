'use strict';
const saveKey = 'starbell.v1',
  names = ['카일', '루나', '로웬'];
const goals = [
  '등지기 로웬과 대화하기',
  '호박빛 숲의 늑대 물리치기',
  '불꽃나방 무리 물리치기',
  '종탑의 수호자 만나기',
  '별의 종 울리기',
  '마을로 돌아가 로웬 만나기',
  '종탑에서 시련에 도전하기',
];
const entries = [
  '노을마루에 도착했다. 해가 기울어도 길을 밝히는 종소리가 들리지 않는다. 등불을 든 노인에게 사정을 물어보자.',
  '로웬에게서 별의 등불을 받았다. 종소리가 그친 뒤로 숲의 짐승들이 여행자를 공격한다고 한다. 마을 오른쪽으로 나가자.',
  '첫 번째 석등에 불이 들어왔다. 숲길을 더 따라가면 불꽃나방과 늑대가 두 번째 석등을 지키고 있다.',
  '두 석등이 모두 밝아졌다. 숲 동쪽 끝을 지나 종탑으로 향하자. 수호자가 우리의 등불을 알아볼 수 있을까?',
  '수호자를 잠식한 그림자가 걷혔다. 종 아래에서 등불을 높이 들어 올려 별의 종을 울리자.',
  '길 잃은 별들이 집으로 돌아갔다. 지도에서 노을마루 마을로 이동해 로웬에게 소식을 전하자.',
  '노을마루에 다시 종소리가 울린다. 종탑의 수호자는 더 강해진 여행자를 기다리고 있다.',
];
const fresh = () => ({
  area: 0,
  stage: 0,
  unlocked: 0,
  x: 787,
  y: 654,
  face: 1,
  level: 1,
  hp: [128, 96],
  sp: [26, 34],
  gold: 120,
  items: [3, 2],
  chests: [false, false],
  memories: [false, false],
  cat: false,
  ring: false,
  trials: 0,
});
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(saveKey));
    if (s && places[s.area] && goals[s.stage] && s.hp.length === 2 && s.level > 0)
      return { ...fresh(), ...s };
  } catch {}
  return fresh();
}
let state = load(),
  screenMode = 'field',
  battle = null,
  toastId,
  dialogNext,
  menuBack,
  optionActions = [];
const field = $('#field'),
  layer = $('#layer'),
  combat = $('#combat');
const maxHP = (i) => (i ? 96 : 128) + 18 * (state.level - 1);
const maxSP = (i) => (i ? 34 : 26) + 4 * (state.level - 1);
function fullHeal() {
  for (let i = 0; i < 2; i++) {
    state.hp[i] = maxHP(i);
    state.sp[i] = maxSP(i);
  }
}
function save() {
  if (battle) return false;
  try {
    localStorage.setItem(saveKey, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
function toast(label) {
  clearTimeout(toastId);
  const el = $('#toast');
  el.innerHTML = icon('star') + label + icon('star');
  el.classList.add('show');
  toastId = setTimeout(() => el.classList.remove('show'), 2350);
}
function cash() {
  return `<span class="cash">${icon('coin')}${state.gold} <small>G</small></span>`;
}
function bar(i, kind) {
  const n = state[kind][i],
    max = kind === 'hp' ? maxHP(i) : maxSP(i);
  return `<div class="gauge ${kind}"><b>${kind.toUpperCase()}</b><span><i style="width:${(100 * n) / max}%"></i></span><strong>${n}<small> / ${max}</small></strong></div>`;
}
function partyCards() {
  return names
    .slice(0, 2)
    .map(
      (
        name,
        i
      ) => `<div class="member ${!state.hp[i] ? 'down' : ''} ${battle && battle.active === i ? 'current' : ''}">
    <div class="portrait"><img src="assets/portrait-${i}.webp" alt=""></div>
    <div class="stats"><div class="name">${name}<small>Lv. ${state.level}</small>${battle ? bpGems(i) : ''}</div>
    ${bar(i, 'hp')}${bar(i, 'sp')}</div></div>`
    )
    .join('');
}
function tool(id, label, action) {
  return `<button class="round" data-tool="${action || id}" aria-label="${label}" title="${label}">${icon(id)}</button>`;
}
function renderTools() {
  $('#tools').innerHTML =
    cash() + tool('map', '여행 지도 (M)') + tool('bag', '가방 (I)') + tool('menu', '메뉴 (Esc)');
}
function ui() {
  $('#location').innerHTML =
    `<div class="place-title"><img alt="" src="assets/mark.svg"><h1>${places[state.area].name}</h1></div>
    <div class="rule"></div><button class="questText" data-tool="journal">${icon('diamond')}${goals[state.stage]}</button>`;
  renderTools();
  $('#party').innerHTML = partyCards();
  setupPoints();
}
function goField() {
  layer.hidden = true;
  layer.innerHTML = '';
  combat.hidden = true;
  field.hidden = false;
  screenMode = 'field';
  moving = false;
  following.moving = false;
  keys.clear();
  way = null;
  dialogNext = null;
  frameCamera();
  ui();
  save();
}
function travel(to) {
  if (to === state.area) return goField();
  const forward = to > state.area;
  state.area = to;
  state.unlocked = Math.max(to, state.unlocked);
  state.x = forward ? 211 : to === 0 ? 1250 : 1400;
  state.y = 650;
  state.face = forward ? 1 : -1;
  resetWalk();
  goField();
  music.play('travel');
  if (to === 2 && state.stage === 3 && state.sp.some((n) => n < 18)) {
    toast(state.items[1] ? '전투 전에 가방에서 별빛 물약으로 SP를 회복하세요' : '방어하면 SP를 8 회복합니다');
  }
  $('#curtain').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 510, easing: 'ease-out' });
}
function pauseField(mode) {
  screenMode = mode;
  keys.clear();
  way = null;
  moving = false;
  following.moving = false;
  layer.hidden = false;
  layer.className = mode;
  $('#toast').classList.remove('show');
}
function talk(lines, after = goField) {
  pauseField('dialogue');
  field.hidden = true;
  let at = 0;
  function next() {
    if (at >= lines.length) {
      dialogNext = null;
      after();
      return;
    }
    const [speaker, text] = lines[at++];
    layer.innerHTML = `<div class="speech">
      ${typeof speaker === 'number' ? `<img src="assets/portrait-${speaker}.webp" alt="">` : ''}
      <div class="line"><h2>${names[speaker] || speaker}</h2><p>${text}</p></div>
      <button class="next" aria-label="다음 대사">${at} / ${lines.length} ${icon('right')}</button></div>`;
    music.play('page');
  }
  dialogNext = next;
  next();
}
function item(label, desc, sym, run, disabled = false) {
  return { label, desc, sym, run, disabled };
}
function panel(title, intro, buttons, back = goField, extra = '') {
  pauseField('modal');
  menuBack = back;
  optionActions = buttons;
  layer.innerHTML = `<div role="dialog" aria-label="${title}" class="window ${extra}">
   <header><img src="assets/mark.svg" alt=""><h2>${title}</h2>${back ? tool('cross', '닫기', 'close') : ''}</header>
   ${intro ? `<div class="intro">${intro}</div>` : ''}
   <div class="choices">${buttons
     .map(
       (b, i) => `<button data-choice="${i}" ${b.disabled ? 'disabled' : ''}>
    ${b.sym ? icon(b.sym) : ''}<span>${b.label}</span>${b.desc ? `<small>${b.desc}</small>` : ''}</button>`
     )
     .join('')}</div></div>`;
  layer.querySelector('[data-choice]:enabled')?.focus({ preventScroll: true });
}
function confirmAction(title, message, yes, back) {
  panel(title, message, [item('돌아가기', '', 'back', back), item('확인', '', 'star', yes)], back);
}
function mapScreen(back = goField) {
  panel(
    '여행 지도',
    '다녀온 장소로 바로 이동할 수 있습니다.',
    places.map((p, i) => {
      const locked = i > state.unlocked,
        here = state.area === i;
      return item(
        `<img src="assets/${p.bg}.webp" alt="">${p.name}`,
        here ? '현재 위치' : locked ? '미발견' : '이동',
        null,
        () => travel(i),
        here || locked
      );
    }),
    back,
    'atlas'
  );
}
function journal(back = goField) {
  panel(
    '여행 일지',
    `<h3>${state.stage === 6 ? '여행 완료' : '별이 잠든 종탑'}</h3><p>${entries[state.stage]}</p>
  <p class="gold">${icon('diamond')} ${goals[state.stage]}</p>
  <p>보물상자　${state.chests.filter(Boolean).length} / 2　 · 　별의 시련　${state.trials}회</p>
  <p>석등의 기억　${state.memories.filter(Boolean).length} / 2<br>${state.memories.every(Boolean) ? '별의 가호를 얻어 전투를 BP 2로 시작합니다.' : '숲의 두 석등이 빛날 때 다가가 목소리를 들어 보세요.'}</p>`,
    [item('여행 지도', 'M', 'map', () => mapScreen(() => journal(back))), item('닫기', '', 'back', back)],
    back
  );
}
function menu() {
  const buttons = [
    item('여행 일지', state.stage === 6 ? '완료' : '진행 중', 'book', () => journal(menu)),
    item('여행 지도', 'M', 'map', () => mapScreen(menu)),
    item('가방', 'I', 'bag', () => inventory(menu)),
    item('조작과 전투', '도움말', 'guard', () => help(menu)),
    item('소리', music.enabled ? '켜짐' : '꺼짐', music.enabled ? 'audio' : 'muted', () => {
      music.toggle();
      menu();
    }),
    item('게임 저장', '자동 저장 지원', 'save', () => {
      goField();
      toast(save() ? '여행을 저장했습니다' : '브라우저에서 저장할 수 없습니다');
    }),
    item('새로 시작', '', 'repeat', () =>
      confirmAction(
        '새로 시작',
        '저장된 여행을 지우고 처음부터 시작할까요?',
        () => {
          state = fresh();
          resetWalk();
          goField();
        },
        menu
      )
    ),
  ];
  if (document.fullscreenEnabled)
    buttons.splice(
      5,
      0,
      item('전체 화면', document.fullscreenElement ? '해제' : '전환', 'fullscreen', async () => {
        try {
          if (document.fullscreenElement) await document.exitFullscreen();
          else await document.documentElement.requestFullscreen();
          menu();
        } catch {
          toast('전체 화면을 지원하지 않습니다');
        }
      })
    );
  panel('별이 잠든 종탑', '', buttons, goField, 'menu');
}
function help(back) {
  panel(
    '조작과 전투',
    `<p>길을 누르거나 WASD · 방향키로 이동합니다. Shift를 누르면 달립니다. 사람과 물건을 누르거나 가까이서 E를 누르세요.</p>
    <p>메뉴에서는 ↑ ↓로 선택하고 E · Enter로 결정합니다. Esc로 돌아갑니다. 전투에서 ← →로 목표를 바꿉니다.</p>
    <p><b>약점과 균열</b>　적 아래 표시된 속성으로 공격하면 방패 수치가 줄어듭니다. 0이 되면 다음 턴까지 적이 행동하지 못하고 피해가 두 배가 됩니다.</p>
    <p><b>증폭</b>　매 턴 BP를 1씩 얻습니다. Q로 BP를 사용하면 공격 횟수나 회복량이 늘어납니다. 방어하면 받는 피해가 줄고 SP 8과 BP 1을 얻습니다.</p>`,
    [item('돌아가기', '', 'back', back)],
    back
  );
}
const supplies = ['치유 물약', '별빛 물약'];
function restore(kind, i) {
  const stat = kind ? 'sp' : 'hp',
    max = kind ? maxSP(i) : maxHP(i);
  if (!state.items[kind] || state[stat][i] >= max || (!state.hp[i] && kind)) return 0;
  const amount = Math.min(max - state[stat][i], kind ? 22 : 80);
  state[stat][i] += amount;
  state.items[kind]--;
  return amount;
}
function inventory(back = goField) {
  panel(
    '가방',
    cash() +
      (state.ring ? '　별의 반지 · 공격력 +15%' : '') +
      (state.stage > 0 ? '<p>별의 등불　·　로웬의 소중한 등불</p>' : ''),
    supplies
      .map((n, k) =>
        item(
          `${n} × ${state.items[k]}`,
          k ? 'SP 22 회복' : 'HP 80 회복 · 소생',
          'potion',
          () => chooseHero(k, back),
          !state.items[k]
        )
      )
      .concat(item('닫기', '', 'back', back)),
    back
  );
}
function chooseHero(k, back) {
  const returnTo = () => inventory(back);
  const opts = names.slice(0, 2).map((n, i) => {
    const value = k ? state.sp[i] : state.hp[i],
      max = k ? maxSP(i) : maxHP(i);
    return item(
      n,
      `${k ? 'SP' : 'HP'} ${value} / ${max}`,
      'heal',
      () => {
        const num = restore(k, i);
        ui();
        save();
        returnTo();
        music.play('heal');
        toast(`${n} ${k ? 'SP' : 'HP'} +${num}`);
      },
      value >= max || (!state.hp[i] && k)
    );
  });
  panel(supplies[k], '누구에게 사용할까요?', opts.concat(item('돌아가기', '', 'back', returnTo)), returnTo);
}
function shop() {
  function purchase(label, price, desc, sym, run, disabled = false) {
    return item(
      label,
      desc + '　 ' + price + ' G',
      sym,
      () => {
        state.gold -= price;
        run();
        ui();
        save();
        shop();
        music.play('loot');
        toast(label + ' 완료');
      },
      state.gold < price || disabled
    );
  }
  panel('달그림자 여관', cash() + '<p>“긴 여행이었죠? 따뜻한 방을 비워 뒀어요.”</p>', [
    purchase(
      '하룻밤 묵기',
      Math.min(10, state.gold),
      '전원 회복',
      'moon',
      fullHeal,
      state.hp.every((v, i) => v === maxHP(i) && state.sp[i] === maxSP(i))
    ),
    purchase(supplies[0], 20, 'HP +80', 'potion', () => state.items[0]++),
    purchase(supplies[1], 25, 'SP +22', 'potion', () => state.items[1]++),
    state.ring
      ? item('별의 반지', '착용 중', 'star', null, true)
      : purchase('별의 반지', 100, '일행 공격력 +15%', 'star', () => (state.ring = true)),
    item('나가기', '', 'back', goField),
  ]);
}
function memory(i) {
  const heard = i
    ? '해가 기울면 이 노래를 불러 줘요. 어디에 있든 당신이 켜 둔 불빛을 찾을 수 있게.'
    : '로웬, 등불을 조금 낮게 들어요. 당신 얼굴이 하나도 안 보이잖아요.';
  const both = state.memories[1 - i];
  const lines = [['석등 속 목소리', heard]];
  if (both) {
    lines.push(
      [1, '두 등불이 같은 선율로 울려. 로웬 할아버지께 이 노래를 들려 드리자.'],
      ['별의 가호', '두 석등에서 빛이 흘러나와 일행을 감쌌다. 이제 두 사람 모두 BP 2로 전투를 시작한다.']
    );
  } else lines.push([0, '등불 속에 누군가의 기억이 남아 있어. 저쪽 석등도 살펴보자.']);
  talk(lines, () => {
    state.memories[i] = true;
    goField();
    music.play('bell');
    toast(both ? '별의 가호를 얻었습니다' : '석등의 기억　1 / 2');
  });
}
function rowen() {
  if (!state.stage) {
    talk(
      [
        [2, '혹시 숲에서 종소리를 들었나? 해가 졌는데도 길 잃은 별들이 돌아오질 않아.'],
        [1, '이 등불 속에 있는 것도 별인가요? 자꾸 숲 쪽으로 기울어요.'],
        [2, '마지막 길잡이별이지. 이 아이를 동쪽 종탑에 데려다주게. 숲의 두 석등도 다시 밝힐 수 있을 거야.'],
        [0, '제가 앞장설게요. 루나, 별이 가리키는 쪽을 알려 줘.'],
      ],
      () => {
        state.stage = 1;
        goField();
        music.play('loot');
        toast('별의 등불을 받았습니다');
      }
    );
  } else if (state.stage === 5) {
    const memories = state.memories.every(Boolean);
    talk(
      [
        [2, '방금 종이 울릴 때 말이야. 오래전에 떠난 아내가 내 이름을 부르는 것 같더군.'],
        ...(memories
          ? [
              [1, '저희도 들었어요. 석등에 이 노래를 남겨 두셨더군요.'],
              ['루나의 노래', '루나가 작은 목소리로 흥얼거리자, 로웬이 눈을 감고 다음 소절을 이어 불렀다.'],
            ]
          : []),
        [1, '별들이 집을 찾아온 거예요. 오래도록 기억해 준 사람을 따라.'],
        [2, '이제 이 등불은 자네들 것이야. 어느 길에 서든 집으로 오는 길을 잊지 않기를.'],
      ],
      () => {
        state.stage = 6;
        fullHeal();
        state.gold += 150;
        save();
        music.play('win');
        panel(
          '다시 울리는 종',
          `<div class="ending"><img src="assets/mark.svg" alt=""><h3>별이 잠든 종탑 · 끝</h3>
        <p>${memories ? '그날부터 로웬은 매일 노래를 부르며 불을 켰다. 마지막 소절은 늘 두 사람의 목소리로 울려 퍼졌다.' : '두 사람이 떠난 뒤에도, 노을마루의 창가에는 매일 저녁 작은 별이 내려앉았다.'}</p>
        <p class="gold">여행 보상　150 G　·　별의 시련 개방</p></div>`,
          [item('자유롭게 여행하기', '', 'right', goField)],
          null
        );
      }
    );
  } else
    talk([
      [
        2,
        state.stage === 6
          ? '종탑에서 수호자가 기다리고 있네. 이번엔 자네들과 실력을 겨뤄 보고 싶다는군.'
          : '동쪽 숲으로 가게. 짐승들의 약점을 노려 방패를 깨면 길이 열릴 거야.',
      ],
    ]);
}
function interact(p) {
  if (!p || screenMode !== 'field') return;
  way = null;
  keys.clear();
  moving = false;
  following.moving = false;
  state.face = p.x >= state.x ? 1 : -1;
  switch (p.id) {
    case 'west':
      return travel(state.area - 1);
    case 'east':
      if (!state.stage) {
        state.x = Math.min(state.x, 1440);
        return talk([[1, '먼저 저기 등불을 든 할아버지께 숲길에 대해 물어보자.']]);
      }
      if (state.area === 1 && state.stage < 3) return toast('숲의 마물을 먼저 물리치세요');
      return travel(state.area + 1);
    case 'rowen':
      return rowen();
    case 'light0':
    case 'light1':
      return memory(Number(p.id.slice(-1)));
    case 'inn':
      return shop();
    case 'cat':
      return talk(
        [
          ['나루', '냐아옹… 골골골.'],
          [
            1,
            state.cat
              ? '또 왔구나, 나루야.'
              : '목걸이에 나루라고 적혀 있어. 어라, 우리한테 물약을 가져다줬어!',
          ],
        ],
        () => {
          if (!state.cat) {
            state.cat = true;
            state.items[1]++;
            toast('별빛 물약을 얻었습니다');
            music.play('loot');
          }
          goField();
        }
      );
    case 'chest':
      state.chests[state.area] = true;
      state.gold += 40;
      state.items[state.area] += 2;
      goField();
      music.play('loot');
      return toast(`40 G　·　${supplies[state.area]} × 2 획득`);
    case 'wolf':
    case 'moth':
      return beginBattle(state.stage);
    case 'stag':
      return talk(
        [
          [1, '저 사슴의 뿔 좀 봐. 떠돌던 별들이 모두 걸려 있어!'],
          [0, '별을 붙잡은 그림자를 걷어 내자. 수호자의 약점이 바뀌는 순간을 잘 봐.'],
        ],
        () => beginBattle(3)
      );
    case 'bell':
      if (state.stage === 4) {
        music.play('bell');
        return talk(
          [
            ['별의 종', '작은 등불을 들어 올리자, 맑은 종소리와 함께 수천 개의 별이 계곡으로 쏟아졌다.'],
            [1, '카일, 봐! 별들이 마을로 돌아가고 있어. 우리도 로웬 할아버지께 돌아가자.'],
          ],
          () => {
            state.stage = 5;
            goField();
            mapScreen();
          }
        );
      }
      if (state.stage === 6)
        return confirmAction(
          '별의 시련',
          `${state.trials + 1}번째 시련에 도전할까요? 수호자가 더 강해집니다.`,
          () => beginBattle(4),
          goField
        );
      return mapScreen();
  }
}
function openTool(kind) {
  if (kind === 'close') return menuBack?.();
  if (kind === 'audio') {
    music.toggle();
    return updateCombat();
  }
  if (kind === 'speed') {
    battle.fast = !battle.fast;
    return updateCombat();
  }
  if (kind === 'help') return help(resumeBattle);
  if (screenMode !== 'field') return;
  ({ menu, map: mapScreen, bag: inventory, journal })[kind]?.();
}
function confirmKey(k) {
  return ['Enter', 'Space', 'KeyE', 'KeyZ'].includes(k);
}
function keydown(e) {
  const k = e.code;
  if (e.ctrlKey || e.metaKey || e.altKey || screenMode === 'loading') return;
  if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'Enter'].includes(k))
    e.preventDefault();
  if (e.repeat) return;
  music.start();
  if (screenMode === 'dialogue') {
    if (confirmKey(k) || k === 'Escape') dialogNext?.();
    return;
  }
  if (screenMode === 'modal') {
    const list = [...layer.querySelectorAll('[data-choice]:enabled')];
    const index = list.indexOf(document.activeElement);
    if (k === 'Escape') return menuBack?.();
    if (confirmKey(k)) return list[Math.max(0, index)]?.click();
    const delta = ['ArrowDown', 'KeyS', 'ArrowRight', 'KeyD', 'Tab'].includes(k)
      ? 1
      : ['ArrowUp', 'KeyW', 'ArrowLeft', 'KeyA'].includes(k)
        ? -1
        : 0;
    if (delta && list.length) {
      list[(index + list.length + delta) % list.length].focus();
      music.play('page');
    }
    return;
  }
  if (battle) return battleKey(k);
  if (k === 'Escape') return menu();
  if (k === 'KeyM') return mapScreen();
  if (k === 'KeyI') return inventory();
  if (k === 'KeyJ') return journal();
  if (confirmKey(k)) {
    if (nearest) interact(nearest);
    else toast('사람이나 물건에 조금 더 가까이 다가가세요');
  } else keys.add(k);
}
window.addEventListener('keydown', keydown);
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => {
  keys.clear();
  if (screenMode === 'field') save();
});
window.addEventListener('pagehide', save);
window.addEventListener('resize', resize);
document.addEventListener('pointerdown', () => music.start());
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-tool]');
  if (t) openTool(t.dataset.tool);
});
layer.addEventListener('click', (e) => {
  if (screenMode === 'dialogue') return dialogNext?.();
  if (e.target === layer) return menuBack?.();
  const item = e.target.closest('[data-choice]');
  if (item && !item.disabled) {
    music.play('page');
    optionActions[item.dataset.choice].run();
  }
});
scene.addEventListener('click', navigate);
let last = 0;
function tick(now) {
  const dt = Math.min(0.05, (now - last) * 0.001);
  last = now;
  if (screenMode === 'field') walk(dt);
  draw(dt);
  requestAnimationFrame(tick);
}
screenMode = 'loading';
preload()
  .then(() => {
    resize();
    resetWalk();
    goField();
    $('#loading').remove();
    requestAnimationFrame(tick);
  })
  .catch((err) => {
    $('#loading span').textContent = '불러오지 못했습니다 · ' + err;
    console.error(err);
  });
