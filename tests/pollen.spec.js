import { test, expect } from "@playwright/test";

for (const width of [390, 1280]) {
  test(`pollen totals and conditional details update live at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/tests/header.html");
    await page.waitForFunction(() => window.panel?.home);
    await page.evaluate(async () => {
      const panel = window.panel;
      const states = {};
      for (const species of ["trees", "grass", "weeds", "Berk", "Hazelaar"]) {
        const entity_id = `sensor.synthetic_${species.toLowerCase()}`;
        states[entity_id] = {
          entity_id, state: "1",
          attributes: {
            friendly_name: `Pollen ${species} pollen (Kleenex)`, pollen_species: species,
            data_source: "Kleenex Pollen Radar / Scottex", state_tomorrow: 1,
          },
        };
      }
      panel.userConfig = {
        ...panel.userConfig, wxAnim: "outside", outPollen: Object.keys(states),
        home: { ...panel.userConfig.home, weather: "weather.home" },
      };
      panel.applyConfig();
      panel.hass = { ...panel.hass, states: { ...panel.hass.states, ...states } };
      await panel.updateComplete;
      panel.openPopup({ type: "weather" });
    });
    const table = page.locator(".popup .pollen");
    await expect(table.locator("span")).toHaveText(["Bomen", "Grassen", "Kruiden"]);
    await expect(table).not.toContainText("Kleenex");
    await expect(table).not.toContainText("Pollen trees");
    await page.evaluate(() => window.setState("2", "sensor.synthetic_berk"));
    await expect(table.locator("span")).toHaveText(["Bomen", "Grassen", "Kruiden", "Berk"]);
    await expect(table.locator("b").last()).toHaveText("matig");
    await page.evaluate(async () => {
      const panel = window.panel;
      const original = panel.hass.states["sensor.synthetic_berk"];
      panel.hass = {
        ...panel.hass,
        states: { ...panel.hass.states, [original.entity_id]: { ...original, state: "1", attributes: { ...original.attributes, state_tomorrow: 3 } } },
      };
      await panel.updateComplete;
    });
    await expect(table.locator("span")).toHaveText(["Bomen", "Grassen", "Kruiden", "Berk"]);
    await expect(table.locator("em").last()).toHaveText("hoog");
    await table.screenshot({ path: `test-results/pollen-alert-${width}.png` });
    await page.evaluate(async () => {
      const panel = window.panel;
      const original = panel.hass.states["sensor.synthetic_berk"];
      panel.hass = {
        ...panel.hass,
        states: { ...panel.hass.states, [original.entity_id]: { ...original, attributes: { ...original.attributes, state_tomorrow: 1 } } },
      };
      await panel.updateComplete;
    });
    await expect(table.locator("span")).toHaveText(["Bomen", "Grassen", "Kruiden"]);
    await table.screenshot({ path: `test-results/pollen-low-${width}.png` });
  });
}
