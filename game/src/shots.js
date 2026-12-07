// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world with a fixed script of clicks, so the frame
// is what a short game really looks like and the same seed always gives the same
// frame. The clock is frozen at a fixed time per scene, so the rain and the
// lamp's beam sit still for the camera.
import { ID_KEY, ID_MATCHES, ID_OIL } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** The frozen clock each scene is painted at, in seconds. */
const SHOT_TIME = { start: 2.5, play: 4.0, end: 6.0 };

/** The mid-game script: oil taken, chest opened and read, lamp oiled, unlit. */
function playToOiled(world) {
  world.start();
  world.clickHotspot('drum');
  world.selectItem(ID_KEY);
  world.clickHotspot('chest');
  world.selectItem(ID_OIL);
  world.clickHotspot('lamp');
}

/** The full script: the mid-game, then a match to the oiled lamp. */
function playToLit(world) {
  playToOiled(world);
  world.selectItem(ID_MATCHES);
  world.clickHotspot('lamp');
  // A round, human number for the end banner: the night took a minute and a half.
  world.state.elapsed = 96;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the frozen clock to paint it at.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    playToOiled(world);
    return { screen: SCREEN_PLAY, time: SHOT_TIME.play };
  }
  if (name === 'end') {
    playToLit(world);
    return { screen: SCREEN_OVER, time: SHOT_TIME.end };
  }
  return { screen: SCREEN_TITLE, time: SHOT_TIME.start };
}
