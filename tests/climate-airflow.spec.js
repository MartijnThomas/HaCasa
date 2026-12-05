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

test("popup controls stay still on hover and the rail commits only after release", async ({ page }) => {
  await page.goto("/tests/header.html");
  await page.waitForFunction(() => window.panel?.home);
  await page.evaluate(id => {
    const panel = window.panel;
    window.temperatureCalls = [];
    panel.call = (...args) => window.temperatureCalls.push(args);
    panel.openPopup({ type: "climate", s: panel.hass.states[id] });
  }, entityId);

  const controls = page.locator(".climate-detail");
  await expect(controls).toBeVisible();
  // Measure after the popup has finished its entrance animation.
  await controls.evaluate(el => Promise.all(el.closest(".popup").getAnimations().map(animation => animation.finished)));
  const before = await controls.boundingBox();
  await controls.locator(".s").hover();
  await expect(controls).toHaveCSS("transform", "none");
  expect(await controls.boundingBox()).toEqual(before);

  const rail = controls.locator(".rail");
  const box = await rail.boundingBox();
  const x = box.x + box.width / 2;
  await page.mouse.move(x, box.y + box.height * 0.65);
  await page.mouse.down();
  await page.mouse.move(x, box.y + box.height * 0.42, { steps: 30 });
  await expect(rail.locator("b")).not.toHaveAttribute("data-v", "21.5");
  expect(await page.evaluate(() => window.temperatureCalls)).toEqual([]);
  const preview = Number(await rail.locator("b").getAttribute("data-v"));
  await page.mouse.up();
  expect(await page.evaluate(() => window.temperatureCalls)).toEqual([
    ["climate", "set_temperature", { entity_id: entityId, temperature: preview }],
  ]);
});
