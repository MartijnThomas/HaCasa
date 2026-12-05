import { test, expect } from "@playwright/test";

test("sensor page settings hide, add and restore sensors without affecting rooms", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tests/header.html");
  await page.waitForFunction(() => window.panel?.home);
  await page.evaluate(() => { window.panel.route = { path: "/-/sensoren", prefix: "" }; });

  const content = page.locator(".page");
  const temperature = content.locator(".srow").filter({ hasText: "Living room temperature" });
  const co2 = content.locator(".srow").filter({ hasText: "Living room CO2" });
  const more = page.locator("a.more:visible, button.more:visible").first();
  const entry = page.locator(".popup .pages a").filter({ hasText: "Sensoren bewerken" });
  const open = async () => {
    await more.click();
    await expect(entry).toHaveCSS("cursor", "pointer");
    await entry.click();
  };
  const settings = page.locator(".sensor-page-settings");
  const sensor = settings.getByRole("checkbox", { name: /Living room temperature/ });

  await expect(content.getByRole("button", { name: "Pagina instellen" })).toHaveCount(0);
  await expect(temperature).toBeVisible();
  await expect(co2).toHaveCount(0);
  await open();
  await sensor.uncheck();
  await settings.getByRole("button", { name: "Annuleren" }).click();
  await expect(temperature).toBeVisible();

  await open();
  await sensor.uncheck();
  await settings.getByRole("searchbox", { name: "Sensoren zoeken" }).fill("living_room_co2");
  await settings.getByLabel("Sensor toevoegen").selectOption("sensor.living_room_co2");
  await settings.getByRole("button", { name: "Opslaan" }).click();

  await expect(temperature).toHaveCount(0);
  await expect(co2).toBeVisible();
  await expect(co2).toContainText("940 ppm");
  const roomName = await page.evaluate(() => window.panel.rooms.find(room => room.id === "living_room").name);
  await expect(content.locator(".sblk").filter({ has: page.locator(".srow").filter({ hasText: "Living room CO2" }) }).locator("h3")).toContainText(roomName);
  await content.getByRole("button", { name: "Per soort" }).click();
  await expect(temperature).toHaveCount(0);
  await expect(co2).toBeVisible();
  expect(await page.evaluate(() => window.panel.rooms.find(room => room.id === "living_room").ents.temp.map(e => e.id))).toContain("sensor.living_room_temperature");

  await open();
  await expect(sensor).not.toBeChecked();
  await sensor.check();
  await settings.getByRole("button", { name: "Verwijder Living room CO2" }).click();
  await settings.getByRole("button", { name: "Opslaan" }).click();
  await expect(temperature).toBeVisible();
  await expect(co2).toHaveCount(0);
});
