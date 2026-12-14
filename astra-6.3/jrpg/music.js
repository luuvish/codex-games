// A small original score. The audio clock schedules notes independently of frame rate.
const music = (() => {
  let ctx,
    bus,
    beat = 0,
    when = 0,
    enabled = true;
  try {
    enabled = localStorage.getItem('starbell.mute') !== 'yes';
  } catch {}
  function note(key, start, length, volume, wave = 'sine', glide = 0) {
    if (!ctx || !enabled) return;
    const oscillator = ctx.createOscillator(),
      envelope = ctx.createGain();
    oscillator.type = wave;
    const hz = 440 * 2 ** ((key - 69) / 12);
    oscillator.frequency.setValueAtTime(hz, start);
    if (glide) oscillator.frequency.exponentialRampToValueAtTime(hz * glide, start + length);
    const attack = Math.min(0.048, length * 0.12);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(volume, start + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(envelope).connect(bus);
    oscillator.start(start);
    oscillator.stop(start + length + 0.01);
  }
  const chords = [
    [50, 57, 62, 65, 69],
    [46, 53, 58, 62, 65],
    [53, 60, 65, 69, 72],
    [48, 55, 60, 64, 67],
    [43, 50, 58, 62, 65],
    [46, 53, 57, 62, 65],
    [48, 55, 60, 64, 67],
    [45, 52, 57, 61, 64],
  ];
  const melody = [
    77, 0, 76, 0, 74, 69, 0, 72, 74, 0, 70, 0, 0, 0, 69, 72, 77, 0, 81, 0, 79, 0, 77, 76, 72, 0, 0, 0, 0, 0,
    0, 0, 70, 0, 74, 0, 77, 0, 76, 74, 69, 0, 0, 0, 65, 0, 69, 0, 67, 0, 72, 0, 76, 0, 74, 72, 69, 0, 73, 0,
    76, 0, 0, 0,
  ];
  function schedule() {
    if (!enabled || document.hidden || ctx.state !== 'running') return;
    if (when < ctx.currentTime) when = ctx.currentTime + 0.04;
    while (when < ctx.currentTime + 0.2) {
      const j = beat % 8,
        ch = chords[Math.floor(beat / 8) % 8],
        fast = !!battle;
      if (!j) {
        note(ch[0] - 12, when, 3, 0.09);
        note(ch[3], when, 2.3, 0.034);
      }
      note(ch[[1, 2, 3, 2, 4, 3, 2, 3][j]], when, fast ? 0.49 : 1.55, 0.043, 'triangle');
      const lead = melody[beat % 64];
      if (lead) {
        note(lead, when, 1.7, 0.05);
        note(lead + 12, when + 0.035, 0.85, 0.009);
      }
      if (fast && j % 2 === 0) {
        note(42, when, 0.21, 0.17, 'sine', 0.32);
        note(ch[0], when, 0.27, 0.09, 'triangle');
      }
      when += fast ? 0.174 : state.area === 2 ? 0.43 : 0.328;
      beat++;
    }
  }
  function start() {
    if (!enabled || !window.AudioContext) return;
    if (!ctx) {
      ctx = new AudioContext();
      bus = ctx.createGain();
      bus.gain.value = 0.52;
      bus.connect(ctx.destination);
      setInterval(schedule, 90);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }
  function play(id) {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;
    const series = {
      heal: [67, 74, 79],
      loot: [76, 79, 84],
      win: [62, 65, 69, 74, 77, 81, 86],
      travel: [62, 69, 77],
      boost: [74, 81, 86],
      break: [81, 88, 93, 100],
      bell: [74, 86, 93, 98],
      lose: [50, 49, 45],
      ice: [93, 89, 86],
      bolt: [54, 80, 45],
    };
    if (series[id]) {
      series[id].forEach((n, i) =>
        note(n, now + i * (id === 'bell' ? 0.32 : 0.072), id === 'bell' ? 5 : 1, 0.105)
      );
    } else if (id === 'step') note(46, now, 0.075, 0.042, 'triangle', 0.62);
    else if (id === 'page') note(81, now, 0.09, 0.052);
    else if (id === 'guard') note(77, now, 0.24, 0.16, 'triangle', 0.72);
    else {
      note(61, now, 0.28, 0.25, 'triangle', 0.16);
      note(46, now, 0.32, 0.19, 'sine', 0.24);
      note(92, now, 0.09, 0.058, 'triangle', 0.13);
    }
  }
  function toggle() {
    enabled = !enabled;
    try {
      localStorage.setItem('starbell.mute', enabled ? 'no' : 'yes');
    } catch {}
    if (enabled) start();
    if (bus) bus.gain.setTargetAtTime(enabled ? 0.52 : 0, ctx.currentTime, 0.03);
    play('page');
  }
  return {
    get enabled() {
      return enabled;
    },
    start,
    play,
    toggle,
  };
})();
