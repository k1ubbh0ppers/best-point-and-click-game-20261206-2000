// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 field is scaled to fit the window and centred, the margin filled with
// the backdrop colour. Everything is canvas shapes and text — no image files, no
// web fonts — so the game loads nothing over the network. Rain falls and the
// lamp's beam turns with the clock, so a still frame still feels like a night.
import { BANDS, FIELD, FONT_DISPLAY, FONT_UI, HOTSPOTS, PALETTE, RAIN, SATCHEL } from './config.js';
import { ID_KEY, ID_MATCHES, ID_OIL } from './world.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** The lamp's glass: where its glow is centred and how far it reaches. */
const LAMP = { cx: 835, cy: 275, glassX: 735, glassY: 120, glassW: 200, glassH: 310 };
/** The keeper's place on the floor, and the cat's rug. */
const KEEPER = { x: 645, floorY: 545 };
const RUG = { cx: 1010, cy: 537, rx: 72, ry: 14 };

const fonts = new Map();
function font(size, display) {
  const key = `${size}|${display ? 'd' : 'u'}`;
  if (!fonts.has(key)) fonts.set(key, `${display ? '600 ' : ''}${size}px ${display ? FONT_DISPLAY : FONT_UI}`);
  return fonts.get(key);
}

/** A rounded rectangle path, for panels, slots and pills. */
function rr(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function ellipse(ctx, cx, cy, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
}

/** Greedy word wrap for the dialogue bar; the bar holds two lines at most. */
function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(trial).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line !== '') lines.push(line);
  return lines.slice(0, 2);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  // The rain over the window: fixed drops from a fixed seed, so a screenshot's
  // rain is the same every time at the same clock.
  const rainRandom = createRandom(20261206);
  const drops = [];
  for (let index = 0; index < RAIN.drops; index += 1) {
    drops.push({
      x: 78 + rainRandom() * 314,
      y: 62 + rainRandom() * 320,
      speed: 260 + rainRandom() * 260,
      length: 10 + rainRandom() * 14,
    });
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, display) {
    ctx.font = font(size, display);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }

  function drawWall() {
    const grad = ctx.createLinearGradient(0, 0, 0, BANDS.sceneHeight);
    grad.addColorStop(0, PALETTE.wallTop);
    grad.addColorStop(1, PALETTE.wallBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, BANDS.sceneHeight);
    // Wainscot line and floor boards.
    ctx.fillStyle = PALETTE.floor;
    ctx.fillRect(0, 500, FIELD.width, 60);
    ctx.strokeStyle = PALETTE.floorLine;
    ctx.lineWidth = 2;
    for (const y of [520, 540]) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(FIELD.width, y);
      ctx.stroke();
    }
    for (let x = 90; x < FIELD.width; x += 180) {
      ctx.beginPath();
      ctx.moveTo(x, 500);
      ctx.lineTo(x - 24, 560);
      ctx.stroke();
    }
  }

  function drawWindow(state, time) {
    // Frame and glass.
    ctx.fillStyle = '#241a12';
    ctx.fillRect(58, 43, 354, 359);
    const sea = ctx.createLinearGradient(0, 55, 0, 390);
    sea.addColorStop(0, PALETTE.windowNight);
    sea.addColorStop(0.55, PALETTE.sea);
    sea.addColorStop(1, '#081826');
    ctx.fillStyle = sea;
    ctx.fillRect(70, 55, 330, 335);
    // Lightning: a brief white wash over the glass, on a fixed period.
    const flash = (time % RAIN.flashPeriod) < RAIN.flashLength ? 0.22 : 0;
    if (flash > 0) {
      ctx.fillStyle = `rgba(220, 235, 255, ${flash})`;
      ctx.fillRect(70, 55, 330, 335);
    }
    // The sea's horizon and a small ship out in the storm, lamp and all.
    ctx.strokeStyle = '#5d7f9c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(70, 300);
    ctx.lineTo(400, 300);
    ctx.stroke();
    ctx.fillStyle = '#0a141f';
    ctx.beginPath();
    ctx.moveTo(150, 300);
    ctx.lineTo(250, 300);
    ctx.lineTo(238, 282);
    ctx.lineTo(162, 282);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(196, 240, 5, 44);
    ctx.fillStyle = PALETTE.lampGlow;
    ctx.beginPath();
    ctx.arc(198, 236, 4, 0, Math.PI * 2);
    ctx.fill();
    // Rain streaks, falling and wrapping inside the glass.
    ctx.strokeStyle = PALETTE.rain;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.75;
    for (const drop of drops) {
      const y = 62 + ((drop.y - 62 + time * drop.speed) % 322);
      ctx.beginPath();
      ctx.moveTo(drop.x, y);
      ctx.lineTo(drop.x - 3, y + drop.length);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Mullions and sill.
    ctx.fillStyle = '#241a12';
    ctx.fillRect(230, 55, 10, 335);
    ctx.fillRect(70, 215, 330, 10);
    ctx.fillRect(50, 390, 370, 14);
  }

  function drawChart() {
    // A framed chart of the coast on the wall, between window and lamp.
    ctx.fillStyle = '#3a2c1c';
    ctx.fillRect(428, 88, 96, 84);
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(436, 96, 80, 68);
    ctx.strokeStyle = '#7a6a4a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(444, 150);
    ctx.bezierCurveTo(460, 120, 480, 140, 496, 118);
    ctx.bezierCurveTo(504, 130, 508, 150, 508, 158);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(500, 108, 8, 0, Math.PI * 2);
    ctx.stroke();
    text('GULL ROCK', 476, 158, 9, '#7a6a4a', 'center', false);
  }

  function drawLamp(state, time) {
    const lit = state.lampLit;
    const oiled = state.lampOiled;
    // The beam, turning slow when the lamp burns: two pale wedges over the room.
    if (lit) {
      const angle = time * 0.35;
      const reach = 620;
      ctx.save();
      ctx.globalAlpha = 0.1;
      ctx.fillStyle = PALETTE.lampGlow;
      for (const dir of [angle, angle + Math.PI]) {
        ctx.beginPath();
        ctx.moveTo(LAMP.cx, LAMP.cy);
        ctx.lineTo(LAMP.cx + Math.cos(dir - 0.12) * reach, LAMP.cy + Math.sin(dir - 0.12) * reach);
        ctx.lineTo(LAMP.cx + Math.cos(dir + 0.12) * reach, LAMP.cy + Math.sin(dir + 0.12) * reach);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      // The glow halo around the glass.
      const halo = ctx.createRadialGradient(LAMP.cx, LAMP.cy, 40, LAMP.cx, LAMP.cy, 300);
      halo.addColorStop(0, 'rgba(255, 179, 71, 0.55)');
      halo.addColorStop(1, 'rgba(255, 179, 71, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(LAMP.cx - 300, LAMP.cy - 300, 600, 600);
    }
    // Pedestal and brass housing.
    ctx.fillStyle = PALETTE.brassDark;
    ctx.beginPath();
    ctx.moveTo(770, 430);
    ctx.lineTo(900, 430);
    ctx.lineTo(915, 540);
    ctx.lineTo(755, 540);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(748, 532, 174, 12);
    // The glass: dark when out, amber at the foot when oiled, gold when lit.
    const glass = ctx.createLinearGradient(0, LAMP.glassY, 0, LAMP.glassY + LAMP.glassH);
    if (lit) {
      glass.addColorStop(0, PALETTE.lampCore);
      glass.addColorStop(0.5, PALETTE.lampGlow);
      glass.addColorStop(1, '#d88a1e');
    } else if (oiled) {
      glass.addColorStop(0, PALETTE.lampGlassDark);
      glass.addColorStop(0.7, '#3a2c14');
      glass.addColorStop(1, '#6a4d16');
    } else {
      glass.addColorStop(0, '#24384e');
      glass.addColorStop(1, PALETTE.lampGlassDark);
    }
    rr(ctx, LAMP.glassX, LAMP.glassY, LAMP.glassW, LAMP.glassH, 26);
    ctx.fillStyle = glass;
    ctx.fill();
    // A pale moon streak on the dark glass, so the unlit lamp still reads.
    if (!lit) {
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = '#cfe0f0';
      ctx.beginPath();
      ctx.moveTo(780, 430);
      ctx.lineTo(860, 120);
      ctx.lineTo(890, 120);
      ctx.lineTo(810, 430);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // Brass frame and mullions.
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 10;
    rr(ctx, LAMP.glassX, LAMP.glassY, LAMP.glassW, LAMP.glassH, 26);
    ctx.stroke();
    ctx.lineWidth = 5;
    for (const x of [785, 835, 885]) {
      ctx.beginPath();
      ctx.moveTo(x, LAMP.glassY + 6);
      ctx.lineTo(x, LAMP.glassY + LAMP.glassH - 6);
      ctx.stroke();
    }
    // Cap and finial.
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.moveTo(735, 122);
    ctx.quadraticCurveTo(835, 78, 935, 122);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(835, 92, 7, 0, Math.PI * 2);
    ctx.fill();
    // The wick's little flame, once lit.
    if (lit) {
      ctx.fillStyle = PALETTE.lampCore;
      ctx.beginPath();
      ctx.ellipse(835, 300, 10, 22 + Math.sin(time * 6) * 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawDrum(state) {
    const { x, y, width, height } = HOTSPOTS.drum;
    ctx.fillStyle = PALETTE.drum;
    rr(ctx, x, y + 14, width, height - 14, 10);
    ctx.fill();
    ellipse(ctx, x + width / 2, y + 16, width / 2, 14);
    ctx.fillStyle = PALETTE.drumTop;
    ctx.fill();
    ctx.strokeStyle = '#4a2018';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 70);
    ctx.lineTo(x + width - 8, y + 70);
    ctx.stroke();
    text('OIL', x + width / 2, y + 108, 26, '#e8dcc0', 'center', true);
    if (!state.hasOil) {
      ctx.fillStyle = PALETTE.brass;
      ctx.fillRect(x + width - 26, y - 6, 18, 22);
    }
  }

  function drawChest(state) {
    const { x, y, width, height } = HOTSPOTS.chest;
    ctx.fillStyle = PALETTE.chestWood;
    ctx.fillRect(x, y + 34, width, height - 34);
    ctx.fillStyle = PALETTE.chestDark;
    if (state.chestOpen) {
      // Lid thrown back, logbook glowing inside.
      ctx.beginPath();
      ctx.moveTo(x, y + 36);
      ctx.lineTo(x - 30, y - 18);
      ctx.lineTo(x + 34, y - 30);
      ctx.lineTo(x + 64, y + 36);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f4e9c8';
      ctx.fillRect(x + 52, y + 38, 52, 40);
      ctx.strokeStyle = '#7a6a4a';
      ctx.lineWidth = 1.5;
      for (let line = 0; line < 3; line += 1) {
        ctx.beginPath();
        ctx.moveTo(x + 58, y + 48 + line * 10);
        ctx.lineTo(x + 98, y + 48 + line * 10);
        ctx.stroke();
      }
    } else {
      rr(ctx, x, y, width, 40, 14);
      ctx.fillStyle = PALETTE.chestWood;
      ctx.fill();
      ctx.fillStyle = PALETTE.brass;
      ctx.beginPath();
      ctx.arc(x + width / 2, y + 38, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a2c1c';
      ctx.beginPath();
      ctx.arc(x + width / 2, y + 38, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Brass bands.
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fillRect(x + 26, y + 34, 10, height - 34);
    ctx.fillRect(x + width - 36, y + 34, 10, height - 34);
  }

  function drawKeeper() {
    // Elias Vane, in his yellow oilskin, standing his watch by the lamp.
    ctx.fillStyle = '#2e2a28';
    ctx.fillRect(622, 460, 20, 80);
    ctx.fillRect(652, 460, 20, 80);
    ctx.fillStyle = PALETTE.coat;
    ctx.beginPath();
    ctx.moveTo(608, 352);
    ctx.lineTo(682, 352);
    ctx.lineTo(696, 468);
    ctx.lineTo(594, 468);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.coatDark;
    ctx.fillRect(594, 462, 102, 8);
    // One arm reaching toward the lamp.
    ctx.strokeStyle = PALETTE.coat;
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(676, 372);
    ctx.lineTo(716, 402);
    ctx.stroke();
    // Head, beard and sou'wester.
    ctx.fillStyle = PALETTE.skin;
    ctx.beginPath();
    ctx.arc(KEEPER.x, 320, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.beard;
    ctx.beginPath();
    ctx.moveTo(624, 330);
    ctx.lineTo(666, 330);
    ctx.lineTo(645, 356);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.coatDark;
    ellipse(ctx, KEEPER.x, 300, 44, 11);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(KEEPER.x, 296, 24, Math.PI, 0);
    ctx.fill();
  }

  function drawCat(state, time) {
    // Pip, curled on the rug — awake while the lamp is dark, asleep in its light.
    ctx.fillStyle = PALETTE.rug;
    ellipse(ctx, RUG.cx, RUG.cy, RUG.rx, RUG.ry);
    ctx.fill();
    ctx.strokeStyle = PALETTE.rugEdge;
    ctx.lineWidth = 2;
    ellipse(ctx, RUG.cx, RUG.cy, RUG.rx - 6, RUG.ry - 4);
    ctx.stroke();
    ctx.fillStyle = PALETTE.cat;
    ellipse(ctx, 1006, 520, 36, 14);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(1040, 512, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(1032, 504);
    ctx.lineTo(1034, 494);
    ctx.lineTo(1040, 502);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(1048, 502);
    ctx.lineTo(1050, 493);
    ctx.lineTo(1054, 503);
    ctx.closePath();
    ctx.fill();
    // Tail, curled round, tip flicking while the night is still dark.
    ctx.strokeStyle = PALETTE.cat;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(972, 524);
    ctx.quadraticCurveTo(956, 528 + (state.lampLit ? 0 : Math.sin(time * 3) * 3), 962, 514);
    ctx.stroke();
    if (state.lampLit) {
      ctx.strokeStyle = PALETTE.catEye;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(1036, 510);
      ctx.lineTo(1042, 510);
      ctx.stroke();
      text('z', 1058, 496, 16, PALETTE.muted, 'center', true);
      text('z', 1068, 482, 13, PALETTE.muted, 'center', true);
    } else {
      ctx.fillStyle = PALETTE.catEye;
      ctx.beginPath();
      ctx.arc(1037, 510, 2.5, 0, Math.PI * 2);
      ctx.arc(1044, 510, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHotspotRing(rect, label, time, phase, hovered) {
    const pulse = 0.55 + 0.35 * Math.sin(time * 3 + phase);
    ctx.save();
    ctx.strokeStyle = PALETTE.hotspot;
    ctx.globalAlpha = hovered ? 1 : pulse;
    ctx.lineWidth = hovered ? 4 : 3;
    if (!hovered) ctx.setLineDash([10, 8]);
    rr(ctx, rect.x - 8, rect.y - 8, rect.width + 16, rect.height + 16, 14);
    ctx.stroke();
    ctx.restore();
    // The label pill above the hotspot, so the three uses read at a glance.
    ctx.font = font(16, false);
    const width = ctx.measureText(label).width + 22;
    const pillX = rect.x + rect.width / 2 - width / 2;
    const pillY = rect.y - 34;
    ctx.fillStyle = 'rgba(10, 18, 28, 0.88)';
    rr(ctx, pillX, pillY, width, 26, 13);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hotspot;
    ctx.lineWidth = 1;
    rr(ctx, pillX, pillY, width, 26, 13);
    ctx.stroke();
    text(label, rect.x + rect.width / 2, pillY + 18, 16, PALETTE.hotspot, 'center', false);
  }

  function drawHotspots(state, time, hoverHit) {
    const order = [
      ['lamp', HOTSPOTS.lamp, 0],
      ['drum', HOTSPOTS.drum, 1.4],
      ['chest', HOTSPOTS.chest, 2.8],
    ];
    for (const [id, rect, phase] of order) {
      drawHotspotRing(rect, rect.label, time, phase, hoverHit !== null && hoverHit.kind === 'hotspot' && hoverHit.id === id);
    }
    if (hoverHit !== null && hoverHit.kind === 'hotspot' && hoverHit.id === 'cat') {
      drawHotspotRing(HOTSPOTS.cat, HOTSPOTS.cat.label, time, 4.2, true);
    }
  }

  function drawTopBar(state) {
    text('Relight the lamp before dawn.', 24, 32, 20, PALETTE.gold, 'left', true);
    text(`Clicks ${state.clicks}`, FIELD.width - 24, 32, 20, PALETTE.muted, 'right', false);
  }

  function drawDialogue(state) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, BANDS.dialogueY, FIELD.width, BANDS.dialogueHeight);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, BANDS.dialogueY, FIELD.width, 2);
    text(state.speaker, 28, BANDS.dialogueY + 34, 18, PALETTE.gold, 'left', true);
    ctx.font = font(22, true);
    const lines = wrapText(ctx, state.line, FIELD.width - 200);
    lines.forEach((line, index) => {
      text(line, 168, BANDS.dialogueY + 34 + index * 28, 22, PALETTE.text, 'left', true);
    });
  }

  function drawItemIcon(id, cx, cy) {
    if (id === ID_KEY) {
      ctx.strokeStyle = PALETTE.brass;
      ctx.fillStyle = PALETTE.brass;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx - 12, cy, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 3, cy);
      ctx.lineTo(cx + 16, cy);
      ctx.stroke();
      ctx.fillRect(cx + 9, cy, 4, 9);
      ctx.fillRect(cx + 14, cy, 4, 7);
    } else if (id === ID_MATCHES) {
      ctx.fillStyle = '#a33327';
      rr(ctx, cx - 16, cy - 12, 32, 24, 3);
      ctx.fill();
      ctx.fillStyle = '#f2ead8';
      ctx.fillRect(cx - 16, cy - 4, 32, 9);
      ctx.strokeStyle = '#e8c15a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + 8, cy - 12);
      ctx.lineTo(cx + 16, cy - 24);
      ctx.stroke();
      ctx.fillStyle = '#e8c15a';
      ctx.beginPath();
      ctx.arc(cx + 17, cy - 25, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === ID_OIL) {
      ctx.fillStyle = '#3a3f45';
      rr(ctx, cx - 14, cy - 8, 28, 22, 4);
      ctx.fill();
      ctx.strokeStyle = '#3a3f45';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx + 12, cy - 4);
      ctx.lineTo(cx + 20, cy - 18);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy - 8);
      ctx.quadraticCurveTo(cx - 20, cy - 20, cx - 6, cy - 20);
      ctx.stroke();
      ctx.fillStyle = PALETTE.brass;
      ctx.fillRect(cx - 4, cy - 2, 8, 10);
    }
  }

  function drawSatchel(state, hoverHit) {
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, BANDS.satchelY, FIELD.width, BANDS.satchelHeight);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, BANDS.satchelY, FIELD.width, 2);
    text('Satchel', 28, BANDS.satchelY + 46, 18, PALETTE.gold, 'left', true);
    state.inventory.forEach((item, index) => {
      const x = SATCHEL.x + index * (SATCHEL.slot + SATCHEL.gap);
      const y = SATCHEL.y - (state.selected === item.id ? 5 : 0);
      ctx.fillStyle = '#1a2836';
      rr(ctx, x, y, SATCHEL.slot, SATCHEL.slot, 10);
      ctx.fill();
      ctx.strokeStyle = state.selected === item.id ? PALETTE.gold : '#3a4a5a';
      ctx.lineWidth = state.selected === item.id ? 3 : 1.5;
      rr(ctx, x, y, SATCHEL.slot, SATCHEL.slot, 10);
      ctx.stroke();
      drawItemIcon(item.id, x + SATCHEL.slot / 2, y + SATCHEL.slot / 2 - 4);
      text(item.name, x + SATCHEL.slot / 2, y + SATCHEL.slot + 14, 13, PALETTE.muted, 'center', false);
      text(String(index + 1), x + SATCHEL.slot - 8, y + 14, 11, PALETTE.muted, 'center', false);
    });
    const hint = state.selected === null ? 'Click an item, then click where it belongs.' : 'Now click the lamp, the chest, or the drum.';
    text(hint, FIELD.width - 24, BANDS.satchelY + 46, 16, PALETTE.muted, 'right', false);
  }

  function drawTitleBanner() {
    ctx.fillStyle = 'rgba(10, 18, 28, 0.82)';
    rr(ctx, 300, 36, 680, 132, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    rr(ctx, 300, 36, 680, 132, 16);
    ctx.stroke();
    text('The Keeper’s Last Night', 640, 96, 46, PALETTE.gold, 'center', true);
    text('A point-and-click tale of Gull Rock', 640, 134, 20, PALETTE.muted, 'center', false);
    ctx.font = font(18, false);
    const prompt = 'Click anywhere to begin the watch';
    const width = ctx.measureText(prompt).width + 28;
    ctx.fillStyle = 'rgba(10, 18, 28, 0.82)';
    rr(ctx, 640 - width / 2, 182, width, 32, 16);
    ctx.fill();
    text(prompt, 640, 204, 18, PALETTE.hotspot, 'center', false);
  }

  function drawEndBanner(state, best) {
    ctx.fillStyle = 'rgba(10, 18, 28, 0.85)';
    rr(ctx, 290, 56, 700, 168, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    rr(ctx, 290, 56, 700, 168, 16);
    ctx.stroke();
    text('The Light Is Back', 640, 118, 42, PALETTE.gold, 'center', true);
    const seconds = Math.round(state.elapsed);
    text(`The lamp is lit in ${state.clicks} clicks and ${seconds} seconds.`, 640, 162, 20, PALETTE.text, 'center', false);
    const bestLine = best === null ? 'Your first watch is done — the ships are safe tonight.' : `Best watch yet: ${best} clicks. The ships are safe tonight.`;
    text(bestLine, 640, 194, 18, PALETTE.muted, 'center', false);
    text('Click anywhere to keep the watch', 640, 250, 18, PALETTE.hotspot, 'center', false);
  }

  /** Paint one frame: the room, then the bars and panels for the screen the game is on. */
  function draw(state, screen, hoverHit, best, time) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawWall();
    drawWindow(state, time);
    drawChart();
    drawLamp(state, time);
    drawDrum(state);
    drawChest(state);
    drawKeeper();
    drawCat(state, time);
    if (screen === SCREEN_TITLE) {
      drawHotspots(state, time, hoverHit);
      drawTitleBanner();
    } else if (screen === SCREEN_PLAY) {
      drawTopBar(state);
      drawHotspots(state, time, hoverHit);
    } else if (screen === SCREEN_OVER) {
      drawEndBanner(state, best);
    }
    drawDialogue(state);
    drawSatchel(state, hoverHit);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
