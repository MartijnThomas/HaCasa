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
  await expect(card.locator(".mode:visible")).toHaveCount(6);
  await expect(card.locator(".climate-mode-row")).toHaveCSS("display", "flex");
  expect(await card.evaluate(el => {
    const rail = el.querySelector(".rail").getBoundingClientRect();
    const row = el.querySelector(".climate-mode-row").getBoundingClientRect();
    return { railInset: Math.abs(rail.bottom - row.bottom + 6) < 1, besideRail: row.right <= rail.left };
  })).toEqual({ railInset: true, besideRail: true });
  await expect(card).toBeVisible();
  await expect(card.locator(".airflow-controls")).toHaveCount(0);

  await page.evaluate(id => {
    const panel = window.panel;
    panel.openPopup({ type: "climate", s: panel.hass.states[id] });
  }, entityId);

  const popup = page.locator(".climate-popup");
  await expect(popup.getByRole("heading", { name: "Living room" })).toBeVisible();
  await expect(popup.locator(".climate-mode-row .mode:visible")).toHaveCount(6);
  const layout = await popup.evaluate(el => {
    const detail = el.querySelector(".climate-detail");
    const row = el.querySelector(".climate-mode-row");
    const buttons = Array.from(row.querySelectorAll("button"), button => button.getBoundingClientRect());
    const icon = detail.querySelector(".i");
    return {
      separate: detail.nextElementSibling === row,
      aligned: buttons.every(button => button.top === buttons[0].top),
      iconInside: icon.getBoundingClientRect().left >= detail.getBoundingClientRect().left,
      rowBelowRail: row.getBoundingClientRect().top >= detail.querySelector(".rail").getBoundingClientRect().bottom,
    };
  });
  expect(layout).toEqual({ separate: true, aligned: true, iconInside: true, rowBelowRail: true });
  await popup.locator(".rail .up").click();
  await popup.locator('.mode[data-mode="dry"]').click();
  await popup.getByRole("button", { name: "Koelen" }).click();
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

  const sensorId = "sensor.test_room_temperature";
  await page.evaluate(({ id, sensorId }) => {
    const panel = window.panel;
    panel.hass = { ...panel.hass, states: { ...panel.hass.states, [sensorId]: {
      entity_id: sensorId, state: "19.4", attributes: { device_class: "temperature", unit_of_measurement: "°C" },
    } } };
    panel.openPopup({ type: "climate", s: panel.hass.states[id], form: true });
  }, { id: entityId, sensorId });
  const settings = page.locator(".cardf");
  await settings.locator(".climate-mode-settings").getByRole("button", { name: "Koelen", exact: true }).click();
  await settings.locator(".f").filter({ hasText: "Ruimtetemperatuur" }).locator("select").selectOption(sensorId);
  await settings.getByRole("button", { name: "Opslaan", exact: true }).click();
  await expect(card.locator(".mode:visible")).toHaveCount(5);
  await expect(card.getByRole("button", { name: "Koelen" })).toHaveCount(0);
  await expect(card.locator(".s")).toHaveText("19.4°");
  await page.evaluate(id => {
    const panel = window.panel;
    panel.openPopup({ type: "climate", s: panel.hass.states[id] });
  }, entityId);
  await expect(popup.getByRole("button", { name: "Koelen" })).toBeVisible();
  await expect(popup.locator(".climate-detail .s")).toHaveText("19.4°");
  await page.evaluate(id => window.setState("unavailable", id), sensorId);
  await expect(popup.locator(".climate-detail .s")).toHaveText("20.8°");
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

test("climate status uses the full width without a rail on mobile and desktop", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tests/header.html");
  await page.waitForFunction(() => window.panel?.home);
  await page.evaluate(id => {
    const panel = window.panel;
    const entity = panel.hass.states[id];
    panel.hass = {
      ...panel.hass,
      states: {
        ...panel.hass.states,
        [id]: {
          ...entity,
          state: "off",
          attributes: { ...entity.attributes, temperature: null, hvac_action: "off" },
        },
      },
    };
    panel.userConfig = {
      ...panel.userConfig,
      pages: { ...panel.userConfig.pages, home: { add: ["climate"] } },
    };
    panel.applyConfig();
  }, entityId);

  const card = page.locator(".strip .card.climate");
  await expect(card).toBeVisible();
  await expect(card.locator(".n")).toBeHidden();
  await expect(card.locator(".rail")).toHaveCount(0);
  await expect(card.locator(".c")).toHaveText("Uit");
  expect(await card.evaluate(el => {
    const neighbor = el.parentElement.querySelector(".card:not(.climate)");
    const bounds = node => node.getBoundingClientRect();
    const [status, icon, temperature, foot, modes] = [".c", ".i", ".s", ".lbl", ".climate-mode-row"]
      .map(selector => bounds(el.querySelector(selector)));
    const inset = (node, right) => bounds(node).right - right;
    return {
      sameHeight: bounds(el).height === bounds(neighbor).height,
      statusAligned: inset(el, status.right) === inset(neighbor, bounds(neighbor.querySelector(".c")).right),
      tightTemperature: temperature.top - icon.bottom <= 6,
      footerFits: foot.bottom <= modes.top && modes.bottom < bounds(el).bottom,
    };
  })).toEqual({ sameHeight: true, statusAligned: true, tightTemperature: true, footerFits: true });

  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(card.locator(".n")).toBeVisible();
  expect(await card.evaluate(el => {
    const right = el.getBoundingClientRect().right;
    const inset = parseFloat(getComputedStyle(el).paddingLeft);
    const status = el.querySelector(".c").getBoundingClientRect();
    const scale = el.getBoundingClientRect().width / el.offsetWidth;
    return Math.abs(right - status.right - (inset + el.clientLeft) * scale);
  })).toBeLessThan(2);
});
