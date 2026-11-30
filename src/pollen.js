import { kleenexSources } from "./kleenex-pollen.js";

const GROUPS = ["trees", "grass", "weeds"];
const GROUP_NAMES = {
  nl: { trees: "Bomen", grass: "Grassen", weeds: "Kruiden", poaceae: "Grassen" },
  en: { trees: "Trees", grass: "Grasses", weeds: "Weeds", poaceae: "Grasses" },
};
const valid = state => state && !["unknown", "unavailable"].includes(state.state);
const number = value => value == null || value === "" || typeof value === "boolean" || !Number.isFinite(Number(value)) ? null : Number(value);
const kleenex = state => state.attributes?.pollen_provider === "kleenex_pollenradar"
  || state.attributes?.data_source === "Kleenex Pollen Radar / Scottex";

export function pollenSources(states, entities = {}, selection, preferred) {
  if (Array.isArray(selection) && !selection.length && !preferred) return [];
  const selected = Array.isArray(selection) ? selection : [];
  const native = kleenexSources(states, entities, preferred || selected.find(id => entities[id]?.platform === "kleenex_pollenradar"));
  const manual = selected.some(id => states[id] && !kleenex(states[id]) && entities[id]?.platform !== "kleenex_pollenradar" && entities[id]?.platform !== "hacasa_bridge");
  if (native.length && (preferred || !manual)) return native;
  if (Array.isArray(selection)) return selection;
  const bridge = Object.values(states).filter(state => state.entity_id?.startsWith("sensor.") && kleenex(state) && state.attributes.pollen_species).map(state => state.entity_id);
  return bridge.length ? bridge : Object.values(entities || {}).filter(entity => entity.platform === "dwd_pollenflug" && states[entity.entity_id]).map(entity => entity.entity_id);
}

export function pollenCards(states, language = "en", allStates = {}) {
  const labels = GROUP_NAMES[language.split(/[-_]/)[0]] || GROUP_NAMES.en;
  const speciesGroups = new Map();
  const legacy = {
    trees: ["hazelaar", "iep", "pijnboom", "els", "populier", "eik", "plataan", "berk", "cipres"],
    grass: ["poaceae"], weeds: ["bijvoet", "ganzevoet", "ganzenvoet", "ambrosia", "brandnetel"],
  };
  for (const group of GROUPS) for (const species of legacy[group]) speciesGroups.set(species, group);
  for (const state of states.filter(Boolean)) {
    const attributes = state.attributes || {};
    const group = attributes.pollen_group || attributes.pollen_species;
    if (!GROUPS.includes(group)) continue;
    const source = allStates[attributes.source_entity];
    const details = source?.attributes?.details;
    if (Array.isArray(details)) for (const detail of details) if (detail.name) speciesGroups.set(String(detail.name).toLowerCase(), group);
  }
  const totals = new Map(), details = [];
  for (const state of states) {
    if (!state) continue;
    const attributes = state.attributes || {};
    const species = String(attributes.pollen_species || "");
    const group = attributes.pollen_group || (GROUPS.includes(species) ? species : speciesGroups.get(species.toLowerCase()));
    const row = { name: pollenLabel(state, language), today: valid(state) ? number(state.state) : null, tomorrow: valid(state) || attributes.pollen_forecast_available === true ? number(attributes.state_tomorrow) : null, details: [] };
    if (kleenex(state) && (attributes.pollen_kind === "total" || (!attributes.pollen_kind && GROUPS.includes(species)))) {
      totals.set(group, { ...row, name: labels[group] || row.name, group });
    } else if (kleenex(state)) {
      if (row.today >= 2 || row.tomorrow >= 2) details.push({ ...row, group });
    } else if (row.today > 0 || row.tomorrow > 0) details.push(row);
  }
  details.sort((left, right) => Math.max(right.today ?? 0, right.tomorrow ?? 0) - Math.max(left.today ?? 0, left.tomorrow ?? 0) || left.name.localeCompare(right.name, language));
  for (const row of details) {
    if (row.group && !totals.has(row.group)) totals.set(row.group, { name: labels[row.group], group: row.group, today: null, tomorrow: null, details: [] });
    if (totals.has(row.group)) totals.get(row.group).details.push(row);
  }
  return [...GROUPS.filter(group => totals.has(group)).map(group => totals.get(group)), ...details.filter(row => !totals.has(row.group))];
}

export function pollenLabel(state, language = "en") {
  const attributes = state.attributes || {};
  if (typeof attributes.pollen_display_name === "string" && attributes.pollen_display_name.trim()) return attributes.pollen_display_name.trim();
  if (kleenex(state) && attributes.pollen_species) {
    const species = String(attributes.pollen_species).trim();
    const labels = GROUP_NAMES[language.split(/[-_]/)[0]] || GROUP_NAMES.en;
    if (GROUPS.includes(species)) return labels[species];
    if (species.toLowerCase() === "poaceae") return labels.poaceae;
    return species.charAt(0).toUpperCase() + species.slice(1);
  }
  return attributes.friendly_name || state.entity_id;
}

export function pollenRows(states, language = "en") {
  const totals = [], details = [], other = [];
  for (const state of states) {
    if (!valid(state)) continue;
    const today = number(state.state), tomorrow = number(state.attributes?.state_tomorrow);
    if (today == null) continue;
    const row = { name: pollenLabel(state, language), today, tomorrow };
    if (kleenex(state)) {
      const group = state.attributes.pollen_group || state.attributes.pollen_species;
      const total = state.attributes.pollen_kind === "total"
        || (!state.attributes.pollen_kind && GROUPS.includes(state.attributes.pollen_species));
      if (total) totals.push({ row, order: GROUPS.indexOf(group) });
      else if (today >= 2 || (tomorrow != null && tomorrow >= 2)) details.push(row);
    } else if (today > 0 || (tomorrow != null && tomorrow > 0)) other.push(row);
  }
  const strongest = (left, right) => Math.max(right.today, right.tomorrow ?? 0) - Math.max(left.today, left.tomorrow ?? 0)
    || right.today - left.today || left.name.localeCompare(right.name, language);
  totals.sort((left, right) => left.order - right.order);
  details.sort(strongest);
  other.sort((left, right) => right.today - left.today || (right.tomorrow ?? 0) - (left.tomorrow ?? 0));
  return [...totals.map(item => item.row), ...details, ...other];
}
