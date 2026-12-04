import { test, expect } from "@playwright/test";

const entityId = "climate.living_room_living_room";
test.use({ actionTimeout: 5000 });

test("climate popup shares the basic controls and adds only supported airflow controls", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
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
            hvac_modes: ["off", "dry", "fan_only", "heat", "auto", "cool"],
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
  await expect(card).toBeVisible();
  await expect(card.locator(".airflow-controls")).toHaveCount(0);

  await page.evaluate(id => {
    const panel = window.panel;
    panel.openPopup({ type: "climate", s: panel.hass.states[id] });
  }, entityId);

  const popup = page.locator(".climate-popup");
  await expect(popup.getByRole("heading", { name: "Living room" })).toBeVisible();
  await expect(popup.locator(".ctl.row .mode")).toHaveCount(4);
  await popup.locator(".rail .up").click();
  await popup.locator('.mode[title="dry"]').click();
  await popup.getByRole("combobox", { name: "Meer modi" }).selectOption("cool");
  const fan = popup.getByRole("combobox", { name: "Ventilator" });
  await expect(fan).toHaveValue("low");
  await fan.selectOption("high");
  const vertical = popup.getByRole("switch", { name: "Verticaal zwenken" });
  await expect(vertical).toHaveAttribute("aria-checked", "false");
  await vertical.click();
  await expect(popup.getByLabel("Horizontaal zwenken")).toHaveCount(0);

  await page.evaluate(id => {
    const panel = window.panel;
    const entity = panel.hass.states[id];
    const attributes = { ...entity.attributes, swing_horizontal_modes: ["left", "right", "off"], swing_horizontal_mode: "left" };
    panel.hass = { ...panel.hass, states: { ...panel.hass.states, [id]: { ...entity, attributes } } };
  }, entityId);

  await popup.getByRole("combobox", { name: "Horizontaal zwenken" }).selectOption("right");
  expect(await page.evaluate(() => window.airflowCalls)).toEqual([
    ["climate", "set_temperature", { entity_id: entityId, temperature: 22 }],
    ["climate", "set_hvac_mode", { entity_id: entityId, hvac_mode: "dry" }],
    ["climate", "set_hvac_mode", { entity_id: entityId, hvac_mode: "cool" }],
    ["climate", "set_fan_mode", { entity_id: entityId, fan_mode: "high" }],
    ["climate", "set_swing_mode", { entity_id: entityId, swing_mode: "on" }],
    ["climate", "set_swing_horizontal_mode", { entity_id: entityId, swing_horizontal_mode: "right" }],
  ]);
});
