// My Virtual World — Copyright (c) 2026 My Virtual World. Licensed under the PolyForm Noncommercial License 1.0.0 (see LICENSE).
// Solara fork: shared receiver settings and deterministic, conservative audibility.
// No agent observation, action, transcript, or inference interface is provided.
import { inRect } from './geom.js';
import { segCross } from './navgrid.js';

export const RECEIVER_RANGE = 8;
export const DEFAULT_RECEIVER = Object.freeze({ on: false, station: null, volume: 60 });
export function normalizeReceiver(raw, known) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) ||
      Object.keys(raw).length !== 3 || !['on', 'station', 'volume'].every(k => Object.hasOwn(raw, k)) ||
      typeof raw.on !== 'boolean' || !Number.isInteger(raw.volume) || raw.volume < 0 || raw.volume > 100)
    throw new Error('Invalid radio settings');
  if (raw.station !== null && (typeof raw.station !== 'string' || raw.station.length < 1 ||
      raw.station.length > 128 || typeof known !== 'function' || !known(raw.station)))
    throw new Error('Choose an existing radio station');
  if (raw.on && raw.station === null) throw new Error('Choose a station before turning the radio on');
  return { on: raw.on, station: raw.station, volume: raw.volume };
}
export function receiverState(item, known) {
  try { return normalizeReceiver(item?.radio, known); }
  catch { return { ...DEFAULT_RECEIVER }; } // absent, corrupted or removed station: silence
}
/** A conservative single-source selector. Same floor (caller), same flat, direct path
 * without a wall crossing, 8 m maximum; choose the strongest emitter, break ties by ID.
 * Does not model reflections or sound through closed walls. */
export function audibleReceiver(level, x, z, known) {
  if (!level || !Number.isFinite(x) || !Number.isFinite(z)) return null;
  const units = Array.isArray(level.units) ? level.units : [];
  const flat = (px, pz) => units.findIndex(u => u && inRect(px, pz, u));
  const room = flat(x, z);
  let best = null;
  for (const item of level.items || []) {
    if (item.t !== 'household_radio' || !Number.isSafeInteger(item.id) ||
        !Number.isFinite(item.x) || !Number.isFinite(item.z)) continue;
    const state = receiverState(item, known);
    if (!state.on || state.volume === 0 || flat(item.x, item.z) !== room) continue;
    const d = Math.hypot(item.x - x, item.z - z);
    if (d >= RECEIVER_RANGE) continue;
    if ((level.walls || []).some(w => segCross(x, z, item.x, item.z, w[0], w[1], w[2], w[3]))) continue;
    const gain = state.volume / 100 * (1 - d / RECEIVER_RANGE) ** 2;
    if (!best || gain > best.gain || (gain === best.gain && item.id < best.item.id)) best = { item, state, gain };
  }
  return best;
}
