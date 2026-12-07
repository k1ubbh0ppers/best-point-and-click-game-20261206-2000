// Every tuning number, colour and layout rect in one place. The scene is a fixed
// 1280x720 logical field; the renderer scales it to the window, so no rule below
// depends on the screen size. The field is split into three bands: the painted
// room (0..560), the dialogue bar (560..640) and the satchel strip (640..720).

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** The scene's vertical bands, in field pixels. */
export const BANDS = {
  sceneHeight: 560,
  dialogueY: 560,
  dialogueHeight: 80,
  satchelY: 640,
  satchelHeight: 80,
};

/** The four things the mouse can use, as hit rectangles in field pixels. */
export const HOTSPOTS = {
  lamp: { x: 712, y: 96, width: 246, height: 384, label: 'The Great Lamp' },
  drum: { x: 424, y: 410, width: 142, height: 136, label: 'Oil Drum' },
  chest: { x: 1072, y: 420, width: 156, height: 130, label: 'Sea Chest' },
  cat: { x: 948, y: 506, width: 124, height: 54, label: 'Pip the Cat' },
};

/** The satchel strip: where the inventory slots sit (56 px leaves room for names). */
export const SATCHEL = { x: 210, y: 644, slot: 56, gap: 14 };

/** How many raindrops the window shows, and how fast lightning repeats. */
export const RAIN = { drops: 90, flashPeriod: 9, flashLength: 0.15 };

export const PALETTE = {
  backdrop: '#070d16',
  wallTop: '#1d3a4f',
  wallBottom: '#122636',
  floor: '#4a3421',
  floorLine: '#3a2818',
  windowNight: '#0a1a2c',
  sea: '#0e2a3f',
  rain: '#8fb4d4',
  brass: '#c9a227',
  brassDark: '#8a6d1c',
  lampGlassDark: '#1c2f45',
  lampGlow: '#ffb347',
  lampCore: '#fff3c4',
  drum: '#7a3b2e',
  drumTop: '#5d2b21',
  chestWood: '#6b4a2f',
  chestDark: '#4e3319',
  coat: '#d8a419',
  coatDark: '#a67c10',
  skin: '#e8b98a',
  beard: '#5a4632',
  cat: '#2e2a28',
  catEye: '#ffb347',
  rug: '#7a2e2e',
  rugEdge: '#c9a227',
  panel: '#0e1622',
  panelEdge: '#c9a227',
  text: '#f2ead8',
  muted: '#9db3c4',
  gold: '#e8c15a',
  hotspot: '#ffd76a',
};

export const FONT_DISPLAY = 'Georgia, "Palatino Linotype", "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best (fewest-clicks) finish is kept between visits, this browser only. */
export const BEST_KEY = 'keepers-last-night.best-clicks';
