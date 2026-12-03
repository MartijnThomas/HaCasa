# KNMI warnings through NL Weather

HaCasa reads warnings directly from the installed NL Weather integration, which
fetches KNMI data and determines which warnings apply to its location. No extra
API request, additional credential or new location setting is required.

## Source selection

Automatic discovery uses Home Assistant's display registry: platform
`nl_weather`, translation key `weather_alert`. Use the full warning sensor, not
only the count/level sensors. Renaming sensors or devices is safe. With multiple
locations, automatic mode prefers the device of the dashboard's weather entity,
then one sensor sorted by entity ID; it never combines locations.

An explicit `outWarn` selection always wins, including when unavailable. Choose
and save the native sensor under **Settings → General → Weather info: warnings**
(`Instellingen → Algemeen → Weerinfo: waarschuwingen`). Choose automatic to clear
an older manual selection. There is no source-link migration or adapter-specific
discovery. DWD weather warnings retain their own schema support and fallback;
this does not provide another pollen source.

## Conversion and validity

The [NL Weather sensor contract](https://github.com/PaulVanSchayck/ha-nl-weather/blob/main/custom_components/nl_weather/sensor.py)
supplies `alerts`, `alert_count`, `code`, `headline`, `description`, `details`,
`onset` and `expires`. Conversion lives in `src/nl-weather-warnings.js`:

- Yellow → level 1, orange → 2, red → 3, preserving their colors.
- Preserve headline capitalization, full text and timezone-aware validity;
  deduplicate identical description/details and sort by severity and onset.
- Remove expired warnings on the next render. The existing 15-second clock
  requests an update without waiting for the source. Background browser
  throttling can delay rendering.
- Preserve future onsets if supplied. NL Weather currently provides active
  warnings; HaCasa cannot invent future warnings missing from the source.
- An available empty `alerts` list is valid. Missing/unavailable/invalid data
  shows **Warnings unavailable**, never an invented all-clear. A partially
  invalid payload keeps valid severe warnings alongside the failure notice.

The home warning line, Weather info card and popup share this conversion.
Clicking a warning opens its source sensor. Text uses escaped Lit bindings.

## Update

Replace the existing `hacasa-nova-header.js` with release
`header-3.2.0-beta.5-10`. Keep your panel identity and settings; change the resource
cache suffix to `?v=detection-types-10`. Restart Home Assistant if panel YAML changed
and hard-refresh the browser. Keep NL Weather and Kleenex installed. Review
any older manual source selections through ordinary settings, choosing the
native warning and AQI sensors. No integrations or automations are removed.

Unit and browser tests cover native severity/text, dates/timezones, expiry,
invalid and partial data, unavailable sources, multiple devices, settings
persistence, direct sensor routing and DWD warning compatibility. All weather
fixtures are synthetic and contain no user coordinates, settings or keys.
