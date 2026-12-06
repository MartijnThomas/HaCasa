import { test, expect } from "@playwright/test";

test("None hides either header reading independently without changing the home average", async ({ page }) => {
  await page.goto("/tests/header.html");
  await page.waitForFunction(() => window.panel?.home);
  const header = page.locator(".title .temp");
  const popup = page.locator(".popup");
  const reading = label => popup.locator("label.f").filter({ has: page.getByText(label, { exact: true }) }).locator("select");
  const save = () => popup.getByRole("button", { name: "Opslaan", exact: true }).click();
  const open = key => page.evaluate(key => window.panel.openPopup({ type: "page", key }), key);

  await expect(header).toContainText("binnen");
  await expect(header).toContainText("luchtvochtigheid");
  const before = await header.textContent();

  await page.evaluate(() => { window.panel.route = { path: "/living-room", prefix: "" }; });
  await open("living_room");
  await reading("Luchtvochtigheid").selectOption({ label: "Geen" });
  await save();
  await expect(header).toContainText("binnen");
  await expect(header).not.toContainText("luchtvochtigheid");
  await open("living_room");
  await expect(reading("Luchtvochtigheid")).toHaveValue("none");
  await popup.getByRole("button", { name: "Annuleren", exact: true }).click();

  await page.evaluate(() => { window.panel.route = { path: "/", prefix: "" }; });
  await expect(header).toHaveText(before);
  await open("home");
  const temperature = reading("Temperatuur");
  await temperature.selectOption({ label: "Geen" });
  await save();
  await expect(header).not.toContainText("binnen");
  await expect(header).toContainText("luchtvochtigheid");
  await open("home");
  await expect(temperature).toHaveValue("none");
  await temperature.selectOption("");
  await save();
  await expect(header).toContainText("binnen");
});
