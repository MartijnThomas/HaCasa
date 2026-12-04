# Climate airflow

The climate detail popup reuses the card’s temperature slider and mode buttons.
Its dedicated airflow section controls fan speed and both swing directions. Each control appears only when the climate entity exposes
its corresponding list of modes. The selected value follows Home Assistant.
No panel configuration or migration is required.

| Home Assistant options | Action |
| --- | --- |
| `fan_modes` | `climate.set_fan_mode` |
| `swing_modes` | `climate.set_swing_mode` |
| `swing_horizontal_modes` | `climate.set_swing_horizontal_mode` |

## Upstream updates and releases

The airflow controls live in `src/climate-airflow.js`. When integrating
upstream, retain the shared climate card and airflow rendering in the climate
case of `renderPopup`, along with the scoped styles and translations. Run
`npm run test:browser` after merging. The airflow regression test covers both
UI entry points and verifies that unsupported controls stay hidden.

The feature ships from the default branch, `feature/header-indicators`.
The existing CI workflow builds the header bundle from source
and records its source commit and SHA-256 digest. Generated bundles are
excluded from this feature branch.
