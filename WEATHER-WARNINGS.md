# Direct KNMI warnings via NL Weather

HaCasa now reads warnings directly from the installed NL Weather integration.
No HaCasa Bridge, JSON export/import, new location setting, extra API request or
additional credential is required. Keep NL Weather installed and configured:
it fetches KNMI data and determines which warnings apply to its location.

## Sources and migration

Automatic discovery uses Home Assistant's display registry: platform
`nl_weather`, translation key `weather_alert`. Renaming sensors/devices is safe.
Enable the full warning sensor; the count and level sensors do not contain all
texts or validity periods. With multiple locations, automatic mode prefers the
device of the dashboard's weather entity, then one sensor sorted by entity ID.
Locations are never merged.

Choose a native source in **Settings → General → Weather info: warnings**
(`Instellingen → Algemeen → Weerinfo: waarschuwingen`) and save. Existing bridge
selections follow their `source_entity` link to NL Weather. Deleted bridge
selections use native discovery. With multiple locations, save the desired
native sensor before removing the bridge so that deleting the link cannot
change location. Live explicit non-bridge selections, including DWD, still win.
Without a native replacement, a missing explicit source stays unavailable.
Existing DWD/bridge schemas remain supported as fallbacks.

## Conversion and validity

The [NL Weather sensor contract](https://github.com/PaulVanSchayck/ha-nl-weather/blob/main/custom_components/nl_weather/sensor.py)
provides `alerts`, `alert_count`, `code`, `headline`, `description`, `details`,
`onset` and `expires`. The bridge's local conversion now lives in the frontend
adapter `src/nl-weather-warnings.js`:

- Yellow → level 1, orange → 2, red → 3, preserving the corresponding colors.
- Preserve headline capitalization, full description/details and validity times.
  Deduplicate identical text and sort by severity and onset.
- Require timezone-aware timestamps. Reject unknown severity, malformed records,
  invalid validity periods and inconsistent alert counts.
- Remove expired warnings at their exact expiry instant on the next render.
  The existing 15-second clock requests a render without a sensor update.
  Browser throttling in the background may delay display updates.
- Preserve a future onset if supplied and show its start time. NL Weather
  currently supplies active alerts; HaCasa cannot invent future alerts that the
  source has not supplied.
- An available empty `alerts` list is valid. Missing/unavailable/invalid data
  shows **Warnings unavailable**, never an invented all-clear. If some records
  are invalid, retain valid severe warnings and show the unavailable notice.

The home warning line, Weather info card and popup share this adapter. Clicking
a warning opens the native sensor. Text uses Lit's escaped interpolation.

## Update and remove the bridge safely

1. Replace the existing `hacasa-nova-header.js` with release
   `header-3.2.0-beta.5-6`. Keep the same panel identity and settings.
2. Change its existing resource URL suffix to `?v=weather-native-6`. Restart
   Home Assistant if panel YAML changed, then hard-refresh the browser.
3. Keep NL Weather and Kleenex installed. Select and save the native warning
   source in ordinary settings, especially with multiple locations.
4. Check pollen and AQI too. If AQI still selects a bridge helper, select the
   underlying ILM/native AQI sensor instead.
5. Once no dashboard, automation or other consumer depends on bridge sensors,
   remove HaCasa Bridge through **Settings → Devices & services** if desired.
   HaCasa never deletes integrations, helpers or automations automatically.

No active warning is needed to check the connection: compare the native sensor's
`alerts` attribute with HaCasa. Unavailable data must show the unavailable notice,
not an all-clear. Restore the previous JS/resource URL for rollback; reinstall
any bridge dependencies separately if they were removed.

## Tests

Unit tests cover all levels, full text, timezone equivalence, future/expired
warnings, exact expiry boundaries, malformed and partial data, unavailable
sources, multiple devices, legacy links and DWD. Synthetic native browser
fixtures at 390px and 1280px verify texts/colors, direct more-info routing,
expiry without source changes, failures and recovery. Settings tests verify
native source selection and persistence. Existing pollen, layout, header and
registration tests remain active. No coordinates, user settings or keys are
included in source or fixtures.
