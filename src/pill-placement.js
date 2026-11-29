export const pillPlacement = pill => ["header", "both"].includes(pill.placement) ? pill.placement : "pill";

export const pillInPlacement = (pill, placement) => pillPlacement(pill) === placement || pillPlacement(pill) === "both";

const number = value => (typeof value === "number" || typeof value === "string" && value.trim() !== "") && Number.isFinite(Number(value)) ? Number(value) : null;
const present = value => value !== undefined && value !== null && value !== "";

export function pillThreshold(pill, states) {
  const hasBelow = present(pill.thresholdBelow), hasAbove = present(pill.thresholdAbove);
  if (!hasBelow && !hasAbove) return { configured: false, valid: true, visible: true };
  const below = number(pill.thresholdBelow), above = number(pill.thresholdAbove);
  const valid = (!hasBelow || below !== null) && (!hasAbove || above !== null) && !(hasBelow && hasAbove && below >= above);
  const value = number(states?.[pill.entity]?.state);
  return { configured: true, valid, visible: valid && value !== null && (hasBelow && value < below || hasAbove && value > above) };
}
