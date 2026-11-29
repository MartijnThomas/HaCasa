import { html, nothing } from "lit";
import { t } from "./i18n.js";
import { field, select, text } from "./settings.js";
import { sensorThreshold } from "./sensor-threshold.js";

export function headerSensorFields(p, sensors = [], update) {
  const patch = (index, changes) => update(sensors.map((sensor, position) => position === index ? { ...sensor, ...changes } : sensor));
  return html`<div class="header-sensor-settings">
    <div class="sh">${t("Extra kopwaarden")}</div>
    <div class="sub">${t("Sensorwaarden naast temperatuur en luchtvochtigheid. Lege grenzen = altijd tonen.")}</div>
    ${sensors.map((sensor, index) => html`<div class="header-sensor form">
      ${field(t("Entiteit"), select(p.hass, "sensor,input_number", sensor.entity, entity => patch(index, { entity }), { empty: t("kies") }))}
      ${field(t("Naam"), text(sensor.label, label => patch(index, { label: label || undefined })), t("leeg = de naam van de meting"))}
      ${[ ["thresholdBelow", t("Ondergrens")], ["thresholdAbove", t("Bovengrens")] ].map(([key, label]) => field(label, html`<input type="number" step="any" aria-label=${label} .value=${String(sensor[key] ?? "")} @change=${event => patch(index, { [key]: event.target.value === "" ? undefined : Number(event.target.value) })}>`))}
      <div class="sub">${t("toon onder de ondergrens OF boven de bovengrens, in de eenheid van de sensor")}</div>
      ${!sensorThreshold(sensor, p.hass.states).valid ? html`<div role="alert">${t("Gebruik geldige getallen en een ondergrens kleiner dan de bovengrens.")}</div>` : nothing}
      ${field(t("Tonen"), html`<input type="checkbox" .checked=${!sensor.hidden} @change=${event => patch(index, { hidden: !event.target.checked || undefined })}>`)}
      <button @click=${() => update(sensors.filter((_, position) => position !== index))}>${t("Verwijderen")}</button>
    </div>`)}
    <button class="addline" @click=${() => update([...sensors, { id: "h" + Date.now().toString(36), entity: "" }])}>${t("Kopwaarde toevoegen")}</button>
  </div>`;
}
