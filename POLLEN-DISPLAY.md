# Compact Kleenex pollen in Weather info

This extends the existing `feature/header-indicators` build of
`MartijnThomas/HaCasa`, preserving its header readings, panel identity and
`hacasa_nova_fork` settings. It does not introduce another fork or integration.

## Display rules

- Kleenex totals appear as three cards among the weather figures at the bottom:
  Trees, Grasses, Weeds (Bomen, Grassen, Kruiden in Dutch). Each card shows
  today's level and tomorrow's forecast on the left, with elevated species on
  the right of a vertical divider. Weather cards have a fixed 96px height.
  Long detail lists scroll within the card (touch, mouse or keyboard focus),
  so alerts cannot increase card or grid-row height. Long species names use
  ellipsis with the full name available as a tooltip and accessible label.
- If `outPollen` is absent, bridge sensors are discovered automatically from
  their pollen metadata. An explicit selection takes precedence; an empty
  selection disables pollen. No API calls or new integrations are needed.
- Detail species appear only when today **or tomorrow** is moderate/high:
  HaCasa Bridge values 2 or 3. A low value of 1 remains a real low value; it is
  not rewritten to zero or marked unavailable to hide the row.
- Elevated details sort by the worst of today/tomorrow and name within each
  group. Once both days are low again, the detail disappears automatically.
- Grouping uses explicit metadata, source summary details, or the existing
  bridge's Kleenex species names. Unrecognized elevated species get their own
  card rather than being hidden or assigned an invented group.
- Labels come from pollen metadata, not the full Home Assistant friendly name.
  Renaming the device to Pollen or HaCasa Bridge therefore does not add that
  prefix. Species labels are e.g. Berk and Hazelaar; Poaceae becomes Grassen.
- Unknown/unavailable totals remain visible with a dash, never a fabricated
  low level. Missing tomorrow information is also a dash. If explicitly
  configured sensors no longer exist, a Pollen card with dashes remains visible
  so the failure does not silently hide the section. An absent group total is
  not calculated from individual species; it stays unknown.
- Non-Kleenex pollen integrations retain their existing names and low-level
  visibility. The compact filtering is specific to recognizable Kleenex data.

This works with existing HaCasa Bridge pollen attributes (`pollen_species`,
`data_source`, `state_tomorrow`). It also accepts explicit `pollen_display_name`,
`pollen_provider`, `pollen_kind` and `pollen_group` metadata when provided.
All selected sensor IDs remain in `outPollen`; filtering is reactive in the
dashboard, not a one-time export. Keep desired Kleenex detail sensors enabled.

## Updating the existing header installation

1. Export HaCasa settings and save your previous JS for rollback.
2. Download `hacasa-nova-header.js` from release `header-3.2.0-beta.5-4`.
3. Replace the existing file at its current location, typically
   `/config/www/hacasa-fork/hacasa-nova-header.js`.
4. Keep panel name `hacasa-nova-header`, the current sidebar entry and current
   settings. Change only the resource cache suffix, e.g.:

   ```yaml
   module_url: /local/hacasa-fork/hacasa-nova-header.js?v=pollen-4
   ```

5. Restart Home Assistant if its panel configuration was changed, and hard
   reload HaCasa or open a fresh private window. Open Weather info.

No bridge reinstall, new sensor IDs, pollen re-export or settings re-import is
needed when bridge metadata is available or sources are already selected.
The previous version only auto-discovered DWD sources, which could hide pollen
when `outPollen` was missing. The screenshot alone cannot establish whether that,
unavailable sources or an older cached dashboard caused a particular failure.
This is the same standalone header build as the preceding release,
not an automatic update of HACS's original `hacasa-nova.js` resource. See
[the installation guide](HEADER-INDICATORS.md) if a different panel is still
being loaded. Rollback by restoring the previous JS and resource URL.

## Validation

`npm test` covers compact totals, today/tomorrow alerts, short metadata labels,
missing values, detail ordering, recovery and compatibility with other pollen
integrations, alongside existing air-quality/header rules.

`npm run test:browser` checks the actual built header panel at 390px and 1280px:
three automatically discovered low total cards, live expansion for a moderate
detail inside its group, a high forecast only tomorrow, recovery, and an
unavailable total that stays visible. It also checks a nine-species alert list,
unchanged card height, a vertical divider, no horizontal overflow and keyboard
scrolling at both widths. It verifies labels without device/provider
prefixes. Existing header layout, registration and settings tests remain active.

The implementation is isolated in `src/pollen.js`; `src/outside.js` has small
hooks for the popup and weather-card summary. This keeps future Coasting merges
small. The underlying ILM, AQI, Kleenex and NL Weather values are unchanged.
