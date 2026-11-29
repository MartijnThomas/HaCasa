# Header indicators on Coasting's fork

This extension follows the **latest release download file**, as requested.
The checked release is **`fork-3.2.0-beta.5-1`** from `coasting24/HaCasa`.
Its source tag points to `6db81069bdf91eb7706446d61aacfaaaf791eb54`, but the
downloaded JS was rebuilt from newer source: a clean fork build of
`edc5385236df94c71836f022e26b8a56316c6ba5` matches that download **byte for byte**.
The extension therefore includes those intervening five Coasting commits and
adds the header changes in isolated commits. This preserves the release file's
existing features rather than rolling them back to the older source tag.
The feature branch is `feature/header-indicators` in `MartijnThomas/HaCasa`, also
selected as this new fork's default branch so its homepage shows the extension.
The fork's inherited `main` branch is not the extension branch: use the branch link
or explicitly select `feature/header-indicators` when cloning.

Checked on 29 November 2026: Coasting's default branch is `main`
(`70795463b4da5bb652f3b2081269c8c53177c82c`), but the installed fork release comes
from **`fork-improvements`**. Its current head is
`edc5385236df94c71836f022e26b8a56316c6ba5`, five commits ahead of the installed tag.
The original download's SHA-256 is
`3ec1db86147ab10a0d1645d028a67b90462a9558604745d541841ccd952902e6`.
For comparison, rebuilding the source tag alone produces
`4f7afa968cf01ccac789be4452dd93deb867a5e0f91e7ebe8b34ab7993b9d82a`.
Future updates must follow Coasting's newest **release download**, checking its
tag, target branch, asset digest and matching source commit each time; the newest
branch tip alone is not enough evidence. This source identification is recorded
in `RELEASE-BASE.json` and the delivered provenance file. No access to the JS currently cached on your
Home Assistant client was available; the comparison uses the current published
release file.

## Configure in Home Assistant

Open the page's **Statuspillen** editor (hold a pill, or use the page settings).
Add or edit a custom pill:

1. Select the entity, for example your CO₂ sensor, and the icon `mdi:molecule-co2`.
2. Set **Tekst** to `CO₂` and **Waarde bij tekst** to **aan**.
3. Set **Plaatsing** to **Bovenin** to put it next to the date, indoor temperature
   and humidity, or **Beide** to also keep it in the existing pill row.
4. For CO₂, leave **Ondergrens** blank and set **Bovengrens**, for example `1000`.
5. Save. It appears when the raw sensor value is strictly above the upper bound.

For humidity, use a lower bound of `30` and upper bound of `60` to show it only
outside that range. These are examples, not changes to the air-quality card's
ratings. Any numeric entity works: PM2.5, VOC, AQI, humidity, battery or temperature.
Thresholds are expressed in the entity's raw state unit; there is no conversion
between ppm, ppb, µg/m³ or any other units.

Both bounds are optional. If both are empty, existing visibility rules apply.
If both are present, the check is `value < lower OR value > upper`. Equality is
inside the range. Zero and negative thresholds are supported. The lower bound
must be smaller than the upper bound. Missing, empty, unknown, unavailable and
non-numeric states, or invalid threshold settings, hide threshold-controlled
indicators. Values such as `1200ppm` are not numbers; units belong in attributes.

The existing hidden toggle, simple visibility conditions and Jinja visibility
conditions still apply as additional requirements. Existing template error
handling is preserved. The indicator recalculates on Home Assistant state updates
and template subscription results; no extra timer or polling is added. Long labels
wrap and multiple indicators flow onto another line on small screens.

Placement is per page, using the existing `pages[pageKey].pills` array. Home and
room pages have a temperature header. More/settings pages do not render one.
Choose pill placement on pages without a temperature header.

## Configuration example

Use your own entity IDs. This is a fragment of the existing settings object,
not a separate top-level sensor configuration:

```json
{
  "pages": {
    "home": {
      "pills": [
        {
          "id": "co2-header",
          "entity": "sensor.living_room_co2",
          "icon": "mdi:molecule-co2",
          "text": "CO₂",
          "showValue": true,
          "placement": "header",
          "thresholdAbove": 1000
        },
        {
          "id": "humidity-header",
          "entity": "sensor.living_room_humidity",
          "icon": "mdi:water-percent",
          "text": "Vocht",
          "showValue": true,
          "placement": "both",
          "thresholdBelow": 30,
          "thresholdAbove": 60
        }
      ]
    }
  }
}
```

New optional fields:

| Field | Default | Effect |
| --- | --- | --- |
| `placement` | `pill` | `pill`, `header` or `both`; unknown values fall back to pill |
| `thresholdBelow` | absent | Show below this numeric state value |
| `thresholdAbove` | absent | Show above this numeric state value |
| `showValue` | false | Append the formatted entity value to nonempty custom text |

Blank text still uses the entity state. Templates, navigation, lists, toggles and
more-info actions use the same existing pill resolver. Built-in pills can also be
placed in the header; numeric thresholds are offered for custom entity pills.
No automatic discovery or migration changes an existing installation.

## Install and roll back

1. Export HaCasa settings for each relevant user and save your current resource
   URL or panel `module_url`. Keep the original release JS file.
2. Copy the verified `hacasa-nova-fork.js` into
   `/config/www/hacasa-header/hacasa-nova-fork.js` on your Home Assistant server.
3. Replace the existing fork resource URL with
   `/local/hacasa-header/hacasa-nova-fork.js?v=header-1` and keep its type
   **JavaScript module**. For `panel_custom`, change that panel's `module_url`
   instead and retain `name: hacasa-nova-fork`. Restart Home Assistant if changing
   YAML panel registration; reload the browser after changing a dashboard resource.
4. Keep the existing `custom:hacasa-nova-fork-card` card type if using a dashboard.
   Load only one fork bundle per browser page: remove/replace the old fork URL,
   because the original and this extension intentionally register the same elements.
5. Hard reload the browser/app. Configure the pills as described above. The normal
   stable HaCasa resource may remain alongside the fork because its elements differ.

The fork retains `hacasa-nova-fork`, `hacasa-nova-fork-card` and the existing
`hacasa_nova_fork` per-user settings key. The upstream package version and fork
version string remain `3.2.0-beta.5` / `3.2.0-beta.5-fork`; identify this extension
by its source commit and SHA-256 manifest rather than that shared version string.

Rollback: restore your previous URL (the installed release was
`https://github.com/coasting24/HaCasa/releases/download/fork-3.2.0-beta.5-1/hacasa-nova-fork.js`),
then hard reload. New optional settings are ignored by the old code, so header
items reappear in its pill row and its numeric threshold fields have no effect.
Restore the exported settings to return to the exact previous configuration.
Editing/saving pills in old code can discard fields it does not understand; keep
the backup. A dashboard/panel configuration change must also be reverted if used.

## Build and verify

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

`npm run build:fork` uses Coasting's unchanged `--fork` variant. Do not install
`dist/hacasa-nova.js`, which is the stable variant with a different settings key.
The fork output is ignored by Git, so rebuilding never creates a large bundle
diff in an upstream merge. `version.json` contains build time information; the
JS bundle is deterministic for the same sources and locked dependencies.

The dedicated **Header indicators** CI workflow runs the unit tests, translations,
Chromium integration tests, builds the fork, checks JS syntax and uploads the
`hacasa-header-indicators` artifact with source commit and SHA-256. Local tests
can use an installed Chromium via `PLAYWRIGHT_CHROMIUM_EXECUTABLE`; CI installs
Playwright's matching Chromium. The fixture simulates Home Assistant; test the
resource change on your own installation before relying on it daily.

## Easy future merges

Keep the feature changes separate from Coasting's history. Do not rename panel
elements, settings keys, the package, or all upstream files. The only production
integration points are the pill editor/resolver, one temperature-header call,
scoped header styles and English fallback translations. Threshold/placement
logic lives in its own small module. Air-card ratings stay unchanged.

The initial update from the source tag to the verified release-asset source
merged without conflicts. Local verification passed five unit tests and eleven
browser tests, including widths of 320, 390, 900 and 1280 pixels. The browser
tests use the actual fork bundle and a simulated Home Assistant connection.
Each header value participates individually in the same inline flow as the
temperature and humidity; the indicators do not occupy a separate grouped row.

```sh
git switch feature/header-indicators
git status --short
git fetch upstream --tags
gh release list --repo coasting24/HaCasa
gh release view RELEASE_TAG --repo coasting24/HaCasa
git log --oneline HEAD..upstream/fork-improvements
git merge-tree --write-tree HEAD VERIFIED_RELEASE_SOURCE_COMMIT
git merge VERIFIED_RELEASE_SOURCE_COMMIT
npm ci
npm test
npm run i18n:check
npm run test:browser
git push origin feature/header-indicators
```

Start with a clean working tree. `merge-tree` checks conflicts without changing
your checkout. Replace `RELEASE_TAG` and `VERIFIED_RELEASE_SOURCE_COMMIT` with the
newest release and the commit that reproduces its JS asset. Download its bundle,
check its published digest, build candidate source commits with their lockfiles
and compare the resulting JS with `cmp`. If there is no reproducible match, keep
the current extension build and investigate the provenance before updating.
Review every new upstream commit before the real merge. Use a merge on the
published/shared branch to preserve history. Do not blindly merge a release tag
or the branch tip: this release demonstrates why they may differ from its asset.

For a private/unpublished copy, rebasing is an alternative:

```sh
git switch -c header-rebase-preview feature/header-indicators
git rebase --onto VERIFIED_RELEASE_SOURCE_COMMIT edc5385236df94c71836f022e26b8a56316c6ba5
```

The preview replays the extension commits after the currently verified release
source. Review the result before adopting it. Use `git rebase --abort` or
`git merge --abort` to abandon conflicts. Do not force
push the published feature branch; first review and test the preview branch.
After either update, rebuild rather than merging generated JS files.

## Release workflow

After tests and installation checks pass, create an immutable feature tag and
publish the fork bundle as a prerelease in your fork, not Coasting's repository:

```sh
git tag header-1
git push origin header-1
npm ci
npm test
npm run i18n:check
npm run test:browser
node --check dist-fork/hacasa-nova-fork.js
git rev-parse HEAD > dist-fork/source-commit.txt
cd dist-fork
shasum -a 256 hacasa-nova-fork.js > SHA256SUMS
cd ..
gh release create header-1 --repo MartijnThomas/HaCasa --prerelease \
  --title 'Header indicators 1 (Coasting beta.5-1)' --generate-notes \
  dist-fork/hacasa-nova-fork.js dist-fork/version.json \
  dist-fork/source-commit.txt dist-fork/SHA256SUMS
```

Choose a new tag and cache-busting URL for each subsequent release. Do not move
released tags or replace assets under an existing release. This task provides
the verified local bundle and source branch; the commands above are the explicit
publication step. HACS metadata still identifies the original stable project;
use the manual fork resource installation, not HACS as an extension updater.
