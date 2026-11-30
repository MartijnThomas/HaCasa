const GROUPS = ["trees", "grass", "weeds"];
const GROUP_NAMES = {
  nl: { trees: "Bomen", grass: "Grassen", weeds: "Kruiden", poaceae: "Grassen" },
  en: { trees: "Trees", grass: "Grasses", weeds: "Weeds", poaceae: "Grasses" },
};
const valid = state => state && !["unknown", "unavailable"].includes(state.state);
const number = value => value == null || value === "" || typeof value === "boolean" || !Number.isFinite(Number(value)) ? null : Number(value);
const kleenex = state => state.attributes?.pollen_provider === "kleenex_pollenradar"
  || state.attributes?.data_source === "Kleenex Pollen Radar / Scottex";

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
