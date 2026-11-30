# Direct Kleenex pollen in Weather info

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
- HaCasa discovers Kleenex directly from Home Assistant's display registry
  (`platform: kleenex_pollenradar` and group `translation_key`). Renaming
  sensors or devices does not affect discovery. No bridge, settings export,
  extra API request, admin-only registry request or location setting is needed.
- Existing bridge-only selections, including deleted bridge entities, are
  automatically superseded when native Kleenex sources exist. An explicit
  non-Kleenex selection still wins; an empty `outPollen` disables pollen.
- Without native Kleenex, existing bridge discovery and DWD remain fallbacks.
- Detail species appear only when today **or tomorrow** is moderate/high:
  normalized values 2 or 3. A low value of 1 remains a real low value; it is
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

## Data and source selection

Enable Kleenex's three numeric group sensors (Trees, Grass, Weeds); they are
enabled by default upstream. Their `level`, `details` and dated `forecast`
attributes already include the provider classifications and species forecasts.
HaCasa reads every species supplied in these group attributes, including when
individual species entities are disabled. Enabling all individual concentration
and level sensors is therefore unnecessary. Value/level pairs are deduplicated.
If only a group level sensor is enabled, its current classification is usable,
but missing details and tomorrow's forecast are not invented.

Classifications map as follows: `low` → 1, `moderate` → 2,
`high` / `very-high` → 3, matching the existing card scale. The upstream numeric
concentrations (whose unit is currently `ppm`) are **never** interpreted as risk
scores or converted using invented thresholds. Unknown labels stay unknown.
Tomorrow is matched by its exact date in Home Assistant's configured timezone,
not by forecast-array position. If the device's date sensor shows a stale or
unknown current date, today's classification becomes unknown. Unavailable
sources do not reuse cached attributes as live forecasts.

For multiple Kleenex devices, automatic mode deterministically uses one device
(sorted by registry device ID), never combining groups from different locations.
Choose a different source through **Settings → General → Weather info: pollen**
(`Instellingen → Algemeen → Weerinfo: pollen` in Dutch). Select the desired
device's Trees sensor; all three groups are then read from that same device.
Return to automatic with the first dropdown option. Changing this selector
clears old `outPollen` imports; no JSON editing is needed. A deleted explicitly
chosen source stays unknown rather than silently switching location.

Native discovery takes priority over legacy bridge-only imports. A live explicit
non-Kleenex selection can be reset by choosing automatic in the pollen selector.
For manual configuration, the optional `outPollenNative` stores a group sensor
ID; normal use requires no configuration at all.

The fallback works with existing HaCasa Bridge pollen attributes (`pollen_species`,
`data_source`, `state_tomorrow`). It also accepts explicit `pollen_display_name`,
`pollen_provider`, `pollen_kind` and `pollen_group` metadata when provided.
All selected sensor IDs remain in `outPollen`; filtering is reactive in the
dashboard, not a one-time export. These fallback rules do not create new entities.

The upstream contracts were checked against
[Kleenex's sensor implementation](https://github.com/MarcoGos/kleenex_pollenradar/blob/main/custom_components/kleenex_pollenradar/sensor.py)
and [Home Assistant's display registry](https://github.com/home-assistant/frontend/blob/dev/src/data/entity/entity_registry.ts).

## Updating the existing header installation

1. Export HaCasa settings and save your previous JS for rollback.
2. Download `hacasa-nova-header.js` from release `header-3.2.0-beta.5-6`.
3. Replace the existing file at its current location, typically
   `/config/www/hacasa-fork/hacasa-nova-header.js`.
4. Keep panel name `hacasa-nova-header`, the current sidebar entry and current
   settings. Change only the resource cache suffix, e.g.:

   ```yaml
   module_url: /local/hacasa-fork/hacasa-nova-header.js?v=weather-native-6
   ```

5. Restart Home Assistant if its panel configuration was changed, and hard
   reload HaCasa or open a fresh private window. Open Weather info.

No bridge reinstall, new sensor IDs, pollen export or settings import is needed.
Once native cards work, HaCasa Bridge is no longer needed **for pollen**.
This build also reads [KNMI warnings directly from NL Weather](WEATHER-WARNINGS.md).
Check native warning/AQI selections and other entity or automation dependencies
before removing the bridge. The dashboard never deletes integrations itself.
This is the same standalone header build as the preceding release,
not an automatic update of HACS's original `hacasa-nova.js` resource. See
[the installation guide](HEADER-INDICATORS.md) if a different panel is still
being loaded. Rollback by restoring the previous JS and resource URL.

## Validation

`npm test` covers native schema normalization, concentration-vs-risk separation,
arbitrary species, missing/stale dates, timezone boundaries, device isolation,
source selection, bridge migration and fallback, alongside compact totals,
today/tomorrow alerts, short metadata labels,
missing values, detail ordering, recovery and compatibility with other pollen
integrations, alongside existing air-quality/header rules.

`npm run test:browser` checks the actual built header panel at 390px and 1280px:
three automatically discovered low total cards, live expansion for a moderate
detail inside its group, a high forecast only tomorrow, recovery, and an
unavailable total that stays visible. It also checks a nine-species alert list,
unchanged card height, a vertical divider, no horizontal overflow and keyboard
scrolling at both widths. It verifies labels without device/provider
prefixes. Native browser fixtures contain no bridge entities, use upstream-shaped
attributes, and verify that deleted bridge imports need no re-import. Ordinary
settings tests verify source selection and persistence. Existing header layout,
registration and settings tests remain active.

The native adapter is in `src/kleenex-pollen.js`, the display rules are in
`src/pollen.js`; `src/outside.js` has small
hooks for the popup and weather-card summary. This keeps future Coasting merges
small. The underlying ILM, AQI, Kleenex and NL Weather values are unchanged.
