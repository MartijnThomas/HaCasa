import { test, expect } from "@playwright/test";

const entityId = "climate.living_room_living_room";

test("climate card and popup use the airflow modes offered by Home Assistant", async ({ page }) => {
  await page.goto("/tests/header.html");
  await page.waitForFunction(() => window.panel?.home);

  await page.evaluate(id => {
    const panel = window.panel;
    const entity = panel.hass.states[id];
    window.airflowCalls = [];
    panel.call = (...args) => window.airflowCalls.push(args);
    panel.hass = {
      ...panel.hass,
      states: {
        ...panel.hass.states,
        [id]: {
          ...entity,
          attributes: {
            ...entity.attributes,
            fan_modes: ["auto", "low", "high"],
            fan_mode: "low",
            swing_modes: ["off", "on"],
            swing_mode: "off",
          },
        },
      },
    };
    panel.userConfig = {
      ...panel.userConfig,
      pages: { ...panel.userConfig.pages, home: { add: ["climate"] } },
    };
    panel.applyConfig();
  }, entityId);

  const card = page.locator(".card.climate").first();
  const fan = card.getByRole("combobox", { name: "Ventilatorsnelheid" });
  await expect(fan).toHaveValue("low");
  await expect(card.getByRole("combobox", { name: "Horizontale luchtstroom" })).toHaveCount(0);
  await fan.selectOption("high");
  await expect(page.locator(".popup")).toHaveCount(0);

  await page.evaluate(id => {
    const panel = window.panel;
    const state = panel.hass.states[id];
    state.attributes.fan_mode = "high";
    state.attributes.swing_horizontal_modes = ["off", "on"];
    state.attributes.swing_horizontal_mode = "off";
    panel.openPopup({ type: "climate", s: state });
  }, entityId);

  const popup = page.locator(".popup");
  await expect(popup.getByRole("combobox", { name: "Ventilatorsnelheid" })).toHaveValue("high");
  await popup.getByRole("combobox", { name: "Verticale luchtstroom" }).selectOption("on");
  await popup.getByRole("combobox", { name: "Horizontale luchtstroom" }).selectOption("on");
  expect(await page.evaluate(() => window.airflowCalls)).toEqual([
    ["climate", "set_fan_mode", { entity_id: entityId, fan_mode: "high" }],
    ["climate", "set_swing_mode", { entity_id: entityId, swing_mode: "on" }],
    ["climate", "set_swing_horizontal_mode", { entity_id: entityId, swing_horizontal_mode: "on" }],
  ]);
});
