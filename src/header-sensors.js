import { numericState, sensorThreshold } from "./sensor-threshold.js";

const LABELS = { carbon_dioxide: "CO₂", volatile_organic_compounds: "VOC", volatile_organic_compounds_parts: "VOC", pm25: "PM2.5", pm10: "PM10", pm1: "PM1", aqi: "AQI", nitrogen_dioxide: "NO₂", ozone: "O₃" };

export function headerReadings(hass, sensors = []) {
  return sensors.filter(sensor => sensor && !sensor.hidden).flatMap(sensor => {
    const state = hass.states[sensor.entity], value = numericState(state?.state);
    if (value === null || !sensorThreshold(sensor, hass.states).visible) return [];
    const label = sensor.label || LABELS[state.attributes.device_class] || state.attributes.friendly_name || sensor.entity;
    const unit = state.attributes.unit_of_measurement || "";
    const formatted = new Intl.NumberFormat(hass.locale?.language || hass.language || "en", { maximumFractionDigits: 2, useGrouping: false }).format(value);
    const measurement = formatted + (unit ? (/^[%°]/.test(unit) ? "" : " ") + unit : "");
    return [{ entity: sensor.entity, value, label, unit, text: `${measurement} ${label}` }];
  });
}

export function migrateHeaderSensors(config) {
  if (!config?.pages) return config;
  let next = config;
  for (const [key, page] of Object.entries(config.pages)) {
    const legacy = (page.pills || []).filter(pill => pill && ["header", "both"].includes(pill.placement) && pill.entity && !/\{[{%]/.test(pill.text || "") && !pill.visEntity && !pill.tplVisible);
    if (!legacy.length) continue;
    const current = key === "home" ? config.home?.headerSensors : page.headerSensors;
    const sensors = [...(current || [])];
    for (const pill of legacy) {
      const id = `legacy:${pill.id}`;
      if (!sensors.some(sensor => sensor.id === id)) sensors.push({ id, entity: pill.entity, label: pill.text || undefined, hidden: pill.hidden || undefined, thresholdBelow: pill.thresholdBelow, thresholdAbove: pill.thresholdAbove });
    }
    const pills = page.pills.filter(pill => !legacy.includes(pill) || pill.placement === "both").map(pill => {
      if (!legacy.includes(pill)) return pill;
      const { placement, ...ordinary } = pill;
      return ordinary;
    });
    const updated = { ...page, pills };
    if (key !== "home") updated.headerSensors = sensors;
    next = { ...next, pages: { ...next.pages, [key]: updated }, ...(key === "home" ? { home: { ...next.home, headerSensors: sensors } } : {}) };
  }
  return next;
}
