import assert from "node:assert/strict";
import { test } from "node:test";
import { pollenLabel, pollenRows, pollenCards, pollenSources } from "../src/pollen.js";

const make = (species, today = 1, tomorrow = 1) => ({
  entity_id: `sensor.synthetic_${species}`, state: String(today),
  attributes: {
    friendly_name: `Renamed Device ${species} pollen (Kleenex)`,
    pollen_species: species, data_source: "Kleenex Pollen Radar / Scottex",
    state_tomorrow: tomorrow,
  },
});
const totals = () => [make("weeds"), make("trees"), make("grass")];

test("bridge sources are discovered without a settings import, but explicit selections win", () => {
  const state = make("trees");
  const states = { [state.entity_id]: state };
  assert.deepEqual(pollenSources(states, {}), [state.entity_id]);
  assert.deepEqual(pollenSources(states, {}, []), []);
  assert.deepEqual(pollenSources(states, {}, ["sensor.chosen"]), ["sensor.chosen"]);
  assert.deepEqual(pollenSources({ "sensor.dwd": {} }, { dwd: { platform: "dwd_pollenflug", entity_id: "sensor.dwd" } }), ["sensor.dwd"]);
});

test("three cards contain only elevated details in their respective groups", () => {
  const cards = pollenCards([...totals(), make("Berk", 2), make("Poaceae", 1, 3), make("Ambrosia", 3), make("Hazelaar")], "nl");
  assert.deepEqual(cards.map(card => card.name), ["Bomen", "Grassen", "Kruiden"]);
  assert.deepEqual(cards.map(card => card.details.map(detail => detail.name)), [["Berk"], ["Grassen"], ["Ambrosia"]]);
  assert.equal(pollenCards([...totals(), make("Berk")], "nl")[0].details.length, 0);
});

test("missing totals and unavailable values never become low", () => {
  const cards = pollenCards([make("trees", "unavailable"), make("grass", "unknown"), make("weeds", 1, null)], "nl");
  assert.deepEqual(cards.map(card => card.today), [null, null, 1]);
  assert.deepEqual(cards.map(card => card.tomorrow), [null, null, null]);
  const orphan = pollenCards([make("Berk", 1, 3)], "nl")[0];
  assert.equal(orphan.name, "Bomen");
  assert.equal(orphan.today, null);
  assert.equal(orphan.details[0].tomorrow, 3);
});

test("source details and explicit metadata support new species without dropping unknown kinds", () => {
  const total = make("trees");
  total.attributes.source_entity = "sensor.source";
  const sources = { "sensor.source": { attributes: { details: [{ name: "New tree" }] } } };
  assert.equal(pollenCards([total, make("New tree", 2)], "nl", sources)[0].details[0].name, "New tree");
  const explicit = make("Different", 2);
  explicit.attributes.pollen_group = "weeds";
  assert.equal(pollenCards([explicit], "nl")[0].name, "Kruiden");
  assert.equal(pollenCards([make("Unrecognized", 2)], "nl")[0].name, "Unrecognized");
});

test("low pollen shows only the three totals in fixed order", () => {
  assert.deepEqual(pollenRows([...totals(), make("Berk"), make("Hazelaar")], "nl").map(row => row.name), ["Bomen", "Grassen", "Kruiden"]);
});

test("moderate or high today or tomorrow shows only those detail species", () => {
  for (const [today, tomorrow] of [[2, 1], [3, 1], [1, 2], [1, 3], [2, 3]]) {
    const rows = pollenRows([...totals(), make("Berk", today, tomorrow), make("Hazelaar")], "nl");
    assert.deepEqual(rows.map(row => row.name), ["Bomen", "Grassen", "Kruiden", "Berk"]);
    assert.equal(rows[3].today, today);
    assert.equal(rows[3].tomorrow, tomorrow);
  }
  assert.equal(pollenRows([...totals(), make("Berk", 1, 1)], "nl").length, 3);
});

test("names come from pollen metadata, not renamed devices", () => {
  assert.equal(pollenLabel(make("Berk"), "nl"), "Berk");
  assert.equal(pollenLabel(make("Poaceae"), "nl-NL"), "Grassen");
  assert.equal(pollenLabel(make("trees"), "en-US"), "Trees");
  const state = make("Berk");
  state.attributes.pollen_display_name = "Custom species";
  assert.equal(pollenLabel(state, "nl"), "Custom species");
});

test("unknown values do not become low or cause spurious alerts", () => {
  assert.deepEqual(pollenRows([null, make("Berk", "unavailable", 3), make("Berk", "unknown", 3), make("Berk", "nan", 3)], "nl"), []);
  assert.equal(pollenRows([make("Berk", 1, null)], "nl").length, 0);
  assert.equal(pollenRows([make("Berk", 2, null)], "nl")[0].tomorrow, null);
});

test("totals stay first and alerting details sort by worst day", () => {
  assert.deepEqual(pollenRows([...totals(), make("Berk", 2, 1), make("Hazelaar", 1, 3)], "nl").map(row => row.name), ["Bomen", "Grassen", "Kruiden", "Hazelaar", "Berk"]);
});

test("other pollen integrations preserve names and low-level visibility", () => {
  const state = { entity_id: "sensor.other", state: "1", attributes: { friendly_name: "Other provider", state_tomorrow: 0 } };
  assert.equal(pollenRows([state], "nl")[0].name, "Other provider");
  assert.equal(pollenRows([{ ...state, state: "0" }], "nl").length, 0);
});
