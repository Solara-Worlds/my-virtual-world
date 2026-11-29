# Household radio (Solara fork)

Status: isolated feature-branch candidate; not approved for deployment. Phase 1 furniture and phase 2 configuration/listening implementation are in source. Automated and browser execution still required.

## Placement and use
Furnish > Lounge > Household Radio. A floor-standing receiver with an integrated cabinet, 0.84 m wide, 0.44 m deep and 0.95 m tall. Place, rotate, recolor, move and delete through the existing editor. Indoor only. Select the furniture in Furnish and click Radio settings to choose an existing station, switch power and set shared emitter volume 0–100. Save. Enter Play mode and approach the receiver. Use Settings > Sound > Radio for personal volume.

## State and authority
The optional item.radio object is {on:boolean, station:string|null, volume:integer 0–100}. Missing state is off. Server accepts only strict full settings on an existing standalone receiver and validates the station against the server radio registry. Uses existing authenticated furnishing rights; no new permission or agent endpoint. Rejects all-floor edits and unexpected cross-building shared layouts. Normal same-building floor aliases use existing copy-on-write. Invalid receiver settings are checked before mutation. State is stored in the existing world level row and broadcast with level patches; no migration or new database. The standard move copies state, deletion removes it. A deleted station is silent until a valid station is selected.

Catalog additions are appended after upstream goods, preserving all existing numeric TYPE_LIST IDs. Newer furniture may not be understood by older builds; restore a pre-upgrade backup rather than assuming downgrade compatibility.

## Listening
The existing station timeline, music library, recording playback, and per-client radio mixer are reused. Vehicle and studio playback take priority; household listening requires an active player on the exact floor. The strongest audible receiver is selected deterministically, with squared distance falloff over 8 m, no crossing inner walls or distinct flat bounds. Single source, not a full acoustic simulation; no directional panning, no reflections. Recorded announcements use the same gain; unrecorded speech-synthesis fallback is skipped for household listeners because it bypasses WebAudio. Shared emitter volume is separate from individual local mixer volume. The listening HUD does not offer car-radio controls for a household receiver.

## Tests and deployment gate
In an isolated checkout with dependencies installed:
```sh
node --test tests/unit/household-radio.test.mjs tests/unit/household-radio-state.test.mjs tests/unit/catalog-names.test.mjs tests/goods-catalog.test.mjs tests/household-radio-http.test.mjs
```
Run the full suite before integration. Browser smoke test with synthetic data and two test accounts: place, rotate, recolor, move, power on/off, change station and volume, enter Play mode, walk near/away and across a wall/flat/floor, verify both clients hear the same station timeline while personal volumes remain independent. Check station deletion, switching car/studio/home, recorded announcements, save and reload. No live world, real residents or Solara services needed.

## Remaining work
- Walk-up player controls with explicit per-flat owner/tenant and proximity/authorization rules; phase 2 controls are deliberately restricted to existing furnishing permissions, not visitors or all flat tenants.
- Verify UI and playback end to end. Extend to more realistic acoustics and multiple simultaneous receivers only if warranted.
- No AI actions or sensory access until separate capability review. Broadcast metadata, actual audio delivery and transcripts remain distinct; no inference of hearing from metadata.
- Review with environmental integration and obtain explicit deployment approval. Backup and test upgrade/rollback on isolated data first.

No changes to Solara identity, inference, memory, or binding services. Respect upstream license and feature permissions.
