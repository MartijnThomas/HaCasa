# Kleenex pollen in Weather info

HaCasa reads pollen exclusively from the installed Kleenex Pollen Radar
integration. No other pollen provider, fixed species catalogue, concentration
threshold table or manually imported pollen sensor list is used.

## Sources

Discovery uses Home Assistant's display registry: platform `kleenex_pollenradar`
and the Trees, Grass and Weeds group translation keys. Renaming sensors or
devices does not affect it. Enable the three numeric group sensors for their
`level`, `details` and dated `forecast` attributes. Individual species sensors
do not have to be enabled: every species supplied in the group attributes is
read dynamically, with its group provided by Kleenex.

With multiple devices, automatic mode uses one device sorted by registry ID,
never combining locations. Choose another device's Trees sensor under
**Settings → General → Weather info: pollen**. The optional `outPollenNative`
setting stores that selection; no manual configuration is otherwise required.
A deleted selection stays unknown until cleared or changed in settings.
Only native Kleenex sources are accepted. Previous imported pollen lists are
not read. Missing Kleenex data never causes a switch to another pollen provider.

## Display and conversion

- Three total cards: Trees, Grasses, Weeds (Bomen, Grassen, Kruiden in Dutch).
- Provider levels map to the card scale: low → 1, moderate → 2,
  high/very-high → 3. Raw concentrations are never treated as risk scores.
- Only details elevated today or tomorrow appear. They are grouped using the
  source's metadata, not a local species-name mapping or allowlist. Names come
  from Kleenex, without the Home Assistant device-name prefix.
- Match tomorrow by exact date in Home Assistant's configured timezone.
  A stale date sensor makes today's value unknown. Missing/unknown/unavailable
  data is a dash, not a fabricated low value. With only a group level sensor,
  show its current classification without inventing details or a forecast.
- All weather figure cards have a fixed 96px height. The summary is left of a
  vertical divider, with elevated details on the right. Long lists scroll
  internally using touch, mouse or keyboard; long names use ellipsis with a
  full-name tooltip and accessible text.

The source contract is documented in
[Kleenex's sensor implementation](https://github.com/MarcoGos/kleenex_pollenradar/blob/main/custom_components/kleenex_pollenradar/sensor.py).
Native normalization lives in `src/kleenex-pollen.js`; presentation rules are in
`src/pollen.js`. Fixtures are synthetic and tests cover arbitrary species,
timezone boundaries, source isolation, unavailable values, live updates and
fixed layout at mobile and desktop widths.

## Updating

Download release `header-3.2.0-beta.5-10` and replace your existing
`hacasa-nova-header.js` at its current location. Keep the panel identity and
settings. Change the resource cache suffix to `?v=detection-types-10`, restart
Home Assistant if panel YAML changed and hard-refresh the browser. Keep Kleenex
installed. See [KNMI warning support](WEATHER-WARNINGS.md) for the other weather
source. Restore the previous JS/resource URL to roll back.
