import { html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import { t } from "./i18n.js";
import { unavailable } from "./util.js";

export function airflowControls(p, state, compact = false) {
  if (unavailable(state)) return nothing;

  const fields = [
    { key: "fan_mode", label: t("Ventilatorsnelheid"), icon: "mdi:fan" },
    { key: "swing_mode", label: t("Verticale luchtstroom"), icon: "mdi:swap-vertical" },
    { key: "swing_horizontal_mode", label: t("Horizontale luchtstroom"), icon: "mdi:swap-horizontal" },
  ].filter(({ key }) => Array.isArray(state.attributes[key + "s"]) && state.attributes[key + "s"].length);
  if (!fields.length) return nothing;

  const labels = { auto: t("Auto"), low: t("Laag"), medium: t("Gemiddeld"), high: t("Hoog"), on: t("Aan"), off: t("Uit") };

  return html`<div class="airflow-controls ${compact ? "ctl" : ""}">
    ${fields.map(({ key, label, icon }) => {
      const options = state.attributes[key + "s"];
      const current = options.includes(state.attributes[key]) ? state.attributes[key] : "";
      return html`<label title=${label}>
        ${compact ? html`<ha-icon icon=${icon} aria-hidden="true"></ha-icon>` : html`<span>${label}</span>`}
        <select aria-label=${label} @change=${ev => {
          const value = ev.currentTarget.value;
          if (options.includes(value) && value !== current) {
            p.call("climate", "set_" + key, { entity_id: state.entity_id, [key]: value });
          }
        }}>
          ${current === "" ? html`<option value="" disabled .selected=${live(true)}>—</option>` : nothing}
          ${options.map(value => html`<option .value=${value} .selected=${live(value === current)}>${Object.hasOwn(labels, value) ? labels[value] : value}</option>`)}
        </select>
      </label>`;
    })}
  </div>`;
}
