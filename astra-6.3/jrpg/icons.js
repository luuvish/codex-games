// Line icons shared by the field controls and combat commands.
const symbols = {
  map: '<path d="m2 5 6-3 8 3 6-3v17l-6 3-8-3-6 3zm6-3v17m8 3V5"/>',
  bag: '<path d="M9 5V3q3-2 6 0v2M5 12H3q-1 0-1 2v5q0 1 1 1h2m14-8h2q1 0 1 2v5q0 1-1 1h-2M5 9q0-4 5-4h4q5 0 5 4v11q0 2-2 2H7q-2 0-2-2zM5 9q7 6 14 0"/><rect x="10.5" y="11.5" width="3" height="4" rx=".5" fill="currentColor"/>',
  menu: '<path d="M3 5.5h18M3 12h18M3 18.5h18" stroke-width="2"/>',
  audio: '<path d="M11 4 5 9H2v6h3l6 5zm4 5a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12"/>',
  muted: '<path d="M11 4 5 9H2v6h3l6 5zm5 5 6 6m0-6-6 6"/>',
  cross: '<path d="m5 5 14 14M19 5 5 19"/>',
  coin: '<circle cx="12" cy="12" r="10" fill="#bf7621" stroke="#ffd161"/><circle cx="12" cy="12" r="7" stroke="#ffe28c"/><path d="m12 7 3 5-3 5-3-5Z" fill="#ffda67" stroke="#ffdf83"/>',
  diamond: '<path d="M12 1 22 12 12 23 2 12Z"/><path d="m12 6 4 6-4 6-4-6Z" fill="currentColor"/>',
  right: '<path d="m5 4 7 8-7 8m8-16 7 8-7 8" stroke-width="2.4"/>',
  star: '<path d="M12 0q1 11 12 12-11 1-12 12Q11 13 0 12 11 11 12 0" fill="currentColor" stroke="none"/>',
  sword: '<path d="M9 12 19 2h3v4L12 16M5 11l8 8m-5-2-5 5-1-1 5-5m4-2 6-6"/>',
  double: '<path d="M4 12 14 2h3v4L7 16m-5-5 6 6m-3-3-3 4m10-3 8-8h2v3l-8 8m-4-4 6 6m-4-3-4 5"/>',
  fire: '<path d="M11 2c1 7-7 9-7 13a8 8 0 0 0 16 0c0-3-2-6-4-8l-1 4q0-6-4-9Z"/><path d="M12 13q-7 7 0 9 6-2 0-9Z" fill="currentColor"/>',
  ice: '<path d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4m12 14-1-4 4-1M3 14l4 1-1 4M18 5l-1 4 4 1"/>',
  bolt: '<path d="M14 1 4 13h7l-2 10 11-13h-8Z" fill="currentColor"/>',
  heal: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z"/>',
  guard: '<path d="M12 2 3 5l1 8q0 4 8 9 8-5 8-9l1-8zM12 5v13"/>',
  potion: '<path d="M8 2h8v3H8zm1 3v4a7 7 0 1 0 6 0V5M6 15q3-2 6 0t6 0"/>',
  moon: '<path d="M20 16A9 9 0 0 1 9 3a10 10 0 1 0 11 13Z"/>',
  save: '<path d="M3 3h15l3 3v15H3ZM7 3v6h9V3M7 21v-7h10v7"/>',
  book: '<path d="M2 4q5-2 10 1 5-3 10-1v16q-5-2-10 1-5-3-10-1zm10 1v16"/>',
  repeat: '<path d="M4 10a8 8 0 1 1 2 8M4 4v6h6"/>',
  speed: '<path d="m3 5 9 7-9 7zm10 0 9 7-9 7z"/>',
  fullscreen: '<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
  back: '<path d="M5 12h15M11 5l-7 7 7 7"/>',
  flag: '<path d="M5 22V3c5-4 10 4 15 0v10c-5 4-10-4-15 0"/>',
};
function icon(id) {
  return (
    '<svg class="icon ' +
    id +
    '" viewBox="0 0 24 24" stroke-linejoin="round" stroke-linecap="round" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">' +
    symbols[id] +
    '</svg>'
  );
}
