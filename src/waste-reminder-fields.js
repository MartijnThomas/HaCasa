import { html, nothing } from "lit";
import { t } from "./i18n.js";
import { reminderStreams, wasteTargets } from "./waste-reminders.js";

export function wasteReminderFields(hass, home, setHome, field) {
  const streams = reminderStreams(hass, home?.waste);
  if (!hass.user?.is_admin || (!streams.length && !home?.wasteReminders?.enabled)) return nothing;
  const config = home?.wasteReminders || {}, devices = config.devices || [], targets = wasteTargets(hass);
  const set = (key, value) => setHome("wasteReminders", { ...config, [key]: value });
  const toggle = (on, update) => html`<input type="checkbox" .checked=${on} @change=${e => update(e.currentTarget.checked)}>`;
  const clock = (key, label) => field(label, html`<input type="time" .value=${config[key] || "18:00"}
    @change=${e => set(key, e.currentTarget.value || "18:00")}>`);
  return html`
    ${field(t("Afvalherinneringen inschakelen"), toggle(!!config.enabled, on => set("enabled", on)),
      t("Bij Opslaan maakt HaCasa ontbrekende automatiseringen aan in Home Assistant."))}
    ${config.enabled ? html`
      ${field(t("Buitenzetten"), toggle(config.out !== false, on => set("out", on)))}
      ${config.out !== false ? clock("outTime", t("Tijd op de avond vóór de ophaling")) : nothing}
      ${field(t("Weer binnenzetten"), toggle(config.in !== false, on => set("in", on)))}
      ${config.in !== false ? clock("inTime", t("Tijd op de ophaaldag")) : nothing}
      ${targets.length ? targets.map(id => field(hass.services.notify[id]?.name || id.slice("mobile_app_".length).replaceAll("_", " "),
        toggle(devices.includes(id), on => set("devices", on ? [...devices, id] : devices.filter(d => d !== id)))))
        : field(t("Meldingsapparaten"), html`<span>${t("Geen apparaten met de Home Assistant-app gevonden.")}</span>`)}
      ${streams.map(w => field(w.label || hass.states[w.entity]?.attributes?.friendly_name || w.entity,
        toggle(w.reminders !== false, on => setHome("waste", home.waste.map(row => row === w ? { ...w, reminders: on } : row))),
        t("Herinneringen voor deze afvalstroom")))}
    ` : nothing}
  `;
}
