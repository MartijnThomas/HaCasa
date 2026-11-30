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
        ...panel.userConfig, wxAnim: "outside",
        home: { ...panel.userConfig.home, weather: "weather.home" },
      };
      delete panel.userConfig.outPollen;
      panel.applyConfig();
      panel.hass = { ...panel.hass, states: { ...panel.hass.states, ...states } };
      await panel.updateComplete;
      panel.openPopup({ type: "weather" });
    });
    const table = page.locator(".popup .wkpi");
    const titles = table.locator(".pollen-title");
    await expect(titles).toHaveText(["Pollen · Bomen", "Pollen · Grassen", "Pollen · Kruiden"]);
    await expect(table).not.toContainText("Kleenex");
    await expect(table).not.toContainText("Pollen trees");
    const initialHeight = await table.locator(".pollen-card").first().evaluate(card => card.getBoundingClientRect().height);
    await page.evaluate(() => window.setState("2", "sensor.synthetic_berk"));
    await expect(table.locator(".pollen-detail strong")).toHaveText(["Berk"]);
    await expect(table.locator(".pollen-card").first().locator(".pollen-detail small")).toHaveAttribute("aria-label", /vandaag matig/);
    expect(await table.locator(".pollen-card").first().evaluate(card => card.getBoundingClientRect().height)).toBe(initialHeight);
    await page.evaluate(async () => {
      const panel = window.panel;
      const original = panel.hass.states["sensor.synthetic_berk"];
      panel.hass = {
        ...panel.hass,
        states: { ...panel.hass.states, [original.entity_id]: { ...original, state: "1", attributes: { ...original.attributes, state_tomorrow: 3 } } },
      };
      await panel.updateComplete;
    });
    await expect(table.locator(".pollen-detail strong")).toHaveText(["Berk"]);
    await expect(table.locator(".pollen-detail em").last()).toHaveText("hoog");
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
    await expect(titles).toHaveText(["Pollen · Bomen", "Pollen · Grassen", "Pollen · Kruiden"]);
    await expect(table.locator(".pollen-detail")).toHaveCount(0);
    await table.screenshot({ path: `test-results/pollen-low-${width}.png` });
    await page.evaluate(() => window.setState("unavailable", "sensor.synthetic_trees"));
    await expect(table.locator(".pollen-card").first().locator("b")).toHaveText("—");
    await expect(titles).toHaveCount(3);
    await page.evaluate(async () => {
      const panel = window.panel;
      const original = panel.hass.states["sensor.synthetic_hazelaar"];
      const states = { ...panel.hass.states };
      for (const species of ["Hazelaar", "Iep", "Pijnboom", "Els", "Populier", "Eik", "Plataan", "Berk", "Cipres"]) {
        const entity_id = `sensor.synthetic_${species.toLowerCase()}`;
        states[entity_id] = { ...original, entity_id, state: "2", attributes: { ...original.attributes, pollen_species: species } };
      }
      panel.hass = { ...panel.hass, states };
      await panel.updateComplete;
    });
    const card = table.locator(".pollen-card").first();
    await expect(card.locator(".pollen-detail")).toHaveCount(9);
    expect(await card.evaluate(element => element.getBoundingClientRect().height)).toBe(initialHeight);
    const layout = await card.locator(".pollen-details").evaluate(element => ({
      scrolls: element.scrollHeight > element.clientHeight,
      borderLeft: getComputedStyle(element).borderLeftWidth,
      borderTop: getComputedStyle(element).borderTopWidth,
      fits: element.scrollWidth <= element.clientWidth,
    }));
    expect(layout).toEqual({ scrolls: true, borderLeft: "1px", borderTop: "0px", fits: true });
    expect(await card.locator(".pollen-summary").evaluate(element => element.scrollHeight <= element.clientHeight)).toBe(true);
    await card.locator(".pollen-details").focus();
    await page.keyboard.press("End");
    await expect.poll(() => card.locator(".pollen-details").evaluate(element => element.scrollTop)).toBeGreaterThan(0);
    await table.screenshot({ path: `test-results/pollen-scroll-${width}.png` });
  });
}

test("missing configured sources stay visible as unknown and an empty selection disables pollen", async ({ page }) => {
  await page.goto("/tests/header.html");
  await page.waitForFunction(() => window.panel?.home);
  await page.evaluate(async () => {
    const panel = window.panel;
    panel.userConfig = { ...panel.userConfig, outPollen: ["sensor.no_longer_exists"], home: { ...panel.userConfig.home, weather: "weather.home" } };
    panel.applyConfig();
    await panel.updateComplete;
    panel.openPopup({ type: "weather" });
  });
  const cards = page.locator(".popup .pollen-card");
  await expect(cards).toHaveCount(1);
  await expect(cards.locator("b")).toHaveText("—");
  await expect(cards).not.toContainText("laag");
  await page.evaluate(async () => {
    const panel = window.panel;
    panel.userConfig = { ...panel.userConfig, outPollen: [] };
    panel.applyConfig();
    await panel.updateComplete;
  });
  await expect(cards).toHaveCount(0);
});
