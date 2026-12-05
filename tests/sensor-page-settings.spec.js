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
  const picker = settings.getByLabel("Sensor toevoegen");
  await expect(picker.locator('option[value="sensor.living_room_co2"]')).toHaveCount(1);
  await settings.getByRole("searchbox", { name: "Sensoren zoeken" }).clear();
  await picker.selectOption("sensor.living_room_co2");
  await expect(picker.locator('option[value="sensor.living_room_co2"]')).toHaveCount(0);
  await expect(picker).toHaveValue("");
  await picker.selectOption("sensor.processor_temperature");
  await picker.selectOption("binary_sensor.polestar_charging");
  await picker.selectOption("update.shelly_plug_firmware");
  await settings.getByRole("button", { name: "Opslaan" }).click();

  await expect(temperature).toHaveCount(0);
  await expect(co2).toBeVisible();
  await expect(co2).toContainText("940 ppm");
  const roomName = await page.evaluate(() => window.panel.rooms.find(room => room.id === "living_room").name);
  await expect(content.locator(".sblk").filter({ has: page.locator(".srow").filter({ hasText: "Living room CO2" }) }).locator("h3")).toContainText(roomName);
  await content.getByRole("button", { name: "Per soort" }).click();
  await expect(temperature).toHaveCount(0);
  await expect(co2).toBeVisible();
  for (const [title, sensorName] of [
    ["Luchtkwaliteit", "Living room CO2"],
    ["Temperatuur", "Processor temperature"],
    ["Status", "Polestar Charging"],
    ["Updates", "Shelly Plug Firmware"],
  ]) {
    const section = content.locator(".sblk").filter({ has: page.getByRole("heading", { name: title, exact: true }) });
    await expect(section.locator(".srow").filter({ hasText: sensorName })).toBeVisible();
  }
  expect(await page.evaluate(() => window.panel.rooms.find(room => room.id === "living_room").ents.temp.map(e => e.id))).toContain("sensor.living_room_temperature");

  await open();
  await expect(sensor).not.toBeChecked();
  await sensor.check();
  await settings.getByRole("button", { name: "Verwijder Living room CO2" }).click();
  await settings.getByRole("button", { name: "Opslaan" }).click();
  await expect(temperature).toBeVisible();
  await expect(co2).toHaveCount(0);
});

test("Kiezen hides and restores items using the same settings as the sensor editor", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tests/header.html");
  await page.waitForFunction(() => window.panel?.home);
  await page.evaluate(async () => {
    const panel = window.panel;
    panel.route = { path: "/-/sensoren", prefix: "" };
    await window.setState("unavailable", "light.floor_lamp");
    await panel.savePage("__sensoren__", { add: ["sensor.living_room_co2"] });
  });

  const content = page.locator(".page");
  const temperature = content.locator(".srow").filter({ hasText: "Living room temperature" });
  const co2 = content.locator(".srow").filter({ hasText: "Living room CO2" });
  const update = content.locator(".srow").filter({ hasText: "Shelly Plug" });
  const offline = content.locator(".srow").filter({ hasText: "Floor lamp" });
  const choose = content.getByRole("button", { name: "Kiezen", exact: true });
  const done = content.getByRole("button", { name: "Klaar", exact: true });
  const hide = row => row.getByRole("button", { name: "Verbergen", exact: true });
  const show = row => row.getByRole("button", { name: "Tonen", exact: true });

  await choose.click();
  await expect(hide(offline)).toBeVisible();
  await hide(offline).click();
  await expect(show(offline)).toBeVisible();
  for (const pill of [hide(temperature), show(offline)]) {
    expect(await pill.evaluate(button => {
      const bounds = button.getBoundingClientRect();
      const icon = button.querySelector("ha-icon").getBoundingClientRect();
      const text = document.createRange();
      text.selectNodeContents(button);
      const content = text.getBoundingClientRect();
      return icon.left >= bounds.left && content.right <= bounds.right;
    })).toBe(true);
  }
  await hide(temperature).click();
  await expect(show(temperature)).toBeVisible();
  await hide(co2).click();
  await expect(show(co2)).toBeVisible();
  await hide(update).click();
  await expect(show(update)).toBeVisible();
  await done.click();
  await expect(temperature).toHaveCount(0);
  await expect(co2).toHaveCount(0);
  await expect(update).toHaveCount(0);
  await expect(offline).toHaveCount(0);

  await page.locator("a.more:visible, button.more:visible").first().click();
  await page.locator(".popup .pages a").filter({ hasText: "Sensoren bewerken" }).click();
  const settings = page.locator(".sensor-page-settings");
  await expect(settings.getByRole("checkbox", { name: /Living room temperature/ })).not.toBeChecked();
  await settings.getByRole("button", { name: "Annuleren" }).click();

  await content.getByRole("button", { name: "Per soort" }).click();
  await choose.click();
  await show(offline).click();
  await expect(hide(offline)).toBeVisible();
  await show(temperature).click();
  await expect(hide(temperature)).toBeVisible();
  await show(co2).click();
  await expect(hide(co2)).toBeVisible();
  await show(update).click();
  await expect(hide(update)).toBeVisible();
  await done.click();
  await expect(temperature).toBeVisible();
  await expect(co2).toBeVisible();
  await expect(update).toBeVisible();
});
