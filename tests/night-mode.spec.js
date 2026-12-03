import { test, expect } from "@playwright/test";

const camera = page => page.locator(".strip .card.cam");
const attention = page => page.locator(".strip .card").filter({ has: page.locator(".n", { hasText: /^Aandacht$/ }) });

test.beforeEach(async ({ page }) => {
  await page.goto("/tests/header.html");
  await page.waitForFunction(() => window.panel?.home);
  await page.evaluate(() => {
    const panel = window.panel, id = "input_select.synthetic_situation";
    panel.hass = { ...panel.hass, states: { ...panel.hass.states, [id]: { entity_id: id, state: "night", attributes: {} } } };
    panel.userConfig = { ...panel.userConfig, situations: true, situationEntity: id, pages: { home: { add: ["camera.living_room"] } } };
    panel.applyConfig();
  });
});

test("upstream night defaults keep cameras and respect per-card show/hide overrides", async ({ page }) => {
  await expect(camera(page)).toHaveCount(1);
  await expect(attention(page)).toHaveCount(0);
  await page.evaluate(async () => {
    await window.panel.saveCardSettings("camera.living_room", { night: "hide" });
    await window.panel.saveCardSettings("attention", { night: "show" });
  });
  await expect(camera(page)).toHaveCount(0);
  await expect(attention(page)).toHaveCount(1);
  await page.evaluate(() => window.setState("day", "input_select.synthetic_situation"));
  await expect(camera(page)).toHaveCount(1);
});

test("disabling night dimming preserves the full card list", async ({ page }) => {
  await page.evaluate(() => { window.panel.userConfig = { ...window.panel.userConfig, nightDim: false }; window.panel.applyConfig(); });
  await expect(camera(page)).toHaveCount(1);
  await expect(attention(page)).toHaveCount(1);
});

test("the upstream per-card night setting is editable and persists in existing fork settings", async ({ page }) => {
  await page.evaluate(() => window.panel.openPopup({ type: "cardcfg", key: "attention", form: true }));
  const field = page.locator(".fwrap .f").filter({ hasText: "’s Nachts" });
  await field.getByRole("button", { name: "tonen", exact: true }).click();
  await page.locator(".popup.cardf").getByRole("button", { name: "Opslaan", exact: true }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("mock:hacasa_nova_fork"))?.cards.attention.night)).toBe("show");
  await expect(attention(page)).toHaveCount(1);
});
