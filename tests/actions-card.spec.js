import { test, expect } from "@playwright/test";

test("adds and edits a wrapped actions card and calls each configured Home Assistant action", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tests/header.html");
  await page.waitForFunction(() => window.panel?.home);
  await page.evaluate(() => {
    const panel = window.panel;
    window.actionCalls = [];
    panel.call = (...args) => window.actionCalls.push(args);
    panel.openPopup({ type: "add", key: "home" });
  });

  await page.locator(".addp .types a").filter({ hasText: "Actiekaart" }).click();
  const editor = page.locator(".action-card-editor");
  const buttonFields = editor.locator(".action-card-fields-row");
  const preview = editor.locator(".pvc .action-card");
  await expect(preview.getByRole("button", { name: "Naam", exact: true })).toBeDisabled();
  const definitions = [
    { label: "Netflix", entity: "media_player.tv", service: "media_player.select_source", source: "Netflix" },
    { label: "Lamp", entity: "light.floor_lamp" },
    { label: "Filmavond", entity: "script.movie_night" },
    { label: "Opnieuw", entity: "automation.lights" },
  ];
  for (const [i, def] of definitions.entries()) {
    if (i) await editor.getByRole("button", { name: "Actie toevoegen" }).click();
    const row = buttonFields.nth(i);
    await row.getByLabel("Naam", { exact: true }).fill(def.label);
    await expect(preview.getByRole("button", { name: def.label, exact: true })).toBeDisabled();
    await row.getByLabel("Entiteit", { exact: true }).fill(def.entity);
    if (def.service) await row.getByLabel("Actie", { exact: true }).fill(def.service);
    if (def.source) await row.getByLabel("Bron", { exact: true }).fill(def.source);
  }
  await editor.getByRole("button", { name: "Opslaan", exact: true }).click();
  const card = page.locator(".strip .action-card");
  await expect(card.getByRole("button")).toHaveText(definitions.map(d => d.label));
  expect(await card.getByRole("button").evaluateAll(buttons => new Set(buttons.map(b => b.offsetTop)).size)).toBeGreaterThan(1);
  for (const def of definitions) await card.getByRole("button", { name: def.label, exact: true }).click();
  expect(await page.evaluate(() => window.actionCalls)).toEqual([
    ["media_player", "select_source", { entity_id: "media_player.tv", source: "Netflix" }],
    ["light", "toggle", { entity_id: "light.floor_lamp" }],
    ["script", "turn_on", { entity_id: "script.movie_night" }],
    ["automation", "trigger", { entity_id: "automation.lights" }],
  ]);

  await page.evaluate(() => {
    const panel = window.panel;
    panel.openCardForm(panel.pageCfg("home").add.find(key => key.startsWith("actions:")));
  });
  await expect(buttonFields).toHaveCount(4);
  await page.setViewportSize({ width: 1440, height: 900 });
  const previewBounds = await preview.boundingBox();
  const fieldsBounds = await buttonFields.first().boundingBox();
  expect(previewBounds.x + previewBounds.width).toBeLessThan(fieldsBounds.x);
  await buttonFields.last().getByRole("button", { name: "Verwijderen", exact: true }).click();
  await editor.getByRole("button", { name: "Opslaan", exact: true }).click();
  await expect(card.getByRole("button")).toHaveCount(3);
});
