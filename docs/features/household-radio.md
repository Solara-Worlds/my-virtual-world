# Household radio (Solara fork, phase 1)

Status: placeable furniture candidate only; playback is not implemented. Do not deploy to the running city.

## Placement
Furnish > Lounge > Household Radio. A floor-standing receiver with an integrated cabinet, 0.84 m wide, 0.44 m deep and 0.95 m tall. It supports existing placement, rotation, recoloring, movement and deletion rules. It is indoor-only. No activity slots are provided.

## Compatibility and persistence
The type is appended after upstream goods, preserving existing numeric TYPE_LIST IDs. Existing furniture serialization is used; no new database, migration, radio state or background task. The fork additions list makes the new tail explicit. The catalog test continues to pin the upstream prefix and now checks the unchanged goods IDs separately from fork additions.

## Tests
In an isolated checkout with dependencies installed:
```sh
node --test tests/unit/household-radio.test.mjs tests/unit/catalog-names.test.mjs tests/goods-catalog.test.mjs
```
Run the full suite before integration. Browser smoke test with synthetic world data: place, rotate, recolor, move, delete, save and reload; verify that the mesh and collision rectangle match and existing objects do not change type. No live world, real residents or Solara services are needed.

## Next phase (not implemented)
- Server-authoritative receiver state: power, station ID, bounded emitter volume, stable physical identity; default off. Avoid aliasing shared level templates, preserve state across move/restart, retire it on removal, handle deleted stations.
- Explicit authorization and proximity checks for interactions, including flat and room boundaries; local client listening volume separate from the emitter state.
- Reuse the existing station timeline and playback pipeline; room/position-scoped audio with distance attenuation, correct transitions and no duplicate playback with car or studio radios.
- No AI actions or sensory access until a separate capability review. Broadcast metadata, actual audio delivery, and transcripts are distinct; no inference of hearing from metadata.
- Integration requires isolated-world tests, review with environmental integration, and explicit deployment approval.

No changes to Solara identity, inference, memory, or binding services. Respect upstream license and feature permissions.
