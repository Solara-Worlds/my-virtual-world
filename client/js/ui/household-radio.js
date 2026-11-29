// My Virtual World — Copyright (c) 2026 My Virtual World. Licensed under the PolyForm Noncommercial License 1.0.0 (see LICENSE).
// Owner/furnisher configuration. The server, not this dialog, validates rights, station and settings.
import { getJSON, post } from '../core/net.js';
import { h } from '../core/util.js';
import { levelOf } from '../core/state.js';
import { receiverState } from '/shared/household-radio.js';

let current = null;
export async function openReceiverSettings(app, entry) {
  if (current) return;
  const marker = {};
  current = marker;
  let el, key, busy = false;
  const close = () => { el?.remove(); if (key) document.removeEventListener('keydown', key, true); if (current === marker) current = null; };
  try {
    const { stations } = await getJSON('/api/radio/state');
    if (!Array.isArray(stations)) throw new Error('Station list unavailable');
    const { b, f, id } = entry;
    const it = levelOf(b, f)?.items?.find(i => i.id === id && i.t === 'household_radio');
    if (!it) throw new Error('That radio is no longer here');
    const state = receiverState(it, id => stations.some(s => s.id === id));
    el = document.body.appendChild(h(`<div class="modal-back lib-back"><div class="panel libdlg" role="dialog" aria-modal="true" aria-label="Household radio">
      <h3>📻 Household radio</h3><form>
      <p><label><input type="checkbox" name="power"> Power on</label></p>
      <p><label>Station <select name="station"><option value="">Choose a station</option></select></label></p>
      <p><label>Room volume <input type="range" name="volume" min="0" max="100" step="1"> <output></output>%</label></p>
      <p class="hint">Shared receiver settings for this floor only. Your personal listening volume is in Settings → Sound → Radio.</p>
      <p class="hint status" role="status"></p><div class="row"><button class="btn primary" type="submit">Save</button><button class="btn cancel" type="button">Cancel</button></div>
      </form></div></div>`));
    const form = el.querySelector('form'), power = form.elements.power, station = form.elements.station, volume = form.elements.volume;
    const status = form.querySelector('.status'), output = form.querySelector('output');
    for (const s of stations) { const opt = document.createElement('option'); opt.value = s.id; opt.textContent = `${s.freq} ${s.band} · ${s.name}`; station.appendChild(opt); }
    power.checked = state.on; station.value = state.station || ''; volume.value = state.volume; output.value = volume.value;
    volume.oninput = () => { output.value = volume.value; };
    form.querySelector('.cancel').onclick = () => { if (!busy) close(); };
    key = e => { if (e.key === 'Escape') { e.stopPropagation(); if (!busy) close(); } };
    document.addEventListener('keydown', key, true);
    form.onsubmit = async e => {
      e.preventDefault(); if (busy) return;
      if (power.checked && !station.value) { status.textContent = 'Choose a station first.'; return; }
      busy = true; form.querySelector('[type=submit]').disabled = true;
      try {
        const r = await post('/api/edit', { ops: [{ op: 'item.radio', b, f, id,
          radio: { on: power.checked, station: station.value || null, volume: Number(volume.value) } }], who: 'web' });
        if (!r?.ok) throw new Error(r?.error || 'Radio settings were not confirmed');
        close(); app.toast('Household radio settings saved', 'good', 2400);
      } catch (err) { status.textContent = err.message || String(err); }
      finally { busy = false; if (el.isConnected) form.querySelector('[type=submit]').disabled = false; }
    };
    power.focus();
  } catch (err) { close(); app.toast(err.message || String(err), 'bad', 3200); }
}
