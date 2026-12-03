# Native header cleanup — release 11

Adopts Coasting24's native header implementation from [87ecb80](https://github.com/coasting24/HaCasa/commit/87ecb80dbd4acc1c313ee3376bfc3c445078eed0).

- Header readings use the air card's ratings and the panel's language.
- Removed our legacy header-pill migration, pill numeric thresholds and appended-value controls. Ordinary upstream status pills remain unchanged.
- Native home/room header settings, the standalone panel identity and existing fork settings key are preserved.
- Attention rules, detection types, native Kleenex pollen, KNMI/NL Weather warnings, Custom Brand Icons and night mode remain available.

## Install

Replace your existing `hacasa-nova-header.js` with the release download at the same location. Keep the existing panel name and settings. Change the resource cache suffix to `?v=native-header-11` and fully reload the dashboard. Restart Home Assistant only if panel YAML changed.

Header sensors are configured via Settings → Home page → Header → Additional header readings, or the room's page settings. Air readings appear only when Moderate or Poor; other numeric readings can use lower/upper bounds. Existing native header settings remain valid. Initial pill-based configurations are not migrated: recreate those readings in the native header settings and remove redundant pills manually.

## Validation

51 unit tests, 49 Chromium browser tests and the English translation check passed locally. Tests use synthetic Home Assistant data, not a live installation. The separate original-HaCasa PR branch has no generated bundle and passes 11 unit / 18 browser tests independently. Published assets are built by CI and include source provenance and checksums.
