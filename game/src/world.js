// The game's rules and state, with no drawing and no browser in it: the keeper's
// satchel, the three puzzle hotspots, the cat who remembers, and the lamp. Every
// click goes through one of the methods below and answers with a line of dialogue,
// so the renderer only ever shows what the world says. step() advances the clock
// and the rain; nothing here allocates after createWorld returns.
import { HOTSPOTS, SATCHEL } from './config.js';

export const ID_KEY = 'key';
export const ID_MATCHES = 'matches';
export const ID_OIL = 'oil';

/** The logbook's rule, the one the whole puzzle turns on. */
const LOGBOOK_RULE = 'Mara’s last entry: “Oil first, then flame — never flame first. The wick drinks, then it burns.”';

function inRect(x, y, rect) {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}

export function createWorld(random) {
  const state = {
    started: false,
    won: false,
    hasOil: false,
    chestOpen: false,
    readLog: false,
    lampOiled: false,
    lampLit: false,
    triedFlameFirst: false,
    clicks: 0,
    elapsed: 0,
    rainTime: 0,
    selected: null,
    inventory: [
      { id: ID_KEY, name: 'Brass Key' },
      { id: ID_MATCHES, name: 'Matches' },
    ],
    speaker: 'Elias',
    line: 'Rain on the glass, dark on the water. The lamp is out — and no ship will see Gull Rock tonight.',
  };

  function say(speaker, line) {
    state.speaker = speaker;
    state.line = line;
  }

  function reset() {
    state.started = false;
    state.won = false;
    state.hasOil = false;
    state.chestOpen = false;
    state.readLog = false;
    state.lampOiled = false;
    state.lampLit = false;
    state.triedFlameFirst = false;
    state.clicks = 0;
    state.elapsed = 0;
    state.rainTime = 0;
    state.selected = null;
    state.inventory = [
      { id: ID_KEY, name: 'Brass Key' },
      { id: ID_MATCHES, name: 'Matches' },
    ];
    say('Elias', 'Rain on the glass, dark on the water. The lamp is out — and no ship will see Gull Rock tonight.');
  }

  function start() {
    state.started = true;
    state.elapsed = 0;
    say('Elias', 'First things first: the lamp needs oil, and the oil drum stands by the window. The sea chest is locked — good thing I kept the key.');
  }

  /** Pick an inventory item up (click it again to put it back down). */
  function selectItem(id) {
    state.clicks += 1;
    if (state.selected === id) {
      state.selected = null;
      return;
    }
    state.selected = id;
    if (id === ID_KEY) say('Elias', 'The brass key — Mara’s key, worn smooth by forty years of nights.');
    else if (id === ID_MATCHES) say('Elias', 'Matches, dry as tinder. One spark is all a lamp asks for.');
    else if (id === ID_OIL) say('Elias', 'The oil can, heavy and half full. Whale oil — it burns slow and gold.');
  }

  function useDrum() {
    if (state.hasOil) {
      say('Elias', 'The drum stands empty now. What I took is in my satchel.');
      return;
    }
    state.hasOil = true;
    state.inventory.push({ id: ID_OIL, name: 'Oil Can' });
    say('Elias', 'You heave the oil can free. Heavy — still half full. The lamp will drink well tonight.');
  }

  function useChest() {
    if (state.chestOpen) {
      say('Logbook', LOGBOOK_RULE);
      return;
    }
    if (state.selected === ID_KEY) {
      state.chestOpen = true;
      state.readLog = true;
      say('Logbook', LOGBOOK_RULE);
      return;
    }
    say('Elias', 'Locked fast. The brass key in my satchel should fit — select it first, then try the chest.');
  }

  function useLamp() {
    if (state.lampLit) {
      say('Elias', 'The lamp burns steady, turning slow over the black water. Gull Rock is itself again.');
      return;
    }
    if (state.selected === ID_MATCHES && state.lampOiled) {
      state.lampLit = true;
      state.won = true;
      say('Elias', 'The wick catches — gold spills over the sea. The light is back. Dawn can come now; we are ready.');
      return;
    }
    if (state.selected === ID_MATCHES) {
      state.triedFlameFirst = true;
      say('Elias', 'The wick sputters and dies, dry as paper. Oil first — Mara wrote it in the logbook. Never flame first.');
      return;
    }
    if (state.selected === ID_OIL && !state.lampOiled) {
      state.lampOiled = true;
      say('Elias', 'You pour the oil in slow. The wick drinks it up, dark and ready. Now it only wants a flame.');
      return;
    }
    if (!state.lampOiled) {
      say('Elias', state.readLog ? 'Cold and dry. Mara’s rule: oil first, then flame.' : 'Cold and dry. It needs oil before any flame — the drum by the window, perhaps.');
      return;
    }
    say('Elias', 'Oiled and ready. It needs a flame now — the matches in my satchel.');
  }

  /** The cat answers back, and what he says depends on how far the night has come. */
  function useCat() {
    if (state.lampLit) {
      say('Pip', 'Pip curls up in the lamplight, purring like a small engine. “Mrrp.” That means: well done.');
      return;
    }
    if (state.lampOiled) {
      say('Pip', 'Pip watches the lamp, tail thumping the rug. Even the cat can smell the oil.');
      return;
    }
    if (state.hasOil) {
      say('Pip', 'Pip sniffs the oil can and sneezes. “Mrrp.” That means: hurry up.');
      return;
    }
    if (state.triedFlameFirst) {
      say('Pip', 'Pip flicks an ear at the dead wick. “Mrrp.” That means: I told you so. He did not, but let him have it.');
      return;
    }
    say('Pip', 'Pip twines round your ankles. “Mrrp.” That means: hurry — the ships are out there in the dark.');
  }

  /** One click on a hotspot or the cat: the puzzle advances here. */
  function clickHotspot(id) {
    state.clicks += 1;
    if (id === 'drum') useDrum();
    else if (id === 'chest') useChest();
    else if (id === 'lamp') useLamp();
    else if (id === 'cat') useCat();
  }

  /**
   * What sits under a field point: an inventory slot, the cat, or one of the three
   * hotspots — or nothing. The satchel is checked first, so a click on a slot never
   * falls through to the room behind it.
   */
  function hitAt(x, y) {
    for (let index = 0; index < state.inventory.length; index += 1) {
      const slot = { x: SATCHEL.x + index * (SATCHEL.slot + SATCHEL.gap), y: SATCHEL.y, width: SATCHEL.slot, height: SATCHEL.slot };
      if (inRect(x, y, slot)) return { kind: 'item', id: state.inventory[index].id };
    }
    if (inRect(x, y, HOTSPOTS.cat)) return { kind: 'hotspot', id: 'cat' };
    if (inRect(x, y, HOTSPOTS.lamp)) return { kind: 'hotspot', id: 'lamp' };
    if (inRect(x, y, HOTSPOTS.drum)) return { kind: 'hotspot', id: 'drum' };
    if (inRect(x, y, HOTSPOTS.chest)) return { kind: 'hotspot', id: 'chest' };
    return null;
  }

  /** The clock and the rain advance; the puzzle itself only moves on clicks. */
  function step(dt) {
    state.rainTime += dt;
    if (state.started && !state.won) state.elapsed += dt;
  }

  reset();
  return { state, reset, start, selectItem, clickHotspot, hitAt, step };
}
