// Every model the sim uses, built once. Used by the bake tool and by the app.
import { buildBody, buildOpenTorso } from './body.js';
import { buildInSitu } from './anatomy.js';
import * as O from './organs.js';
import { buildXray } from './xray.js';
import { buildCookiePlate } from './props.js';
export function buildAll() {
  const body = buildBody(), situ = buildInSitu();
  return {
    body, opened: buildOpenTorso(), situ, xray: buildXray(body, situ),
    heart: O.buildHeart(), artery: O.buildArterySlice(), lungs: O.buildLungs(), liver: O.buildLiver(),
    stomachOpen: O.buildOpenStomach(), brain: O.buildBrain(), brainSlice: O.buildBrainSlice(), cookiePlate: buildCookiePlate(),
  };
}
