import { domain } from "./util.js";

// Keep old card settings readable until an administrator saves the shared alarm settings.
export const configuredAlarmId = config => config.home?.alarmPanel === undefined ? config.home?.alarm : config.home.alarmPanel;

export function hacasaAlarm(hass, config) {
  const id = configuredAlarmId(config);
  const selected = id && hass.states[id];
  return selected || Object.values(hass.states).find(s => domain(s.entity_id) === "alarm_control_panel") || null;
}

export const alarmReadOnly = (config, id) => !!id
  && (config.home?.alarmReadOnly ?? config.alarmStatusOnly?.includes(id) ?? false);

export const alarmStatusOnly = (panel, id) => id === panel.home?.alarm?.entity_id && alarmReadOnly(panel.config, id);
