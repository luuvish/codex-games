"use strict";
(() => {
  const $ = (id) => document.getElementById(id),
    nf = new Intl.NumberFormat("ko-KR");
  const paths = {
    pin: '<path d="M18.5 10c0 5-6.5 10.2-6.5 10.2S5.5 15 5.5 10a6.5 6.5 0 1 1 13 0Z"/><circle cx="12" cy="10" r="2.2"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    flag: '<path d="M5 21V4m1 1c4-4 7 3 12-1v10c-5 4-8-3-12 0"/>',
    coins:
      '<ellipse cx="10" cy="6.4" rx="6.3" ry="2.8"/><path d="M3.7 6.4v4c0 1.6 2.8 2.9 6.3 2.9 1 0 2-.1 2.9-.3m-9.2-3v4c0 1.5 2.6 2.7 5.8 2.8"/><ellipse cx="15.5" cy="13" rx="5.3" ry="2.5"/><path d="M10.2 13v4.1c0 1.4 2.4 2.6 5.3 2.6s5.3-1.2 5.3-2.6V13"/>',
    people:
      '<circle cx="10" cy="8" r="3"/><path d="M3.6 19v-1.4a6.4 6.4 0 0 1 12.8 0V19Zm12-14a3 3 0 0 1 .3 5.8m2.1 2.2a5.5 5.5 0 0 1 2.5 4.6V19"/>',
    smile:
      '<circle cx="12" cy="12" r="8.2"/><path d="M8.2 14.2a4.1 4.1 0 0 0 7.6 0"/><path d="M9 9h.1m5.8 0h.1" stroke-width="2.8"/>',
    soundoff: '<path d="M4 9h4l4.8-4v14L8 15H4Zm12 1 5 5m0-5-5 5"/>',
    soundon:
      '<path d="M3 9h4l5-4v14l-5-4H3Zm12-1.2a6 6 0 0 1 0 8.4m2.6-11a9.6 9.6 0 0 1 0 13.7"/>',
    help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9a2.6 2.6 0 1 1 4.6 1.6c-1 1.2-2.2 1.2-2.2 3"/><path d="M12 16.6h.01" stroke-width="2.6"/>',
    sun: '<circle cx="12" cy="12" r="4" fill="#edc66c" stroke="#c39043"/><path d="M12 1.6v2.1m0 16.6v2.1M1.6 12h2.1m16.6 0h2.1M4.7 4.7l1.5 1.5m11.6 11.6 1.5 1.5m0-14.6-1.5 1.5M6.2 17.8l-1.5 1.5"/>',
    pause: '<path d="M7.8 5.6v12.8m8.4-12.8v12.8" stroke-width="3.7"/>',
    play: '<path d="m7.5 4.6 11.2 7.4-11.2 7.4Z" fill="currentColor" stroke="none"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    target:
      '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="1.8"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    city: '<path d="M3 20h18M5 20V8l7-4v16m1-10h6v10M8 10v1m0 3v1m8-2v1"/>',
    mouse:
      '<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 5v4"/>',
  };
  const svg = (k) =>
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">' +
    paths[k] +
    "</svg>";
  document
    .querySelectorAll("[data-icon]")
    .forEach((el) => (el.innerHTML = svg(el.dataset.icon)));
  let active = "select",
    noticeTimer,
    toolHover = null,
    ac = null,
    lastSaved = true;
  function beep(good = true) {
    if (!City.state.sound) return;
    try {
      ac ??= new (window.AudioContext || window.webkitAudioContext)();
      ac.resume().catch(() => {});
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(good ? 535 : 222, ac.currentTime);
      o.frequency.exponentialRampToValueAtTime(
        good ? 720 : 175,
        ac.currentTime + 0.09,
      );
      g.gain.setValueAtTime(0.055, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.14);
      o.connect(g);
      g.connect(ac.destination);
      o.start();
      o.stop(ac.currentTime + 0.15);
    } catch {}
  }
  function notify(msg) {
    clearTimeout(noticeTimer);
    $("notice").textContent = msg;
    $("notice").hidden = false;
    noticeTimer = setTimeout(() => ($("notice").hidden = true), 2800);
  }
  function toolhint() {
    const id = toolHover || active,
      opt = City.tools.find((t) => t.id === id);
    $("toolHint").hidden = id === "select" && !toolHover;
    if (!$("toolHint").hidden)
      $("toolHint").textContent =
        opt.label +
        (opt.price ? " · ₩" + nf.format(opt.price) : "") +
        "  ·  " +
        opt.tip;
  }
  function closeInspect() {
    $("inspect").hidden = true;
    MapView.select(null);
  }
  function select(id) {
    active = id;
    MapView.setTool(id);
    closeInspect();
    document.querySelectorAll(".tool").forEach((b) => {
      const on = b.dataset.type === id;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on);
    });
    toolhint();
  }
  City.tools.forEach((opt, index) => {
    if (index === 1 || index === 7) {
      const sep = document.createElement("span");
      sep.className = "tool-sep";
      sep.setAttribute("aria-hidden", "true");
      $("dock").append(sep);
    }
    const b = document.createElement("button");
    b.className = "tool";
    b.dataset.type = opt.id;
    b.setAttribute(
      "aria-label",
      opt.label +
        (opt.price ? " " + nf.format(opt.price) + "원" : "") +
        ", 단축키 " +
        (index + 1),
    );
    const icon = document.createElement("canvas");
    icon.width = 120;
    icon.height = 94;
    icon.setAttribute("aria-hidden", "true");
    Art.toolIcon(icon, opt.id);
    b.append(icon);
    const label = document.createElement("span");
    label.textContent = opt.label;
    b.append(label);
    b.addEventListener("click", () => {
      toolHover = null;
      select(opt.id);
      beep();
    });
    b.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") {
        toolHover = opt.id;
        toolhint();
      }
    });
    b.addEventListener("pointerleave", () => {
      toolHover = null;
      toolhint();
    });
    $("dock").append(b);
  });
  function citycard() {
    const m = City.metrics,
      fmt = (n) => nf.format(n);
    const rows = [
      [
        "월간 수지",
        (m.income >= 0 ? "+" : "−") + "₩" + fmt(Math.abs(m.income)),
      ],
      ["주거 정원", fmt(m.housing) + "명"],
      ["일자리", fmt(m.jobs) + "개"],
      ["전력 사용", m.load + " / " + m.supply],
      ["연결된 공원", m.parks + "곳"],
    ];
    $("cityDetails").replaceChildren();
    for (const [label, value] of rows) {
      const dt = document.createElement("dt"),
        dd = document.createElement("dd");
      dt.textContent = label;
      dd.textContent = value;
      $("cityDetails").append(dt, dd);
    }
    $("saveInfo").textContent = lastSaved
      ? "이 브라우저에 자동 저장됨"
      : "이 브라우저에서 저장할 수 없습니다.";
  }
  function sync() {
    const st = City.state,
      m = City.metrics;
    $("money").textContent = "₩" + nf.format(st.money);
    $("pop").textContent = nf.format(st.pop);
    $("happy").textContent = m.happiness + "%";
    $("date").textContent =
      Math.floor(st.month / 12) + 1 + "년 " + ((st.month % 12) + 1) + "월";
    $("pause").innerHTML = "<i>" + svg(st.paused ? "play" : "pause") + "</i>";
    $("pause").setAttribute(
      "aria-label",
      st.paused ? "시간 재개" : "일시 정지",
    );
    $("pause").title = (st.paused ? "시간 재개" : "일시 정지") + " (Space)";
    $("speed").textContent = st.speed + "×";
    const goal = City.missions[st.mission];
    $("missionTitle").textContent = goal ? goal.title : "번영하는 보람항";
    $("missionText").textContent = goal ? goal.text : "모든 도시 과제 완료";
    $("missionCount").textContent = goal
      ? nf.format(Math.min(goal.value(st), goal.goal)) +
        " / " +
        nf.format(goal.goal) +
        goal.unit
      : "✓";
    $("progressFill").style.width =
      (goal ? Math.min(100, (goal.value(st) * 100) / goal.goal) : 100) + "%";
    $("sound").innerHTML =
      "<i>" + svg(st.sound ? "soundon" : "soundoff") + "</i>";
    $("sound").setAttribute(
      "aria-label",
      st.sound ? "효과음 끄기" : "효과음 켜기",
    );
    $("sound").title = $("sound").getAttribute("aria-label");
    citycard();
  }
  function persist() {
    lastSaved = City.save();
    sync();
  }
  function inspect(pos) {
    const a = City.info(pos.x, pos.y),
      info = City.definitions[a.t] || City.definitions.grass;
    $("parcel").textContent = "보람항 · " + pos.x + ", " + pos.y;
    $("inspectTitle").textContent = info[0];
    let detail = info[1];
    if (
      [
        "house",
        "shop",
        "apartment",
        "factory",
        "power",
        "office",
        "park",
      ].includes(a.t)
    )
      detail +=
        " " +
        (City.metrics.connected(pos.x, pos.y)
          ? "시청 도로망에 연결되어 있습니다."
          : "운영하려면 옆 칸에 시청으로 이어지는 도로가 필요합니다.");
    if (a.t === "road")
      detail +=
        " " +
        (City.metrics.links.has(City.key(pos.x, pos.y))
          ? "시청 도로망과 연결되어 있습니다."
          : "시청으로 이어지는 도로와 연결해 주세요.");
    $("inspectText").textContent = detail;
    Art.toolIcon($("inspectIcon"), a.t);
    $("inspect").hidden = false;
    MapView.select(pos);
  }
  MapView.onInput((pos) => {
    setCity(false);
    if (active === "select") {
      inspect(pos);
      return;
    }
    const res = City.change(active, pos.x, pos.y);
    beep(!res.error);
    if (res.error) {
      notify(res.error);
      return;
    }
    const won = City.rewards();
    persist();
    MapView.invalidate();
    notify(
      won.length
        ? "도시 과제 달성! 보상 ₩" + nf.format(won.reduce((a, b) => a + b, 0))
        : res.message +
            (res.disconnected ? " · 시청과 이어진 도로가 필요해요." : ""),
    );
  });
  function setCity(open) {
    $("cityCard").hidden = !open;
    $("cityButton").setAttribute("aria-expanded", open);
    if (open) citycard();
  }
  $("cityButton").onclick = () => setCity($("cityCard").hidden);
  document.addEventListener("pointerdown", (e) => {
    if (!e.target.closest(".citywrap")) setCity(false);
  });
  $("missionToggle").onclick = () => {
    const closed = $("missionBody").hidden;
    $("missionBody").hidden = !closed;
    $("missionToggle").setAttribute("aria-expanded", closed);
  };
  $("pause").onclick = () => {
    City.state.paused = !City.state.paused;
    persist();
  };
  $("speed").onclick = () => {
    City.state.speed = { 1: 2, 2: 4, 4: 1 }[City.state.speed] || 1;
    persist();
  };
  $("sound").onclick = () => {
    City.state.sound = !City.state.sound;
    beep();
    persist();
  };
  $("closeInspect").onclick = closeInspect;
  $("zoomin").onclick = () => MapView.zoomBy(1.2);
  $("zoomout").onclick = () => MapView.zoomBy(1 / 1.2);
  $("recenter").onclick = () => {
    MapView.recenter();
    closeInspect();
  };
  function modal(title, body) {
    setCity(false);
    $("dialogTitle").textContent = title;
    $("dialogBody").innerHTML = body;
    $("dialog").showModal();
  }
  $("closeDialog").onclick = () => $("dialog").close();
  $("dialog").addEventListener("click", (e) => {
    if (e.target === $("dialog")) {
      const r = $("dialog").getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        $("dialog").close();
    }
  });
  $("help").onclick = () => {
    modal(
      "보람항 운영 안내",
      "<p><b>도구를 고르고 땅을 누르세요.</b> 주택은 주민을, 상점과 공장은 일자리를 늘립니다. 건물 옆 도로를 시청의 도로망까지 연결하면 운영을 시작합니다.</p><p>풍력 발전기는 건물 36곳에 전력을 공급합니다. 공원이 많고 전력과 일자리가 충분하면 주민의 행복도가 오릅니다.</p><p>30초가 지나면 한 달이 흐르고 세금과 유지비가 정산됩니다. 보람항 이름을 누르면 월간 수지와 전력 사용량을 볼 수 있습니다.</p><p><kbd>1–8</kbd> 도구 선택　<kbd>Space</kbd> 일시 정지<br><kbd>방향키</kbd> 지도 칸 이동　<kbd>Enter</kbd> 도구 사용</p>",
    );
  };
  $("restart").onclick = () => {
    modal(
      "새 도시를 시작할까요?",
      "<p>현재 보람항의 건물, 자금, 과제 진행 상황이 초기화됩니다.</p><div class='dialogbuttons'><button id='cancelReset'>취소</button><button class='primary' id='confirmReset'>새로 시작</button></div>",
    );
    $("cancelReset").onclick = () => $("dialog").close();
    $("confirmReset").onclick = () => {
      City.reset();
      elapsed = 0;
      select("select");
      MapView.recenter();
      persist();
      $("dialog").close();
      notify("새로운 보람항을 시작합니다.");
    };
  };
  document.addEventListener("keydown", (e) => {
    if ($("dialog").open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape") {
      closeInspect();
      setCity(false);
      select("select");
      return;
    }
    if (/^[1-8]$/.test(e.key)) {
      toolHover = null;
      select(City.tools[+e.key - 1].id);
      return;
    }
    if (e.code === "Space" && e.target.tagName !== "BUTTON") {
      e.preventDefault();
      $("pause").click();
    }
    if (e.key === "+" || e.key === "=") MapView.zoomBy(1.2);
    if (e.key === "-") MapView.zoomBy(1 / 1.2);
  });
  let elapsed = 0,
    previous = performance.now();
  setInterval(() => {
    const now = performance.now(),
      dt = Math.min(1, (now - previous) / 1000);
    previous = now;
    if (document.hidden || City.state.paused || $("dialog").open) return;
    elapsed += dt * City.state.speed;
    if (elapsed < 30) return;
    elapsed -= 30;
    const won = City.step();
    if (won.length)
      notify(
        "도시 과제 달성! 보상 ₩" + nf.format(won.reduce((a, b) => a + b, 0)),
      );
    persist();
  }, 250);
  select("select");
  persist();
})();
