"use strict";
const Art = (() => {
  const H = 0.49,
    V = 1.08,
    hash = City.hash,
    T = Math.PI * 2;
  let c,
    s = 40,
    ox = 0,
    oy = 0;
  const X = (x, y) => ox + (x - y) * s,
    Y = (x, y, z = 0) => oy + ((x + y) * H - z * V) * s;
  function set(ctx, scale, x, y) {
    c = ctx;
    s = scale;
    ox = x;
    oy = y;
  }
  function poly(p, col) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(X(p[0][0], p[0][1]), Y(...p[0]));
    for (let i = 1; i < p.length; i++)
      c.lineTo(X(p[i][0], p[i][1]), Y(...p[i]));
    c.closePath();
    c.fill();
  }
  function line(p, col, w = 0.025) {
    c.strokeStyle = col;
    c.lineWidth = Math.max(0.45, s * w);
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(X(p[0][0], p[0][1]), Y(...p[0]));
    for (let i = 1; i < p.length; i++)
      c.lineTo(X(p[i][0], p[i][1]), Y(...p[i]));
    c.stroke();
  }
  function quad(x, y, z, w, d, color) {
    poly(
      [
        [x, y, z],
        [x + w, y, z],
        [x + w, y + d, z],
        [x, y + d, z],
      ],
      color,
    );
  }
  function box(x, y, z, w, d, h, top, left, right) {
    const a = x + w,
      b = y + d,
      k = z + h;
    poly(
      [
        [x, b, z],
        [a, b, z],
        [a, b, k],
        [x, b, k],
      ],
      left,
    );
    poly(
      [
        [a, b, z],
        [a, y, z],
        [a, y, k],
        [a, b, k],
      ],
      right,
    );
    quad(x, y, k, w, d, top);
  }
  function tint(color, n) {
    const i = parseInt(color.slice(1), 16),
      f = (v) =>
        Math.max(0, Math.min(255, Math.round(v + n)))
          .toString(16)
          .padStart(2, "0");
    return "#" + f(i >> 16) + f((i >> 8) & 255) + f(i & 255);
  }
  function cyl(x, y, z, r, topR, h, colors, n = 8) {
    const bot = [],
      top = [];
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) * T) / n;
      bot.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z]);
      top.push([x + Math.cos(a) * topR, y + Math.sin(a) * topR, z + h]);
    }
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => {
      const u = (a + 1) % n,
        v = (b + 1) % n;
      return (
        bot[a][0] +
        bot[a][1] +
        bot[u][0] +
        bot[u][1] -
        bot[b][0] -
        bot[b][1] -
        bot[v][0] -
        bot[v][1]
      );
    });
    for (const i of order) {
      const j = (i + 1) % n;
      poly([bot[i], bot[j], top[j], top[i]], colors[i % colors.length]);
    }
    if (topR > 0) poly(top, colors[colors.length - 1]);
  }
  const leaves = [
    ["#729752", "#9ab765", "#afc77b", "#8eae62"],
    ["#70965f", "#91b573", "#abc786", "#7fa269"],
    ["#8a9f52", "#a8bc64", "#c0cb7b", "#97b05d"],
    ["#5c8664", "#77a479", "#97b78a", "#6e9670"],
    ["#7c9e58", "#9bb96a", "#b8cb86", "#8bab60"],
  ];
  function tree(x, y, z, size, variant, kind) {
    const pal = leaves[variant % leaves.length],
      j = size;
    box(
      x - 0.038 * j,
      y - 0.038 * j,
      z,
      0.076 * j,
      0.076 * j,
      0.41 * j,
      "#b39971",
      "#9a8060",
      "#7f7357",
    );
    if (kind === 1) {
      const pine = [
        ["#638a66", "#719a6b", "#83a875", "#5b8260", "#79a275"],
        ["#608e78", "#74a18a", "#8cb39a", "#5a836d", "#7da28a"],
      ][variant % 2];
      cyl(x, y, z + 0.2 * j, 0.31 * j, 0, 0.68 * j, pine, 6);
      cyl(x, y, z + 0.48 * j, 0.245 * j, 0, 0.62 * j, pine, 6);
      cyl(x, y, z + 0.78 * j, 0.15 * j, 0, 0.44 * j, pine, 6);
      return;
    }
    const n = 7,
      rad = 0.305 * j,
      bot = [],
      mid = [],
      top = [];
    for (let i = 0; i < n; i++) {
      const a = (T * (i + 0.25)) / n;
      const dx = Math.cos(a) * rad,
        dy = Math.sin(a) * rad;
      bot.push([
        x + dx * 0.72,
        y + dy * 0.72,
        z + j * (0.3 + 0.045 * hash(i, variant)),
      ]);
      mid.push([x + dx, y + dy, z + j * (0.58 + 0.07 * hash(i, variant, 1))]);
      top.push([
        x + dx * 0.6 - 0.028 * j,
        y + dy * 0.6,
        z + j * (0.87 + 0.07 * hash(i, variant, 2)),
      ]);
    }
    const order = [3, 4, 5, 2, 6, 1, 0];
    for (const i of order) {
      const a = (i + 1) % n;
      poly([bot[i], bot[a], mid[a], mid[i]], pal[i === 0 ? 0 : 3]);
      poly(
        [mid[i], mid[a], top[a], top[i]],
        pal[i === 0 ? 0 : i === 1 ? 1 : i % 3],
      );
      poly(
        [top[i], top[a], [x - 0.038 * j, y + 0.025 * j, z + 1.0 * j]],
        pal[i === 0 ? 1 : 2],
      );
    }
  }
  function lawnShadow(x, y, z, w, d, h) {
    const dx = h * 0.29,
      dy = -h * 0.16;
    poly(
      [
        [x, y, z],
        [x + dx, y + dy, z],
        [x + w + dx, y + dy, z],
        [x + w + dx, y + d + dy, z],
        [x + w, y + d, z],
        [x, y + d, z],
      ],
      "#3b60392c",
    );
  }
  function patch(x, y, z, r, color) {
    const p = [];
    for (let i = 0; i < 8; i++) {
      const a = (i * T) / 8;
      p.push([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, z]);
    }
    poly(p, color);
  }
  function fence(x, y, z, len, along) {
    const w = along ? len : 0.028,
      d = along ? 0.028 : len;
    for (const h of [0.07, 0.14])
      box(x, y, z + h, w, d, 0.025, "#e6d9b7", "#d8c9a5", "#b9ad90");
    for (let i = 0; i <= 3; i++)
      box(
        x + (along ? (len * i) / 3 : 0),
        y + (along ? 0 : (len * i) / 3),
        z,
        0.038,
        0.038,
        0.19,
        "#f4e4c4",
        "#ded0ae",
        "#bfaf91",
      );
  }
  const roofs = [
    ["#c86a4b", "#a54e3e", "#df825b"],
    ["#698b95", "#547683", "#82a2ab"],
    ["#be7154", "#a95c43", "#d28260"],
    ["#739478", "#5a7b65", "#8fa582"],
    ["#bf875d", "#a6724f", "#d1986b"],
    ["#6e889a", "#5b7184", "#849fae"],
  ];
  function gable(x, y, z, w, d, h, colors, wall) {
    const a = x + w,
      b = y + d,
      mid = y + d * 0.5;
    poly(
      [
        [a, y, z],
        [a, b, z],
        [a, mid, z + h],
      ],
      wall,
    );
    poly(
      [
        [x - 0.045, y - 0.055, z],
        [a + 0.045, y - 0.055, z],
        [a + 0.045, mid, z + h],
        [x - 0.045, mid, z + h],
      ],
      colors[0],
    );
    poly(
      [
        [x - 0.045, mid, z + h],
        [a + 0.045, mid, z + h],
        [a + 0.045, b + 0.055, z],
        [x - 0.045, b + 0.055, z],
      ],
      colors[2],
    );
    line(
      [
        [x - 0.04, mid, z + h],
        [a + 0.045, mid, z + h],
      ],
      tint(colors[2], 10),
      0.022,
    );
    line(
      [
        [x - 0.04, b + 0.055, z],
        [a + 0.045, b + 0.055, z],
      ],
      colors[1],
      0.031,
    );
  }
  function winL(x, y, z, w = 0.09, h = 0.13, glass = "#668b93") {
    box(
      x - 0.013,
      y,
      z - 0.01,
      w + 0.026,
      0.015,
      h + 0.027,
      "#eddcb6",
      "#ede4ca",
      "#d9caaa",
    );
    poly(
      [
        [x, y + 0.019, z],
        [x + w, y + 0.019, z],
        [x + w, y + 0.019, z + h],
        [x, y + 0.019, z + h],
      ],
      glass,
    );
    line(
      [
        [x + w * 0.54, y + 0.02, z],
        [x + w * 0.54, y + 0.02, z + h],
      ],
      "#d8ddc4",
      0.012,
    );
  }
  function winR(x, y, z, d = 0.1, h = 0.13, glass = "#547c84") {
    poly(
      [
        [x, y, z],
        [x, y + d, z],
        [x, y + d, z + h],
        [x, y, z + h],
      ],
      glass,
    );
    line(
      [
        [x, y, z],
        [x, y + d, z],
      ],
      "#c8c4a7",
      0.017,
    );
  }
  function house(z, v) {
    const x = 0.13,
      y = 0.19,
      w = 0.62,
      d = 0.51,
      h = 0.41 + (v % 3) * 0.055,
      ro = roofs[v % roofs.length];
    const walls = [
      ["#eee1ba", "#cfcaab"],
      ["#f2dfc6", "#d9c6ad"],
      ["#e4e4cd", "#c4ccb5"],
      ["#e7cdac", "#c7b79e"],
    ][v % 4];
    quad(0.03, 0.05, z, 0.91, 0.88, ["#a6ba78", "#adc07c", "#a5b97e"][v % 3]);
    quad(0.31, 0.58, z, 0.14, 0.41, "#d6c8a7");
    fence(0.03, 0.06, z, 0.83, true);
    fence(0.04, 0.09, z, 0.65, false);
    box(
      x - 0.02,
      y - 0.02,
      z,
      w + 0.04,
      d + 0.04,
      0.06,
      "#d9d4b5",
      "#c6c3a4",
      "#aaa78e",
    );
    box(x, y, z + 0.06, w, d, h, "#e9ddbf", walls[0], walls[1]);
    for (const a of [0.08, 0.43])
      winL(x + a, y + d + 0.001, z + 0.21, 0.105, 0.13);
    box(
      x + 0.245,
      y + d + 0.002,
      z + 0.07,
      0.115,
      0.018,
      0.245,
      "#b2a387",
      "#8f7965",
      "#7e715e",
    );
    box(
      x + 0.21,
      y + d + 0.02,
      z + 0.018,
      0.185,
      0.09,
      0.055,
      "#dbd6bc",
      "#bdbaa0",
      "#a8a78f",
    );
    winR(x + w + 0.001, y + 0.09, z + 0.23, 0.105, 0.12);
    winR(x + w + 0.001, y + 0.32, z + 0.23, 0.105, 0.12);
    gable(x, y, z + 0.06 + h, w, d, 0.24 + (v % 2) * 0.06, ro, walls[1]);
    if (v % 3 !== 0) {
      box(
        x + 0.12,
        y + 0.17,
        z + h + 0.17,
        0.075,
        0.084,
        0.2,
        "#b28468",
        "#b7876a",
        "#986e59",
      );
      box(
        x + 0.11,
        y + 0.16,
        z + h + 0.355,
        0.098,
        0.102,
        0.035,
        "#cab195",
        "#ae8369",
        "#946a54",
      );
    }
    if (v % 3 === 1) {
      tree(0.84, 0.31, z, 0.42, 5, 0);
    } else {
      patch(0.84, 0.34, z, 0.09, "#90a868");
      cyl(0.83, 0.34, z, 0.065, 0.055, 0.1, leaves[v % 5], 6);
    }
  }
  const offices = [
    ["#e9d7ae", "#c0b698", "#648b92", "#507880"],
    ["#e5b79c", "#bf9886", "#76a0a1", "#5c8289"],
    ["#b5cdc4", "#95b5af", "#54868e", "#467781"],
    ["#decfc1", "#b9aca0", "#728b99", "#617c88"],
  ];
  function tower(z, v, t) {
    const office = t === "office",
      p = offices[v % 4],
      n = office ? 3 + (v % 4) : 2 + (v % 3),
      fh = 0.212;
    const x = 0.15 + (v % 2) * 0.03,
      y = 0.16,
      w = 0.66,
      d = 0.61,
      base = z + 0.1,
      top = base + n * fh + 0.15;
    quad(0.035, 0.04, z, 0.92, 0.91, "#c1c3a9");
    box(
      x - 0.055,
      y - 0.052,
      z,
      w + 0.11,
      d + 0.104,
      0.1,
      "#ded9bf",
      "#c8c7b1",
      "#b2b5a3",
    );
    box(x, y, base, w, d, top - base, p[0], p[0], p[1]);
    for (let f = 0; f < n; f++) {
      const a = base + 0.16 + f * fh;
      for (let j = 0; j < 4; j++) {
        const xx = x + 0.042 + j * 0.151;
        poly(
          [
            [xx, y + d, a],
            [xx + 0.108, y + d, a],
            [xx + 0.108, y + d, a + 0.107],
            [xx, y + d, a + 0.107],
          ],
          p[2],
        );
        if ((j + f + v) % 6 === 1)
          line(
            [
              [xx + 0.015, y + d, a + 0.086],
              [xx + 0.075, y + d, a + 0.086],
            ],
            "#c1d0bf",
            0.015,
          );
      }
      for (let j = 0; j < 3; j++)
        winR(x + w, y + 0.05 + j * 0.177, a, 0.125, 0.106, p[3]);
      if (!office || v % 2 === 0) {
        line(
          [
            [x, y + d + 0.005, a - 0.031],
            [x + w, y + d + 0.005, a - 0.031],
          ],
          "#f3e6c8",
          0.024,
        );
        line(
          [
            [x + w + 0.005, y, a - 0.031],
            [x + w + 0.005, y + d, a - 0.031],
          ],
          "#bac1b2",
          0.026,
        );
      }
      if (!office && f % 2 === 1)
        box(
          x + 0.04,
          y + d,
          a - 0.021,
          0.28,
          0.057,
          0.068,
          "#e7d9bf",
          "#d3c5aa",
          "#b3af9e",
        );
    }
    box(
      x + 0.27,
      y + d + 0.003,
      base,
      0.15,
      0.009,
      0.17,
      "#92a399",
      "#6c8788",
      "#698282",
    );
    box(
      x + 0.225,
      y + d,
      base + 0.17,
      0.24,
      0.08,
      0.035,
      "#dcd6b9",
      "#b6b7a4",
      "#a5ab9a",
    );
    box(
      x - 0.027,
      y - 0.027,
      top,
      w + 0.054,
      d + 0.054,
      0.05,
      "#dedac0",
      "#d4ceba",
      "#aeb6a7",
    );
    quad(x + 0.045, y + 0.045, top + 0.051, w - 0.09, d - 0.09, "#adb8a9");
    box(
      x + 0.09,
      y + 0.09,
      top + 0.052,
      0.21,
      0.19,
      0.083,
      "#d8d6bc",
      "#c7cab4",
      "#9fae9f",
    );
    for (let j = 0; j < 2; j++)
      box(
        x + 0.39,
        y + 0.16 + j * 0.135,
        top + 0.053,
        0.106,
        0.103,
        0.054,
        "#d4d5bf",
        "#b5bdaa",
        "#98a797",
      );
    if (office && v % 4 === 0)
      line(
        [
          [x + 0.12, y + 0.12, top + 0.12],
          [x + 0.12, y + 0.12, top + 0.33],
        ],
        "#898f80",
        0.022,
      );
  }
  function shop(z, v) {
    const pal = [
        ["#dc8a67", "#f6e2b7"],
        ["#77a69b", "#e8e8c8"],
        ["#d5ae68", "#ffebbb"],
        ["#8599ad", "#eee5ce"],
      ][v % 4],
      x = 0.1,
      y = 0.17,
      w = 0.73,
      d = 0.54,
      h = 0.49 + (v % 2) * 0.19;
    quad(0.02, 0.03, z, 0.96, 0.93, "#c7c4a9");
    box(x, y, z, w, d, h, "#e5d7b9", "#ebddbd", "#cbbda4");
    for (let j = 0; j < 3; j++)
      winL(x + 0.05 + j * 0.23, y + d + 0.01, z + 0.08, 0.16, 0.205, "#6f969b");
    if (h > 0.6)
      for (let j = 0; j < 3; j++)
        winL(x + 0.07 + j * 0.22, y + d + 0.002, z + 0.44, 0.12, 0.115);
    winR(x + w + 0.003, y + 0.07, z + 0.13, 0.33, 0.16);
    box(
      x - 0.022,
      y - 0.022,
      z + h,
      w + 0.044,
      d + 0.044,
      0.045,
      pal[0],
      tint(pal[0], -10),
      tint(pal[0], -23),
    );
    quad(x + 0.045, y + 0.045, z + h + 0.047, w - 0.09, d - 0.09, "#d1cbb3");
    box(
      x + 0.12,
      y + 0.085,
      z + h + 0.049,
      0.16,
      0.17,
      0.071,
      "#dedcc3",
      "#c3c6af",
      "#a8b4a0",
    );
    for (let j = 0; j < 7; j++) {
      const a = x - 0.014 + (j * (w + 0.028)) / 7,
        b = a + (w + 0.028) / 7;
      poly(
        [
          [a, y + d, z + 0.38],
          [b, y + d, z + 0.38],
          [b, y + d + 0.16, z + 0.295],
          [a, y + d + 0.16, z + 0.295],
        ],
        pal[j % 2],
      );
      poly(
        [
          [a, y + d + 0.16, z + 0.295],
          [b, y + d + 0.16, z + 0.295],
          [b, y + d + 0.16, z + 0.251],
          [a, y + d + 0.16, z + 0.251],
        ],
        tint(pal[j % 2], -10),
      );
    }
    box(
      x + w - 0.04,
      y + d + 0.19,
      z,
      0.048,
      0.058,
      0.155,
      "#ead7b0",
      "#ad8c68",
      "#8e795d",
    );
  }
  function factory(z, v) {
    const x = 0.1,
      y = 0.12;
    quad(0.01, 0.035, z, 0.96, 0.925, "#bcbba6");
    box(
      x + 0.02,
      y + 0.06,
      z,
      0.72,
      0.56,
      0.42,
      "#c4c7b4",
      "#c7ab8b",
      "#aa967e",
    );
    for (let i = 0; i < 3; i++)
      gable(
        x + 0.02 + i * 0.24,
        y + 0.06,
        z + 0.42,
        0.226,
        0.56,
        0.09,
        ["#95a59d", "#83938b", "#a9b5a6"],
        "#a8aa96",
      );
    for (let i = 0; i < 4; i++)
      winL(x + 0.08 + i * 0.155, y + 0.625, z + 0.22, 0.105, 0.1, "#728c8c");
    box(0.61, 0.14, z, 0.19, 0.18, 0.54, "#c6bea2", "#bba487", "#978c75");
    cyl(0.68, 0.22, z + 0.51, 0.069, 0.06, 0.48, [
      "#b47c63",
      "#c49176",
      "#a67561",
      "#b6896e",
      "#cf9d7c",
    ]);
    cyl(0.68, 0.22, z + 0.86, 0.064, 0.063, 0.065, [
      "#e9ccab",
      "#d5bda0",
      "#e8c8ab",
    ]);
    cyl(0.68, 0.22, z + 0.99, 0.067, 0.067, 0.035, [
      "#986c5b",
      "#af7e62",
      "#8d6c5b",
    ]);
  }
  function park(z, v) {
    quad(0.045, 0.05, z, 0.91, 0.9, "#9eb974");
    quad(0.4, 0.04, z, 0.13, 0.92, "#e1cfa6");
    quad(0.08, 0.49, z, 0.84, 0.115, "#decca4");
    tree(0.24, 0.23, z, 0.69, v % 5, 0);
    tree(0.74, 0.21, z, 0.52, (v + 2) % 5, 0);
    for (let i = 0; i < 6; i++) {
      const a = 0.13 + i * 0.115;
      patch(a, 0.81, z, 0.034, ["#dc9c76", "#d47e6a", "#ecd184"][i % 3]);
    }
    bench(0.6, 0.71, z);
    bench(0.62, 0.39, z);
  }
  function bench(x, y, z) {
    box(x, y, z, 0.035, 0.07, 0.07, "#8c8b70", "#85846c", "#6e7767");
    box(x + 0.19, y, z, 0.035, 0.07, 0.07, "#8c8b70", "#85846c", "#6e7767");
    box(
      x - 0.015,
      y - 0.012,
      z + 0.07,
      0.26,
      0.1,
      0.034,
      "#b99265",
      "#a8835d",
      "#8f785b",
    );
    box(
      x - 0.015,
      y - 0.017,
      z + 0.1,
      0.26,
      0.023,
      0.065,
      "#c6a271",
      "#b89065",
      "#957d60",
    );
  }
  function power(z, v) {
    cyl(0.5, 0.5, z, 0.18, 0.15, 0.06, [
      "#b8b9a2",
      "#c6c9ac",
      "#afbaa4",
      "#d5d4bb",
    ]);
    cyl(
      0.5,
      0.5,
      z + 0.05,
      0.063,
      0.034,
      1.28,
      ["#d8dfcc", "#eff0db", "#b5c6b8", "#c6d2c3", "#f0f0da"],
      7,
    );
    box(
      0.445,
      0.42,
      z + 1.31,
      0.11,
      0.17,
      0.09,
      "#e9ecda",
      "#d5dfce",
      "#b7cabe",
    );
    const cx = X(0.5, 0.61),
      cy = Y(0.5, 0.61, z + 1.355);
    for (let k = 0; k < 3; k++) {
      const a = (v % 14) * 0.13 + (k * T) / 3;
      const dx = Math.cos(a) * s * 0.73,
        dy = Math.sin(a) * s * 0.73;
      c.fillStyle = k === 2 ? "#d5dfcf" : "#f3f1dd";
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(cx + dx * 0.26 - dy * 0.088, cy + dy * 0.26 + dx * 0.088);
      c.lineTo(cx + dx, cy + dy);
      c.lineTo(cx + dx * 0.26 + dy * 0.017, cy + dy * 0.26 - dx * 0.017);
      c.fill();
    }
    c.fillStyle = "#c1ccbc";
    c.beginPath();
    c.arc(cx, cy, s * 0.054, 0, T);
    c.fill();
  }
  function hall(z) {
    quad(0.01, 0.02, z, 0.98, 0.96, "#d2c8aa");
    box(0.12, 0.15, z, 0.74, 0.61, 0.52, "#e6d9b6", "#f0e0bc", "#cfbfa1");
    gable(
      0.12,
      0.15,
      z + 0.52,
      0.74,
      0.61,
      0.21,
      ["#8ba294", "#688a80", "#90ab97"],
      "#daceab",
    );
    for (const a of [0.19, 0.39, 0.62]) winL(a, 0.762, z + 0.16, 0.11, 0.21);
    box(
      0.33,
      0.32,
      z + 0.64,
      0.25,
      0.26,
      0.44,
      "#e5d7b4",
      "#e7d8b7",
      "#c4b79b",
    );
    cyl(
      0.455,
      0.45,
      z + 1.08,
      0.232,
      0,
      0.32,
      ["#79968d", "#89a293", "#749187", "#98ac96"],
      4,
    );
    const xx = X(0.46, 0.59),
      yy = Y(0.46, 0.59, z + 0.91);
    c.fillStyle = "#fcf2d1";
    c.beginPath();
    c.arc(xx, yy, s * 0.068, 0, T);
    c.fill();
    c.strokeStyle = "#6a7466";
    c.lineWidth = s * 0.014;
    c.beginPath();
    c.moveTo(xx, yy - s * 0.046);
    c.lineTo(xx, yy);
    c.lineTo(xx + s * 0.034, yy + s * 0.016);
    c.stroke();
  }
  function lighthouse(z) {
    cyl(0.5, 0.5, z, 0.34, 0.28, 0.13, [
      "#c6c4ac",
      "#ded6b9",
      "#b0b9a7",
      "#cfd0b4",
    ]);
    const colors = [
      ["#e3dcc2", "#f8edd2", "#c7cebc", "#e3e4c9", "#f3e7c9"],
      ["#c67559", "#dc8868", "#ab6557", "#c1775e", "#df9270"],
    ];
    for (let i = 0; i < 5; i++)
      cyl(
        0.5,
        0.5,
        z + 0.13 + i * 0.219,
        0.206 - i * 0.013,
        0.193 - i * 0.013,
        0.222,
        colors[i % 2],
        10,
      );
    cyl(0.5, 0.5, z + 1.226, 0.224, 0.224, 0.065, [
      "#657d77",
      "#536c68",
      "#84948a",
      "#6f857b",
    ]);
    cyl(0.5, 0.5, z + 1.29, 0.126, 0.125, 0.24, [
      "#c9d7bd",
      "#f9dca0",
      "#9dbeb4",
      "#e9d9b0",
    ]);
    for (let i = 0; i < 8; i++) {
      const a = (i * T) / 8;
      line(
        [
          [0.5 + Math.cos(a) * 0.195, 0.5 + Math.sin(a) * 0.195, z + 1.29],
          [0.5 + Math.cos(a) * 0.195, 0.5 + Math.sin(a) * 0.195, z + 1.39],
        ],
        "#637970",
        0.017,
      );
    }
    cyl(0.5, 0.5, z + 1.52, 0.188, 0, 0.155, colors[1], 8);
    line(
      [
        [0.5, 0.5, z + 1.67],
        [0.5, 0.5, z + 1.77],
      ],
      "#767e6e",
      0.02,
    );
    box(
      0.455,
      0.695,
      z + 0.13,
      0.095,
      0.021,
      0.22,
      "#9b9d88",
      "#647c77",
      "#627265",
    );
  }
  function pier(v) {
    if (v === 4) {
      for (const x of [0.03, 0.88])
        for (const y of [0.23, 0.72])
          box(x, y, 0, 0.075, 0.075, 0.23, "#a39373", "#937e63", "#796e5b");
      box(-0.19, 0.18, 0.18, 1.2, 0.66, 0.065, "#c29e78", "#a58a6a", "#917c61");
      for (let j = 0; j < 9; j++)
        quad(
          -0.17 + j * 0.132,
          0.19,
          0.247,
          0.106,
          0.635,
          j % 3 ? "#cbae87" : "#d4b890",
        );
      return;
    }
    for (const x of [0.22, 0.7])
      for (const y of [0.05, 0.87])
        box(x, y, 0, 0.075, 0.08, 0.23, "#a39373", "#937e63", "#796e5b");
    box(
      0.18,
      -0.015,
      0.18,
      0.66,
      1.025,
      0.065,
      "#c29e78",
      "#a58a6a",
      "#917c61",
    );
    for (let j = 0; j < 8; j++)
      quad(0.19, j * 0.125, 0.247, 0.644, 0.1, j % 3 ? "#cbae87" : "#d5b890");
    for (const y of [0.05, 0.87])
      box(0.75, y, 0.242, 0.073, 0.08, 0.104, "#ddd0ab", "#b7a181", "#9e8b70");
    if (v === 2) {
      box(0.27, 0.39, 0.245, 0.23, 0.21, 0.19, "#c39967", "#b18c5f", "#9b7955");
      line(
        [
          [0.28, 0.5, 0.44],
          [0.49, 0.5, 0.44],
        ],
        "#9d7a54",
        0.024,
      );
    }
  }
  function decor(t, z, v) {
    switch (t) {
      case "house":
        house(z, v);
        break;
      case "office":
      case "apartment":
        tower(z, v, t);
        break;
      case "shop":
        shop(z, v);
        break;
      case "factory":
        factory(z, v);
        break;
      case "park":
        park(z, v);
        break;
      case "power":
        power(z, v);
        break;
      case "hall":
        hall(z);
        break;
      case "lighthouse":
        lighthouse(z);
        break;
      case "pier":
        pier(v);
        break;
      case "forest": {
        const num = 2 + (v % 3 === 0 ? 1 : 0),
          pts = [
            [0.27, 0.25],
            [0.7, 0.53],
            [0.3, 0.8],
          ];
        for (let i = 0; i < num; i++) {
          const a = v + i * 7,
            k = a % 6 < 2 ? 1 : 0;
          tree(pts[i][0], pts[i][1], z, 0.65 + (a % 9) * 0.055, a, k);
        }
        break;
      }
    }
  }
  function road(z, x, y, links, icon = false) {
    const ns = icon
      ? [true, false, true, false]
      : [
          [1, 0],
          [0, 1],
          [-1, 0],
          [0, -1],
        ].map(
          ([a, b]) => City.state.tiles[City.key(x + a, y + b)]?.t === "road",
        );
    quad(-0.004, -0.004, z, 1.008, 1.008, "#c6c6ae");
    quad(0.12, 0.12, z, 0.76, 0.76, "#828e8b");
    if (ns[0]) quad(0.51, 0.12, z, 0.495, 0.76, "#828e8b");
    if (ns[2]) quad(-0.005, 0.12, z, 0.495, 0.76, "#828e8b");
    if (ns[1]) quad(0.12, 0.51, z, 0.76, 0.495, "#828e8b");
    if (ns[3]) quad(0.12, -0.005, z, 0.76, 0.495, "#828e8b");
    const horiz = ns[0] && ns[2],
      vert = ns[1] && ns[3],
      count = ns.filter(Boolean).length;
    if (count <= 2) {
      if (horiz || (!vert && (ns[0] || ns[2])))
        quad(0.28, 0.489, z, 0.4, 0.024, "#e1d9ad");
      if (vert || (!horiz && (ns[1] || ns[3])))
        quad(0.489, 0.28, z, 0.024, 0.4, "#e1d9ad");
    }
    if (count >= 3)
      for (let i = 0; i < 5; i++) {
        const a = 0.23 + i * 0.12;
        if (ns[0]) quad(0.86, a, z, 0.105, 0.057, "#dedfc9");
        if (ns[2]) quad(0.034, a, z, 0.105, 0.057, "#dedfc9");
        if (ns[1]) quad(a, 0.86, z, 0.057, 0.105, "#dedfc9");
        if (ns[3]) quad(a, 0.034, z, 0.057, 0.105, "#dedfc9");
      }
  }
  function boat(z, v, sail = false) {
    const points = [
      [0.14, 0.24],
      [0.38, 0.07],
      [0.65, 0.12],
      [0.75, 0.34],
      [0.69, 0.78],
      [0.43, 1.02],
      [0.2, 0.79],
    ];
    const p = points.map(([x, y]) => [x, y, z + 0.09]),
      b = points.map(([x, y]) => [
        0.45 + (x - 0.45) * 0.79,
        0.5 + (y - 0.5) * 0.89,
        z,
      ]);
    poly([...p, ...b.reverse()], v % 2 ? "#8d6750" : "#597e88");
    poly(p, v % 2 ? "#a77153" : "#628997");
    const inner = points.map(([x, y]) => [
      0.45 + (x - 0.45) * 0.77,
      0.5 + (y - 0.5) * 0.83,
      z + 0.092,
    ]);
    poly(inner, "#d5b68b");
    if (sail) {
      line(
        [
          [0.44, 0.46, z + 0.095],
          [0.44, 0.46, z + 1.04],
        ],
        "#8a826e",
        0.024,
      );
      poly(
        [
          [0.44, 0.46, z + 1.03],
          [0.44, 0.46, z + 0.26],
          [0.44, 0.99, z + 0.21],
        ],
        "#fff1cc",
      );
      poly(
        [
          [0.44, 0.46, z + 0.96],
          [0.44, 0.15, z + 0.24],
          [0.44, 0.44, z + 0.25],
        ],
        v % 2 ? "#d68b6f" : "#e5c7a0",
      );
    } else {
      box(
        0.29,
        0.25,
        z + 0.09,
        0.31,
        0.35,
        0.18,
        "#eadcc0",
        "#e2d5b5",
        "#c6c5ac",
      );
      winR(0.603, 0.31, z + 0.17, 0.18, 0.06);
      quad(0.25, 0.2, z + 0.28, 0.39, 0.42, v % 3 ? "#eee3c7" : "#bd795d");
    }
  }
  function car(x, y, z, vertical, v) {
    const w = vertical ? 0.132 : 0.282,
      d = vertical ? 0.282 : 0.132,
      colors = ["#d68767", "#e5c887", "#e7e1c7", "#80a9a2", "#9eabc0"],
      color = colors[v % 5];
    box(
      x + 0.008,
      y + 0.004,
      z,
      w - 0.014,
      d - 0.008,
      0.044,
      "#657677",
      "#687570",
      "#536767",
    );
    box(
      x,
      y,
      z + 0.035,
      w,
      d,
      0.065,
      color,
      tint(color, -10),
      tint(color, -24),
    );
    box(
      x + w * 0.2,
      y + d * 0.16,
      z + 0.1,
      w * 0.54,
      d * 0.68,
      0.044,
      "#c0d2c9",
      "#8da9a9",
      "#789795",
    );
    quad(
      x + w * 0.27,
      y + d * 0.18,
      z + 0.146,
      w * 0.34,
      d * 0.64,
      tint(color, 7),
    );
  }
  function street(z, v) {
    const x = 0.075,
      y = 0.88;
    if (v % 3 !== 0) {
      box(
        x - 0.025,
        y - 0.025,
        z,
        0.065,
        0.065,
        0.047,
        "#b3b3a0",
        "#9ba793",
        "#8e9c8b",
      );
      line(
        [
          [x, y, z + 0.02],
          [x, y, z + 0.39],
          [x + 0.065, y, z + 0.43],
          [x + 0.13, y, z + 0.43],
        ],
        "#687c75",
        0.024,
      );
      box(
        x + 0.09,
        y - 0.022,
        z + 0.407,
        0.095,
        0.054,
        0.029,
        "#75877a",
        "#ded4a8",
        "#829083",
      );
    }
    if (v % 2 === 0)
      for (let i = 0; i < 1 + (v % 3); i++) {
        const u = 0.26 + i * 0.23,
          b = 0.94,
          cc = ["#d98865", "#699b9d", "#dfb875", "#8199aa"][v % 4];
        box(u, b, z, 0.036, 0.034, 0.075, "#727f76", "#586e68", "#506463");
        box(
          u - 0.007,
          b - 0.004,
          z + 0.061,
          0.052,
          0.044,
          0.07,
          cc,
          cc,
          tint(cc, -16),
        );
        box(
          u + 0.001,
          b,
          z + 0.13,
          0.037,
          0.038,
          0.047,
          "#dabb95",
          "#c9a784",
          "#b79b7b",
        );
      }
  }
  function rock(x, y, z, k) {
    cyl(
      x,
      y,
      z,
      k,
      k * 0.5,
      k * 0.57,
      ["#aeb7a2", "#c7c8ad", "#a7b29e", "#bac1a9", "#d3cfb2"],
      6,
    );
  }
  function toolIcon(canvas, id) {
    const g = canvas.getContext("2d"),
      w = canvas.width,
      h = canvas.height;
    g.clearRect(0, 0, w, h);
    if (id === "select") {
      g.save();
      g.scale(w / 100, h / 80);
      g.fillStyle = "#606f60";
      g.beginPath();
      g.moveTo(35, 12);
      g.lineTo(68, 43);
      g.lineTo(52, 44);
      g.lineTo(58, 60);
      g.lineTo(48, 65);
      g.lineTo(41, 49);
      g.lineTo(32, 60);
      g.closePath();
      g.fill();
      g.strokeStyle = "#f7f2df";
      g.lineWidth = 2.6;
      g.stroke();
      g.restore();
      return;
    }
    set(g, w * 0.36, w * 0.5, h * 0.25);
    if (id === "power") {
      set(g, w * 0.275, w * 0.5, h * 0.7);
      power(0, 3);
      return;
    }
    if (id === "remove") {
      set(g, w * 0.49, w * 0.45, h * 0.24);
      box(0.05, 0.22, 0.02, 0.71, 0.43, 0.13, "#586764", "#65736b", "#4b5957");
      box(0.04, 0.21, 0.13, 0.61, 0.43, 0.18, "#e3b458", "#c3974e", "#ae8146");
      box(0.1, 0.23, 0.29, 0.27, 0.33, 0.2, "#bac4a8", "#809d94", "#6b8c89");
      box(
        0.07,
        0.205,
        0.49,
        0.33,
        0.39,
        0.058,
        "#e7bf6b",
        "#c69b50",
        "#bb904a",
      );
      box(
        0.72,
        0.11,
        0.035,
        0.085,
        0.66,
        0.26,
        "#c7c3a5",
        "#acae97",
        "#899587",
      );
      return;
    }
    if (
      id === "forest" ||
      id === "grass" ||
      id === "beach" ||
      id === "rock" ||
      id === "water"
    ) {
      box(
        0.05,
        0.05,
        0,
        0.9,
        0.9,
        0.1,
        id === "water" ? "#7dc4c3" : id === "beach" ? "#dfcda5" : "#a9bf7f",
        "#a5a47b",
        "#8e9b76",
      );
      if (id === "forest") tree(0.49, 0.55, 0.1, 0.85, 2, 0);
      return;
    }
    if (id === "road") {
      box(0.01, 0.01, 0, 0.99, 0.99, 0.1, "#aab5a1", "#a4a58e", "#7f8b7d");
      road(0.1, 0, 0, null, true);
      return;
    }
    if (id === "house" || id === "shop" || id === "factory") {
      set(g, w * 0.45, w * 0.5, h * 0.34);
      decor(id, 0, id === "house" ? 0 : id === "shop" ? 1 : 2);
      return;
    }
    if (id === "park") {
      set(g, w * 0.38, w * 0.51, h * 0.3);
      box(0.02, 0.02, 0, 0.94, 0.92, 0.075, "#a8be7c", "#9eaa78", "#86996c");
      park(0.075, 1);
      return;
    }
    set(g, w * 0.28, w * 0.5, h * 0.52);
    decor(id, 0, 3);
  }
  return {
    set,
    poly,
    line,
    quad,
    box,
    decor,
    road,
    street,
    car,
    boat,
    tree,
    rock,
    patch,
    lawnShadow,
    toolIcon,
    hash,
    tint,
    X,
    Y,
    H,
    V,
  };
})();
