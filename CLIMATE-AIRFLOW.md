# Climate airflow

Climate cards and their detail popups can set fan speed, vertical airflow and
horizontal airflow. Each control appears only when the climate entity exposes
its corresponding list of modes. The selected value follows Home Assistant.
No panel configuration or migration is required.

| Home Assistant options | Action |
| --- | --- |
| `fan_modes` | `climate.set_fan_mode` |
| `swing_modes` | `climate.set_swing_mode` |
| `swing_horizontal_modes` | `climate.set_swing_horizontal_mode` |

## Upstream updates and releases

The shared implementation lives in `src/climate-airflow.js`. When integrating
upstream, retain its calls in `climateCard` and the climate case of
`renderPopup`, along with the scoped styles and translation keys. Run
`npm run test:browser` after merging. The airflow regression test covers both
UI entry points and verifies that unsupported controls stay hidden.

Merge this branch into `feature/header-indicators` to include it in the next
fork release. The existing CI workflow builds the header bundle from source
and records its source commit and SHA-256 digest. Generated bundles are
excluded from this feature branch.
