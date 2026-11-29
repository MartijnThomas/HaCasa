# Native header sensor readings

CO₂ and other numeric readings are implemented through the same home/room model
and temperature-header rendering as the existing temperature and humidity. They
are ordinary text spans in the same array, with the same separators, colour,
typography and responsive wrapping. There are no pill elements, icons, actions,
highlight styles or template subscriptions in this header implementation.

The source is in `feature/header-indicators`, the default branch of
[MartijnThomas/HaCasa](https://github.com/MartijnThomas/HaCasa). Panel element
`hacasa-nova-fork`, card `hacasa-nova-fork-card` and per-user settings key
`hacasa_nova_fork` are retained.

## Configure beside temperature and humidity

For the home page: **HaCasa instellingen → Startpagina → Kop → Extra kopwaarden**.
Alternatively open **Pagina instellen**, where these controls are directly below
the existing temperature/humidity selectors. Room pages have the same controls
in their page settings.

1. Choose **Kopwaarde toevoegen** and select a numeric sensor.
2. Leave **Naam** empty for the measurement name (e.g. CO₂, PM2.5, VOC or AQI),
   or choose your own label. Unknown measurement types use the entity's name.
3. Optionally set **Ondergrens** and/or **Bovengrens**. For example, CO₂ above
   `1000`, or humidity below `30` or above `60`. These are examples, not medical
   thresholds or changes to the air-quality card's ratings.
4. Save the settings. Values update immediately when Home Assistant updates.

Empty bounds mean always show valid values. With two bounds the check is
`value < lower OR value > upper`; equality is inside the range. Zero and negative
bounds work. The lower bound must be smaller than the upper. Missing, unknown,
unavailable, empty and non-numeric states are hidden, including without bounds.
Invalid bounds also hide the reading. Bounds use the raw entity unit; there is
no ppm/ppb/µg/m³ conversion. The air card keeps its existing rating logic.

Readings are calculated by `buildHome` and `buildRooms`, alongside `temp` and
`hum`. `renderTitle` appends their text to the existing header array. Updates use
the existing reactive `hass`/`config` model refresh, with no polling or extra timers.
The normal pill row is independent and remains optional.

## Settings structure

Home settings follow the same location as `home.temperature` and `home.humidity`:

```json
{
  "home": {
    "headerSensors": [
      {
        "id": "co2",
        "entity": "sensor.living_room_co2",
        "thresholdAbove": 1000
      },
      {
        "id": "pm25",
        "entity": "sensor.living_room_pm25",
        "label": "PM2.5",
        "thresholdAbove": 12
      }
    ]
  },
  "pages": {
    "bedroom": {
      "headerSensors": [
        { "id": "co2", "entity": "sensor.bedroom_co2", "thresholdAbove": 1000 }
      ]
    }
  }
}
```

Each reading has `entity`, optional `label`, `thresholdBelow`, `thresholdAbove`
and `hidden`. An empty array explicitly disables additional readings. Room
settings follow the existing `pages[areaId].temperature`/`humidity` structure.
The home does not average extra room readings: choose the desired home sensor
explicitly. More/settings pages do not have the temperature header.

## Upgrade from the initial pill-based implementation

Simple entity header pills from the initial extension are automatically migrated
once into native `home.headerSensors` or `pages[areaId].headerSensors`. The entity,
label, bounds and hidden state are retained. Header-only items leave the pill row;
items formerly marked `both` retain their ordinary pill as well. The migration
is saved under the same fork settings key and is idempotent.

Legacy template texts or extra simple/Jinja visibility conditions are not
converted automatically: those entries remain ordinary pills to avoid silently
discarding their behaviour. Recreate their numeric reading under **Kop** and
remove the old pill if appropriate. Native header sensors deliberately have the
same straightforward numeric-sensor model as temperature/humidity. Ordinary
pills retain the initial extension's optional numeric bounds and value text for
compatibility; they cannot be moved into the header through a placement setting.

## Install or replace the previous extension

Export settings first, since the upgrade migrates saved simple header entries.
Save your previous JS file and resource URL for rollback.

The delivered native package names the JS file `hacasa-nova-header-fork.js`,
matching the user's existing installation path. Copy it to:

```text
/config/www/hacasa-fork/hacasa-nova-header-fork.js
```

Use this panel registration, updating the cache suffix for each new build:

```yaml
panel_custom:
  - name: hacasa-nova-fork
    url_path: hacasa-header
    sidebar_title: HaCasa Header
    sidebar_icon: hacasa:logo
    module_url: /local/hacasa-fork/hacasa-nova-header-fork.js?v=native-header-1
```

The registered name must remain `hacasa-nova-fork`. A different filename does
not change it. Do not also register/load the old Coasting fork bundle or the
earlier header bundle: they register the same elements, and the first loaded
version wins. The normal stable `hacasa-nova` may remain alongside this fork.
For a dashboard, replace the existing fork JavaScript-module resource URL and
keep `custom:hacasa-nova-fork-card`. Check `extra_module_url` for old fork URLs too.

Restart Home Assistant after changing `panel_custom` YAML, then hard reload or
open a fresh private window. For an existing working panel, replacing the JS
and changing its cache suffix is sufficient once the browser loads the new URL.

Rollback: restore the saved previous JS/URL, restore the exported settings, then
hard reload. Restore both for an exact rollback because native settings differ
from the initial pill settings. The original Coasting release download is:

`https://github.com/coasting24/HaCasa/releases/download/fork-3.2.0-beta.5-1/hacasa-nova-fork.js`

## Verified release base

The policy is to follow Coasting's latest published **release download**, including
prereleases. Checked again on 29 November 2026: the latest is
`fork-3.2.0-beta.5-1`. Its source tag points at
`6db81069bdf91eb7706446d61aacfaaaf791eb54`, but its JS asset matches a clean fork
build of `edc5385236df94c71836f022e26b8a56316c6ba5` byte for byte. Those five
intervening Coasting commits are included in this extension.

The original release asset SHA-256 is
`3ec1db86147ab10a0d1645d028a67b90462a9558604745d541841ccd952902e6`.
A clean rebuild of just the older source tag instead gives
`4f7afa968cf01ccac789be4452dd93deb867a5e0f91e7ebe8b34ab7993b9d82a`.
See `RELEASE-BASE.json` for provenance. The checked `fork-improvements` branch
head is that same verified release-source commit. Coasting's default `main`
(`70795463b4da5bb652f3b2081269c8c53177c82c`) is not the release-source branch.
No access to the user's cached Home Assistant JS was required or available.

## Build, test and release

```sh
git clone --branch feature/header-indicators https://github.com/MartijnThomas/HaCasa.git
cd HaCasa
git remote add upstream https://github.com/coasting24/HaCasa.git
npm ci
npm test
npm run i18n:check
npx playwright install chromium
npm run test:browser
node --check dist-fork/hacasa-nova-fork.js
```

`npm run build:fork` uses Coasting's unchanged `--fork` variant and canonical
output `dist-fork/hacasa-nova-fork.js`. Renaming that file for deployment is fine;
the registered element stays `hacasa-nova-fork`. Do not deploy the stable build
`dist/hacasa-nova.js`. Generated fork files stay ignored by Git.

The **Header indicators** workflow runs the unit tests, translation checks,
Chromium integration tests, JS syntax check and artifact upload. Tests verify
native home/room model updates, upper/lower bounds, exact span/separator/style
parity with humidity, settings save/removal, persistent migration, independence
from pills and widths of 320, 390, 900 and 1280 pixels. Local tests may use
`PLAYWRIGHT_CHROMIUM_EXECUTABLE` to select an installed Chromium. The integration
fixture simulates Home Assistant; the user's actual installation is not modified.

The inherited version string stays `3.2.0-beta.5-fork`; identify extension builds
by source commit and SHA-256. Before a release, rerun the checks above, use a new
immutable tag (for example `header-native-1`), then publish the build in this fork:

```sh
git tag header-native-1
git push origin header-native-1
git rev-parse HEAD > dist-fork/source-commit.txt
cd dist-fork
shasum -a 256 hacasa-nova-fork.js > SHA256SUMS
cd ..
gh release create header-native-1 --repo MartijnThomas/HaCasa --prerelease \
  --title 'Native header readings 1' --generate-notes \
  dist-fork/hacasa-nova-fork.js dist-fork/version.json \
  dist-fork/source-commit.txt dist-fork/SHA256SUMS
```

No GitHub release is published merely by building or pushing the source branch.
HACS metadata still points to the original stable project, so use the manual
fork-resource installation rather than HACS to update this extension.

## Future Coasting updates

Keep a clean checkout, fetch `upstream`, inspect the newest release and download
its JS. Verify the asset digest, rebuild the candidate source with its lockfile
and compare bytes. Do not assume its source tag or latest branch tip matches the
download. If no source commit reproduces the asset, investigate before updating.

```sh
git switch feature/header-indicators
git fetch upstream --tags
gh release list --repo coasting24/HaCasa
gh release view RELEASE_TAG --repo coasting24/HaCasa
git merge-tree --write-tree HEAD VERIFIED_RELEASE_SOURCE_COMMIT
git merge VERIFIED_RELEASE_SOURCE_COMMIT
npm ci
npm test
npm run i18n:check
npm run test:browser
git push origin feature/header-indicators
```

Replace the uppercase placeholders with verified values. `merge-tree` previews
conflicts without changing files. Use `git merge --abort` to abandon conflicts.
On a private preview branch, rebasing is an alternative:

```sh
git switch -c header-rebase-preview feature/header-indicators
git rebase --onto VERIFIED_RELEASE_SOURCE_COMMIT edc5385236df94c71836f022e26b8a56316c6ba5
```

Use `git rebase --abort` to abandon that attempt. Keep published/shared history
and avoid force pushing the main feature branch. Rebuild generated JS after an
update. The new production logic is isolated in `header-sensors.js`,
`header-settings.js` and `sensor-threshold.js`; model, renderer and settings hooks
are small. Existing stable/fork panel identities and air-card logic are retained.
