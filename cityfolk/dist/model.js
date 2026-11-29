"use strict";
const City = (() => {
  const size = 54,
    key = (x, y) => x + "," + y;
  const directions = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  const tools = [
    { id: "select", label: "선택", price: 0, tip: "도시의 시설을 살펴봅니다" },
    { id: "road", label: "도로", price: 60, tip: "건물을 연결하는 도로" },
    {
      id: "house",
      label: "주택",
      price: 400,
      tip: "주민 12명이 살 수 있는 주택",
    },
    {
      id: "shop",
      label: "상점",
      price: 650,
      tip: "일자리 10개를 제공하는 상점",
    },
    {
      id: "factory",
      label: "공장",
      price: 1100,
      tip: "일자리 24개를 제공하는 공장",
    },
    {
      id: "park",
      label: "공원",
      price: 260,
      tip: "주민의 행복도를 높이는 공원",
    },
    {
      id: "power",
      label: "전력",
      price: 1250,
      tip: "건물 36곳에 전력을 공급하는 풍력 발전기",
    },
    {
      id: "remove",
      label: "철거",
      price: 30,
      tip: "건물 또는 도로 한 칸 철거",
    },
  ];
  const definitions = {
    house: ["주택", "바닷바람이 드는 작은 집입니다."],
    apartment: ["공동 주택", "여러 가구가 함께 사는 아파트입니다."],
    shop: ["상점", "주민들이 장을 보고 일하는 가게입니다."],
    office: ["업무 빌딩", "항구의 회사들이 입주한 건물입니다."],
    road: ["도로", "주민들이 집과 일터를 오가는 길입니다."],
    factory: ["공장", "도시에 제조업 일자리를 제공합니다."],
    park: ["공원", "산책로와 나무가 주민들의 행복도를 높입니다."],
    power: ["풍력 발전기", "바닷바람으로 전기를 만듭니다."],
    hall: ["보람 시청", "도시 도로망의 중심이자 주민들의 행정 기관입니다."],
    pier: ["부두", "작은 배들이 쉬어 가는 나무 부두입니다."],
    lighthouse: ["보람 등대", "항구에 들어오는 배를 맞이하는 등대입니다."],
    grass: ["빈 땅", "도로와 건물을 지을 수 있는 땅입니다."],
    forest: ["숲", "건설 도구를 사용하면 이곳을 개발할 수 있습니다."],
    beach: ["모래 해변", "파도가 닿는 자연 해변입니다."],
    water: ["바다", "보람항을 둘러싼 얕은 바다입니다."],
    rock: ["바위섬", "등대 아래 자리한 바위섬입니다."],
  };
  function hash(x, y, n = 0) {
    let h =
      Math.imul(x + 1234, 374761393) +
      Math.imul(y + 341, 668265263) +
      Math.imul(n + 71, 144269);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function coast(x) {
    return Math.round(
      25.5 +
        1.9 * Math.sin((x - 15) * 0.27) +
        1.25 * Math.sin(x * 0.53) +
        2 * Math.cos((x - 26) * 0.16),
    );
  }
  function ground(x, y) {
    const island =
      Math.pow((x - 16.4) / 1.75, 2) + Math.pow((y - 29.4) / 2.05, 2);
    if (island < 1.22) return { kind: "rock", z: island < 0.6 ? 0.29 : 0.16 };
    const edge = Math.min(
      coast(x) - y,
      x - (2 + Math.round(1.5 * Math.sin(y * 0.42))),
      51 - x,
      y - 1,
    );
    if (edge < 0) return { kind: "water", z: 0 };
    if (edge === 0) return { kind: "beach", z: 0.09 };
    const hill =
      Math.max(0, (11 - y) / 11) * 0.7 +
      Math.max(0, 9 - x) * 0.083 +
      Math.max(0, x - 35) * 0.052;
    return { kind: "grass", z: 0.24 + Math.floor(hill * 5) * 0.16 };
  }
  function wild(x, y) {
    const g = ground(x, y);
    if (g.kind !== "grass") return false;
    const near = x > 13 && x < 32 && y > 10 && y < 25;
    const band = Math.sin(x * 0.47 + y * 0.32) + Math.sin(y * 0.77 - x * 0.29);
    return hash(x, y, 4) < (near ? 0.11 : 0.34 + band * 0.16);
  }
  const storage = "boram-harbor-v1";
  function seed() {
    const tiles = {},
      put = (x, y, t, v) => {
        tiles[key(x, y)] = { t, v: v ?? Math.floor(hash(x, y, 2) * 50) };
      };
    const road = (x, y) => {
      if (ground(x, y).kind === "grass") put(x, y, "road");
    };
    for (const x of [16, 20, 24, 28])
      for (
        let y = x === 28 ? 8 : x === 16 ? 15 : 12;
        y <= Math.min(25, coast(x) - 1);
        y++
      )
        road(x, y);
    for (const y of [12, 16, 20, 24])
      for (
        let x = y === 16 ? 12 : y === 20 ? 13 : 16;
        x <= (y === 12 ? 31 : y === 20 ? 33 : 28);
        x++
      )
        road(x, y);
    for (let x = 28; x <= 35; x++) road(x, 9);
    for (let y = 17; y <= 19; y++) road(13, y);
    const spots = {
      house: [
        [14, 19],
        [15, 18],
        [15, 16],
        [17, 17],
        [17, 19],
        [19, 18],
        [18, 21],
        [17, 23],
        [21, 23],
        [23, 23],
        [25, 23],
        [26, 24],
        [29, 22],
        [29, 19],
        [30, 20],
        [15, 21],
        [14, 17],
        [19, 14],
        [17, 15],
        [21, 13],
      ],
      apartment: [
        [19, 17],
        [21, 19],
        [23, 18],
        [25, 17],
        [27, 15],
        [25, 21],
        [22, 17],
      ],
      shop: [
        [17, 20],
        [19, 21],
        [21, 21],
        [23, 19],
        [22, 23],
        [25, 19],
        [27, 21],
        [29, 17],
        [14, 20],
        [18, 16],
      ],
      office: [
        [22, 15],
        [23, 16],
        [25, 14],
        [27, 17],
        [26, 16],
        [27, 13],
        [25, 15],
        [23, 13],
      ],
      park: [
        [18, 19],
        [21, 18],
        [23, 21],
        [26, 19],
        [17, 21],
        [27, 23],
        [15, 19],
      ],
      factory: [
        [29, 12],
        [31, 11],
        [30, 13],
        [29, 10],
      ],
      power: [
        [31, 9],
        [33, 10],
      ],
      hall: [[21, 20]],
    };
    for (const [t, points] of Object.entries(spots))
      for (const [x, y] of points) {
        if (tiles[key(x, y)]?.t === "road") continue;
        put(x, y, t);
      }
    // Give the town hall a permanent street frontage.
    put(22, 21, "hall", 1);
    for (const x of [18, 23, 27]) {
      const edge = coast(x);
      for (let y = edge; y <= edge + (x === 23 ? 3 : 2); y++)
        put(x, y, "pier", y - edge);
      if (x === 23) {
        put(x + 1, edge + 3, "pier", 4);
        put(x + 2, edge + 3, "pier", 4);
      }
    }
    put(16, 29, "lighthouse", 0);
    return {
      version: 1,
      tiles,
      pop: 128,
      money: 24800,
      month: 3,
      speed: 1,
      paused: false,
      mission: 0,
      added: { house: 0, shop: 0, park: 0 },
      sound: false,
    };
  }
  function valid(s) {
    return (
      s &&
      s.version === 1 &&
      s.tiles &&
      typeof s.tiles === "object" &&
      s.added &&
      ["money", "month", "pop", "mission"].every((k) =>
        Number.isFinite(s[k]),
      ) &&
      Object.entries(s.tiles).every(
        ([p, o]) =>
          /^\d+,\d+$/.test(p) &&
          o &&
          (o.t in definitions || o.t === "clear") &&
          Number.isFinite(o.v),
      )
    );
  }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(storage));
      if (valid(s)) return s;
    } catch {}
    return seed();
  }
  let state = load(),
    metrics;
  function save() {
    try {
      localStorage.setItem(storage, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }
  function info(x, y) {
    const g = ground(x, y),
      o = state.tiles[key(x, y)];
    return {
      ...g,
      t: o?.t === "clear" ? g.kind : o?.t || (wild(x, y) ? "forest" : g.kind),
      v: o?.v ?? Math.floor(hash(x, y, 9) * 100),
    };
  }
  function calculate() {
    const tiles = state.tiles,
      links = new Set(),
      queue = [];
    for (const [p, o] of Object.entries(tiles))
      if (o.t === "hall") {
        const [a, b] = p.split(",").map(Number);
        for (const [dx, dy] of directions) {
          const n = key(a + dx, b + dy);
          if (tiles[n]?.t === "road") {
            links.add(n);
            queue.push([a + dx, b + dy]);
          }
        }
      }
    for (let i = 0; i < queue.length; i++) {
      const [x, y] = queue[i];
      for (const [dx, dy] of directions) {
        const a = x + dx,
          b = y + dy,
          k = key(a, b);
        if (!links.has(k) && tiles[k]?.t === "road") {
          links.add(k);
          queue.push([a, b]);
        }
      }
    }
    const connected = (x, y) =>
      directions.some(([dx, dy]) => links.has(key(x + dx, y + dy)));
    let housing = 0,
      jobs = 0,
      parks = 0,
      supply = 0,
      load = 0,
      cost = 0,
      factories = 0;
    for (const [p, o] of Object.entries(tiles)) {
      const [x, y] = p.split(",").map(Number),
        t = o.t;
      if (t === "power") {
        if (connected(x, y)) supply += 36;
        cost += 40;
        continue;
      }
      if (t === "road") {
        cost += 1;
        continue;
      }
      if (t === "park") {
        if (connected(x, y)) parks++;
        cost += 6;
        continue;
      }
      if (!["house", "apartment", "shop", "office", "factory"].includes(t))
        continue;
      cost += t === "house" ? 2 : 5;
      if (!connected(x, y)) continue;
      load++;
      if (t === "house") housing += 12;
      if (t === "apartment") housing += 20;
      if (t === "shop") jobs += 10;
      if (t === "office") jobs += 18;
      if (t === "factory") {
        jobs += 24;
        factories++;
      }
    }
    const powerRatio = load ? Math.min(1, supply / load) : 1,
      jobRatio = Math.min(1, jobs / Math.max(1, state.pop * 0.55));
    const happiness = Math.max(
      28,
      Math.min(
        99,
        Math.round(
          49 +
            jobRatio * 13 +
            powerRatio * 12 +
            Math.min(16, parks * 2) -
            factories * 0.75,
        ),
      ),
    );
    const target = Math.round(
      Math.min(housing, jobs * 2 + 38) *
        (0.45 + powerRatio * 0.55) *
        (0.55 + happiness * 0.0045),
    );
    const income =
      Math.round(state.pop * 3.4 + Math.min(jobs, state.pop * 0.55) * 2.2) -
      cost;
    metrics = {
      connected,
      links,
      housing,
      jobs,
      parks,
      supply,
      load,
      happiness,
      target,
      income,
    };
    return metrics;
  }
  function change(tool, x, y) {
    if (
      !Number.isInteger(x) ||
      !Number.isInteger(y) ||
      x < 0 ||
      y < 0 ||
      x >= size ||
      y >= size
    )
      return { error: "지도 안의 땅을 선택하세요." };
    const p = key(x, y),
      tile = info(x, y),
      opt = tools.find((t) => t.id === tool);
    if (!opt || tool === "select") return { error: "건설 도구를 선택하세요." };
    if (tool === "remove") {
      if (["hall", "pier", "lighthouse"].includes(tile.t))
        return { error: "항구의 기본 시설은 보존됩니다." };
      if ((!state.tiles[p] && tile.t !== "forest") || tile.t === "grass")
        return { error: "철거할 시설이나 나무가 없습니다." };
    } else {
      if (tile.kind !== "grass")
        return { error: "건물과 도로는 초지에 지을 수 있습니다." };
      if (!["grass", "forest"].includes(tile.t))
        return { error: "이미 사용 중인 땅입니다." };
    }
    if (state.money < opt.price) return { error: "건설 자금이 부족합니다." };
    state.money -= opt.price;
    state.tiles[p] = {
      t: tool === "remove" ? "clear" : tool,
      v: Math.floor(hash(x, y, state.month + 3) * 70),
    };
    if (Object.hasOwn(state.added, tool)) state.added[tool]++;
    calculate();
    save();
    return {
      ok: true,
      message:
        tool === "remove"
          ? "철거 완료"
          : tool === "road"
            ? "도로 건설 완료"
            : opt.label + " 건설 완료",
      disconnected:
        !["road", "remove"].includes(tool) && !metrics.connected(x, y),
    };
  }
  const missions = [
    {
      title: "항구에 온 새 이웃",
      text: "목표 인구",
      goal: 200,
      unit: "명",
      value: (s) => s.pop,
      reward: 2500,
    },
    {
      title: "활기찬 골목 상권",
      text: "새 상점 건설",
      goal: 3,
      unit: "곳",
      value: (s) => s.added.shop,
      reward: 3000,
    },
    {
      title: "초록빛 바닷마을",
      text: "새 공원 조성",
      goal: 3,
      unit: "곳",
      value: (s) => s.added.park,
      reward: 3000,
    },
    {
      title: "성장하는 항구 도시",
      text: "목표 인구",
      goal: 400,
      unit: "명",
      value: (s) => s.pop,
      reward: 5000,
    },
  ];
  function rewards() {
    const results = [];
    while (state.mission < missions.length) {
      const m = missions[state.mission];
      if (m.value(state) < m.goal) break;
      state.mission++;
      state.money += m.reward;
      results.push(m.reward);
    }
    return results;
  }
  function step() {
    state.month++;
    const gap = metrics.target - state.pop;
    state.pop +=
      Math.sign(gap) *
      Math.min(Math.abs(gap), Math.max(1, Math.ceil(Math.abs(gap) * 0.11)));
    calculate();
    state.money = Math.max(0, state.money + metrics.income);
    const won = rewards();
    save();
    return won;
  }
  function reset() {
    state = seed();
    calculate();
    save();
  }
  calculate();
  return {
    get state() {
      return state;
    },
    get metrics() {
      return metrics;
    },
    size,
    key,
    hash,
    ground,
    wild,
    coast,
    tools,
    definitions,
    info,
    change,
    missions,
    rewards,
    step,
    save,
    reset,
  };
})();
