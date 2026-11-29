"use strict";
const MapView = (() => {
  const canvas = document.getElementById("world"),
    ctx = canvas.getContext("2d", { alpha: false }),
    ground = document.createElement("canvas"),
    bg = ground.getContext("2d");
  const A = Art,
    H = A.H,
    V = A.V,
    hash = City.hash;
  let w = 0,
    h = 0,
    ratio = 1,
    scale = 36,
    zoom = 1,
    focusX = 21.5,
    focusY = 21.8,
    panX = 0,
    panY = 0,
    dirty = true,
    last = 0,
    motion = 0,
    tprev = 0;
  let sprites = new Map(),
    actors = [],
    cars = [],
    flecks = [],
    smoke = [],
    visible = [],
    hover = null,
    selected = null,
    tool = "select",
    input = null;
  const hasDecor = new Set([
    "house",
    "shop",
    "factory",
    "apartment",
    "office",
    "hall",
    "park",
    "power",
    "lighthouse",
    "pier",
    "forest",
  ]);
  const palettes = [
    "#acc38a",
    "#b2c78e",
    "#adc38a",
    "#acc38a",
    "#b0c58c",
    "#abc28b",
    "#b1c68c",
  ];
  const p = (x, y, z = 0) => [
    (x - y) * scale + panX,
    (x + y) * scale * H - z * scale * V + panY,
  ];
  function origin() {
    panX = w * 0.5 - (focusX - focusY) * scale;
    panY = h * 0.484 - (focusX + focusY) * scale * H;
  }
  function recenter() {
    focusX = 21.5;
    focusY = 21.8;
    zoom = 1;
    resize();
  }
  function resize() {
    const b = canvas.getBoundingClientRect();
    w = b.width;
    h = b.height;
    ratio = Math.min(2, window.devicePixelRatio || 1);
    scale = Math.max(27, Math.min(46, Math.min(w / 31.4, h / 17.7))) * zoom;
    canvas.width = ground.width = Math.max(1, Math.round(w * ratio));
    canvas.height = ground.height = Math.max(1, Math.round(h * ratio));
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    bg.setTransform(ratio, 0, 0, ratio, 0, 0);
    origin();
    sprites.clear();
    dirty = true;
  }
  function setZoom(z, px = w / 2, py = h / 2) {
    const before = scale;
    const a = (px - panX) / before,
      b = (py - panY) / (H * before),
      wx = (a + b) / 2,
      wy = (b - a) / 2;
    zoom = Math.min(2.25, Math.max(0.6, z));
    scale = Math.max(27, Math.min(46, Math.min(w / 31.4, h / 17.7))) * zoom;
    const ax = (px - w * 0.5) / scale,
      ay = (py - h * 0.484) / (H * scale);
    focusX = Math.max(1, Math.min(51, wx - (ax + ay) / 2));
    focusY = Math.max(1, Math.min(40, wy - (ay - ax) / 2));
    origin();
    sprites.clear();
    dirty = true;
  }
  function pan(dx, dy) {
    const a = dx / scale,
      b = dy / (H * scale);
    focusX = Math.max(1, Math.min(51, focusX - (a + b) / 2));
    focusY = Math.max(1, Math.min(40, focusY - (b - a) / 2));
    origin();
    dirty = true;
  }
  function at(x, y) {
    const a = (x - panX) / scale,
      b = (y - panY) / (H * scale);
    let i = Math.floor((a + b) / 2),
      j = Math.floor((b - a) / 2);
    for (let k = 0; k < 3; k++) {
      const z = City.ground(i, j).z,
        bb = b + (z * V) / H;
      i = Math.floor((a + bb) / 2);
      j = Math.floor((bb - a) / 2);
    }
    return { x: i, y: j };
  }
  function locate(px, py) {
    if (tool === "select") {
      for (let i = actors.length - 1; i >= 0; i--) {
        const a = actors[i];
        if (
          ![
            "office",
            "apartment",
            "house",
            "shop",
            "hall",
            "factory",
            "power",
            "lighthouse",
          ].includes(a.t)
        )
          continue;
        const height =
          a.t === "office"
            ? 0.26 + (3 + (a.v % 4)) * 0.212
            : a.t === "apartment"
              ? 0.26 + (2 + (a.v % 3)) * 0.212
              : a.t === "lighthouse"
                ? 1.7
                : a.t === "power"
                  ? 1.5
                  : 0.66;
        const [cx, cy] = p(a.x + 0.5, a.y + 0.5, a.z);
        if (
          Math.abs(px - cx) > scale * 0.6 ||
          py > cy + scale * 0.18 ||
          py < cy - height * scale * V
        )
          continue;
        return { x: a.x, y: a.y };
      }
    }
    return at(px, py);
  }
  function stoneTile(a) {
    const { x, y, t, z, kind, v } = a;
    const natural = kind === "grass",
      sand = kind === "beach";
    const land = natural
      ? palettes[Math.floor(hash(x, y, 9) * palettes.length)]
      : sand
        ? ["#e9d6ab", "#e7d4a6", "#e5d2a4"][v % 3]
        : ["#b8bda3", "#c4c4a9", "#c1bea2"][v % 3];
    const sideY = City.ground(x, y + 1).z,
      sideX = City.ground(x + 1, y).z;
    if (z > sideX) {
      A.poly(
        [
          [1, 0, sideX],
          [1, 1, sideX],
          [1, 1, z],
          [1, 0, z],
        ],
        sand ? "#c9b992" : natural ? "#9b9e76" : "#929f90",
      );
      if (natural)
        A.poly(
          [
            [1, 0, z - 0.044],
            [1, 1, z - 0.044],
            [1, 1, z],
            [1, 0, z],
          ],
          "#93aa77",
        );
    }
    if (z > sideY) {
      A.poly(
        [
          [0, 1, sideY],
          [1, 1, sideY],
          [1, 1, z],
          [0, 1, z],
        ],
        sand ? "#d2bc93" : natural ? "#b3ac82" : "#a6ad97",
      );
      if (natural)
        A.poly(
          [
            [0, 1, z - 0.04],
            [1, 1, z - 0.04],
            [1, 1, z],
            [0, 1, z],
          ],
          "#9fb67b",
        );
    }
    A.quad(-0.005, -0.005, z, 1.009, 1.009, land);
    if (natural && (t === "grass" || t === "forest") && v % 4 !== 0) {
      for (let i = 0; i < 2 + (v % 3); i++) {
        const u = hash(x, y, 11 + i) * 0.83 + 0.06,
          b = hash(x, y, 18 + i) * 0.83 + 0.05;
        A.line(
          [
            [u, b, z],
            [u + 0.035, b + 0.006, z + 0.031],
            [u + 0.051, b + 0.014, z],
          ],
          "#96b37c",
          0.013,
        );
        if (v % 8 === 0)
          A.patch(u + 0.02, b, z + 0.033, 0.017, i % 2 ? "#f4dfa0" : "#eff0cb");
      }
    }
    if (sand) {
      for (let i = 0; i < 3; i++) {
        const a = hash(x, y, i + 20),
          b = hash(x, y, i + 25);
        A.line(
          [
            [a, b, z + 0.002],
            [a + 0.032, b + 0.018, z + 0.003],
          ],
          "#c6b68f",
          0.015,
        );
      }
    }
    if (t === "road") A.road(z, x, y);
    if (tool !== "select" && natural && ["grass", "forest"].includes(t))
      A.line(
        [
          [0, 0, z],
          [1, 0, z],
          [1, 1, z],
        ],
        "#65885e42",
        0.018,
      );
  }
  function shallows() {
    A.set(bg, scale, panX, panY);
    for (const [depth, col] of [
      [3.6, "#94c9bc60"],
      [2.15, "#a6d3ba70"],
      [1.05, "#b5d7b787"],
    ]) {
      const ring = [];
      for (let i = 1; i <= 51.5; i += 0.25) {
        const a = Math.floor(i),
          f = i - a,
          coast = (1 - f) * City.coast(a) + f * City.coast(a + 1);
        ring.push([
          i,
          coast + 0.8 + depth + Math.sin(i * 1.31 + depth) * 0.19,
          0,
        ]);
      }
      ring.push([51.5, 12, 0], [1, 12, 0]);
      A.poly(ring, col);
    }
    for (const [r, col] of [
      [3.1, "#9acebc82"],
      [2.35, "#afd2b68a"],
    ]) {
      const ring = [];
      for (let i = 0; i < 32; i++) {
        const a = (Math.PI * i) / 16;
        ring.push([16.9 + Math.cos(a) * r, 29.8 + Math.sin(a) * r * 1.17, 0]);
      }
      A.poly(ring, col);
    }
  }
  function prepare() {
    origin();
    actors = [];
    visible = [];
    flecks = [];
    cars = [];
    smoke = [];
    const color = bg.createLinearGradient(0, h, w * 0.8, 0);
    color.addColorStop(0, "#5ca9b7");
    color.addColorStop(0.55, "#79bfc2");
    color.addColorStop(1, "#a3d3c6");
    bg.fillStyle = color;
    bg.fillRect(0, 0, w, h);
    shallows();
    // Paint order follows the diagonals of the isometric grid.
    for (let depth = -22; depth < 128; depth++)
      for (let x = -12; x <= 66; x++) {
        const y = depth - x,
          [sx, sy] = p(x, y);
        if (
          sx < -scale * 2 ||
          sx > w + scale * 2 ||
          sy < -scale * 2 ||
          sy > h + scale * 4
        )
          continue;
        const tile = City.info(x, y),
          a = { ...tile, x, y, sx, sy };
        A.set(bg, scale, sx, sy);
        if (tile.kind === "water") {
          if (hash(x, y, 8) < 0.58) {
            const u = hash(x, y, 5),
              b = hash(x, y, 6),
              [px, py] = p(x + u, y + b);
            const len = scale * (0.07 + hash(x, y, 4) * 0.18);
            bg.strokeStyle = hash(x, y) > 0.53 ? "#e1edda99" : "#599fa24d";
            bg.lineWidth = scale * 0.023;
            bg.beginPath();
            bg.moveTo(px, py);
            bg.lineTo(px + len * 0.55, py + len * 0.085);
            bg.lineTo(px + len, py - len * 0.03);
            bg.stroke();
            if (hash(x, y, 4) > 0.81)
              flecks.push({ px, py, len, phase: x * 3 + y * 0.2 });
          }
          if (tile.t === "water") continue;
        } else stoneTile(a);
        visible.push(a);
        if (hasDecor.has(tile.t)) actors.push(a);
        if (tile.t === "factory") smoke.push(a);
        if (tile.t === "road" && hash(x, y, 7) < 0.43)
          actors.push({ ...a, t: "street" });
      }
    for (const a of visible) {
      A.set(bg, scale, a.sx, a.sy);
      const z = a.z + 0.002;
      if (a.t === "forest") {
        A.patch(0.43, 0.28, z, 0.34, "#587d4b36");
        A.patch(0.85, 0.48, z, 0.34, "#587d4b38");
      } else if (a.t === "power") A.lawnShadow(0.42, 0.42, z, 0.12, 0.1, 1.6);
      else if (hasDecor.has(a.t) && !["pier", "park"].includes(a.t))
        A.lawnShadow(
          0.12,
          0.16,
          z,
          0.7,
          0.6,
          ["office", "apartment", "lighthouse"].includes(a.t) ? 1.25 : 0.6,
        );
      if (a.kind === "beach") {
        for (const [dx, dy] of [
          [1, 0],
          [0, 1],
          [-1, 0],
          [0, -1],
        ])
          if (City.ground(a.x + dx, a.y + dy).kind === "water") {
            const line =
              dx === 1
                ? [
                    [1.08, 0.04, 0],
                    [1.12, 0.37, 0],
                    [1.07, 0.7, 0],
                    [1.13, 0.96, 0],
                  ]
                : dy === 1
                  ? [
                      [0.04, 1.08, 0],
                      [0.39, 1.14, 0],
                      [0.65, 1.09, 0],
                      [0.94, 1.12, 0],
                    ]
                  : dx === -1
                    ? [
                        [-0.07, 0.06, 0],
                        [-0.11, 0.42, 0],
                        [-0.06, 0.93, 0],
                      ]
                    : [
                        [0.05, -0.05, 0],
                        [0.42, -0.11, 0],
                        [0.93, -0.07, 0],
                      ];
            A.line(line, "#edf1d8b8", 0.033);
          }
      }
      if (a.t === "rock" && a.v % 4 === 0) A.rock(0.35, 0.46, z, 0.22);
    }
    const boats = [
      [14, 32, 1, true],
      [19, City.coast(18) + 2, 2, false],
      [22, City.coast(23) + 3, 3, false],
      [25, City.coast(23) + 4, 4, true],
      [29, 33, 5, false],
      [19, 35, 6, true],
      [26, City.coast(27) + 2, 7, false],
      [11, 28, 0, true],
    ];
    for (const [x, y, v, sail] of boats)
      if (City.info(x, y).t === "water")
        actors.push({ x, y, z: 0, t: "boat", v, sail });
    for (const k of City.metrics.links) {
      const [x, y] = k.split(",").map(Number);
      for (const vertical of [false, true]) {
        const dx = vertical ? 0 : 1,
          dy = vertical ? 1 : 0,
          road = (i) =>
            City.metrics.links.has(City.key(x + i * dx, y + i * dy));
        if (road(-1)) continue;
        let n = 1;
        while (road(n)) n++;
        if (n < 4) continue;
        for (let i = 0; i < Math.ceil(n / 5); i++)
          cars.push({
            x,
            y,
            n,
            dx,
            dy,
            vertical,
            v: Math.floor(hash(x, y, i) * 79),
            phase: hash(x, y, 12 + i) * n * 2,
          });
      }
    }
    actors.sort((a, b) => a.x + a.y - (b.x + b.y) || a.x - b.x);
    dirty = false;
  }
  function sprite(t, v) {
    if (t === "forest") v %= 35;
    if (t === "road") v = 0;
    const k = t + v;
    if (sprites.has(k)) return sprites.get(k);
    const sheet = document.createElement("canvas"),
      dx = Math.ceil(scale * 1.16),
      dy = Math.ceil(scale * 2.43),
      sw = dx * 2,
      sh = dy + Math.ceil(scale * 1.29);
    sheet.width = Math.ceil(sw * ratio);
    sheet.height = Math.ceil(sh * ratio);
    const g = sheet.getContext("2d");
    g.scale(ratio, ratio);
    A.set(g, scale, dx, dy);
    A.decor(t, 0, v);
    const item = {
      sheet,
      dx,
      dy,
      sw: sheet.width / ratio,
      sh: sheet.height / ratio,
    };
    sprites.set(k, item);
    return item;
  }
  function highlight(pos) {
    if (!pos) return;
    const g = City.info(pos.x, pos.y);
    const [x, y] = p(pos.x, pos.y, g.z + 0.012);
    A.set(ctx, scale, x, y);
    const valid =
      tool === "select" ||
      tool === "remove" ||
      ["grass", "forest"].includes(g.t);
    A.quad(0, 0, 0, 1, 1, valid ? "#fff6ba55" : "#df765d60");
    A.line(
      [
        [0, 0, 0],
        [1, 0, 0],
        [1, 1, 0],
        [0, 1, 0],
        [0, 0, 0],
      ],
      valid ? "#ffefae" : "#d16f54",
      0.045,
    );
  }
  function frame(time) {
    requestAnimationFrame(frame);
    if (document.hidden) {
      tprev = 0;
      return;
    }
    if (!dirty && time - last < 65) return;
    last = time;
    if (tprev)
      motion +=
        Math.min(0.15, (time - tprev) / 1000) *
        (City.state.paused ? 0 : City.state.speed);
    tprev = time;
    if (dirty) prepare();
    ctx.drawImage(ground, 0, 0, w, h);
    for (const f of flecks) {
      const alpha = (Math.sin(motion * 1.2 + f.phase) + 1) * 0.32;
      ctx.strokeStyle = "rgba(247,251,223," + alpha + ")";
      ctx.lineWidth = Math.max(0.6, scale * 0.028);
      ctx.beginPath();
      ctx.moveTo(f.px, f.py);
      ctx.lineTo(f.px + f.len, f.py);
      ctx.stroke();
    }
    highlight(selected);
    if (
      hover &&
      (tool !== "select" || selected?.x !== hover.x || selected?.y !== hover.y)
    )
      highlight(hover);
    const vehicles = cars.map((route) => {
      const length = route.n - 0.7,
        travel =
          (motion * (0.28 + (route.v % 4) * 0.032) + route.phase) %
          (2 * length),
        back = travel > length;
      const along = 0.18 + (back ? 2 * length - travel : travel),
        side = back ? 0.65 : 0.25;
      const xx = route.x + (route.vertical ? side : along),
        yy = route.y + (route.vertical ? along : side),
        x = Math.floor(xx),
        y = Math.floor(yy);
      return {
        x,
        y,
        z: City.ground(x, y).z,
        t: "car",
        u: xx - x,
        b: yy - y,
        vertical: route.vertical,
        v: route.v,
      };
    });
    const layer = actors
      .concat(vehicles)
      .sort((a, b) => a.x + a.y - (b.x + b.y) || a.x - b.x);
    for (const a of layer) {
      const [x, y] = p(a.x, a.y, a.z);
      if (
        x < -scale * 1.5 ||
        x > w + scale * 1.5 ||
        y < -scale * 2 ||
        y > h + scale * 3
      )
        continue;
      A.set(ctx, scale, x, y);
      if (a.t === "car") {
        A.car(a.u, a.b, 0.004, a.vertical, a.v);
        continue;
      }
      if (a.t === "street") {
        A.street(0, a.v);
        continue;
      }
      if (a.t === "boat") {
        A.boat(0.022 + Math.sin(motion * 1.15 + a.v) * 0.015, a.v, a.sail);
        continue;
      }
      if (a.t === "power") {
        A.decor("power", 0, (a.v + motion * 3.2) % 14);
        continue;
      }
      const pic = sprite(a.t, a.v);
      ctx.drawImage(pic.sheet, x - pic.dx, y - pic.dy, pic.sw, pic.sh);
    }
    for (const a of smoke) {
      const [px, py] = p(a.x + 0.68, a.y + 0.22, a.z + 1.04);
      for (let i = 0; i < 3; i++) {
        const t = (motion * 0.26 + i / 3 + a.v * 0.11) % 1;
        ctx.fillStyle = "rgba(234,233,210," + 0.31 * (1 - t) + ")";
        ctx.beginPath();
        ctx.arc(
          px + t * scale * 0.48,
          py - t * scale * 0.58,
          scale * (0.045 + t * 0.082),
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
    if (hover && tool !== "select" && tool !== "remove") {
      const a = City.info(hover.x, hover.y);
      if (["grass", "forest"].includes(a.t)) {
        const [px, py] = p(hover.x, hover.y, a.z + 0.035);
        A.set(ctx, scale, px, py);
        ctx.globalAlpha = 0.64;
        if (tool === "road") A.road(0, hover.x, hover.y);
        else A.decor(tool, 0, 2);
        ctx.globalAlpha = 1;
      }
    }
    // A small flock circles the water outside the harbor.
    const [bx, by] = p(
      14.7 + Math.sin(motion * 0.043) * 1.5,
      27.1 + Math.cos(motion * 0.045) * 1.4,
      1.8,
    );
    for (let i = 0; i < 4; i++) {
      const xx = bx + scale * (i * 0.53),
        yy = by + scale * ((i % 2) * 0.24 + i * 0.13),
        wing = scale * (0.06 + 0.037 * Math.sin(motion * 3 + i));
      ctx.beginPath();
      ctx.moveTo(xx - scale * 0.15, yy - wing);
      ctx.quadraticCurveTo(xx - scale * 0.055, yy - wing * 1.15, xx, yy);
      ctx.quadraticCurveTo(
        xx + scale * 0.06,
        yy - wing,
        xx + scale * 0.15,
        yy - wing * 0.78,
      );
      ctx.strokeStyle = "#6b8c836f";
      ctx.lineWidth = scale * 0.058;
      ctx.stroke();
      ctx.strokeStyle = "#fff9e3";
      ctx.lineWidth = scale * 0.033;
      ctx.stroke();
    }
  }
  const pointers = new Map();
  let gesture = null,
    pinch = null;
  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.button !== 1) return;
    canvas.focus({ preventScroll: true });
    const a = pos(e);
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, a);
    if (pointers.size === 2) {
      const [u, b] = [...pointers.values()];
      pinch = { d: Math.hypot(u.x - b.x, u.y - b.y), zoom };
      gesture = null;
      hover = null;
      return;
    }
    gesture = { id: e.pointerId, start: a, last: a, drag: false };
  });
  canvas.addEventListener("pointermove", (e) => {
    const a = pos(e);
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, a);
    if (pinch && pointers.size === 2) {
      const [u, b] = [...pointers.values()];
      setZoom(
        (pinch.zoom * Math.hypot(u.x - b.x, u.y - b.y)) / Math.max(1, pinch.d),
        (u.x + b.x) / 2,
        (u.y + b.y) / 2,
      );
      return;
    }
    if (gesture && gesture.id === e.pointerId) {
      if (Math.hypot(a.x - gesture.start.x, a.y - gesture.start.y) > 4)
        gesture.drag = true;
      if (gesture.drag) {
        pan(a.x - gesture.last.x, a.y - gesture.last.y);
        canvas.classList.add("dragging");
        hover = null;
      }
      gesture.last = a;
    } else if (!pointers.size && e.pointerType !== "touch")
      hover = locate(a.x, a.y);
  });
  function release(e, cancel) {
    const a = pos(e);
    pointers.delete(e.pointerId);
    if (gesture?.id === e.pointerId && !gesture.drag && !cancel && !pinch)
      input?.(locate(a.x, a.y));
    if (!pointers.size) pinch = null;
    gesture = null;
    canvas.classList.remove("dragging");
    if (e.pointerType === "touch") hover = null;
  }
  canvas.addEventListener("pointerup", (e) => release(e, false));
  canvas.addEventListener("pointercancel", (e) => release(e, true));
  canvas.addEventListener("pointerleave", () => (hover = null));
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const a = pos(e);
      setZoom(zoom * Math.exp(-e.deltaY * 0.0015), a.x, a.y);
    },
    { passive: false },
  );
  canvas.addEventListener("keydown", (e) => {
    const d = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
    }[e.key];
    if (d) {
      e.preventDefault();
      const start = hover ||
        selected || { x: Math.floor(focusX), y: Math.floor(focusY) };
      hover = {
        x: Math.max(0, Math.min(53, start.x + d[0])),
        y: Math.max(0, Math.min(53, start.y + d[1])),
      };
      const [xx, yy] = p(hover.x + 0.5, hover.y + 0.5);
      if (xx < w * 0.12 || xx > w * 0.88 || yy < h * 0.18 || yy > h * 0.8) {
        focusX = hover.x;
        focusY = hover.y;
        origin();
        dirty = true;
      }
    }
    if (e.key === "Enter") {
      e.preventDefault();
      input?.(
        hover || selected || { x: Math.floor(focusX), y: Math.floor(focusY) },
      );
    }
  });
  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(frame);
  return {
    invalidate() {
      dirty = true;
    },
    setTool(t) {
      tool = t;
      selected = null;
      hover = null;
      canvas.classList.toggle("placing", t !== "select");
      dirty = true;
    },
    select(a) {
      selected = a;
    },
    onInput(fn) {
      input = fn;
    },
    recenter,
    zoomBy(f) {
      setZoom(zoom * f);
    },
    at,
    project: p,
  };
})();
