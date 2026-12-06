import { test, expect } from "@playwright/test";

test("the home screen renders upcoming calendar dates and can open More", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date(2026, 11, 6, 12));
  await page.goto("/tests/header.html");
  await page.waitForFunction(() => window.panel?.home);
  await page.evaluate(() => {
    const panel = window.panel;
    panel.loadEvents = async () => {};
    panel.userConfig = { ...panel.userConfig, home: { calendars: ["calendar.test"] } };
    panel.applyConfig();
    panel.events = [
      { summary: "Race vanmiddag", start: new Date(2026, 11, 6, 14), end: new Date(2026, 11, 6, 16) },
      { summary: "Melders testen", start: new Date(2027, 0, 2), end: new Date(2027, 0, 3), allDay: true },
    ];
  });

  const card = page.locator(".strip .card").filter({ hasText: "Race vanmiddag" });
  await expect(card).toBeVisible();
  await expect(card.locator(".lbl.mob")).toBeVisible();
  await expect(card.locator(".lbl.mob")).toContainText("2 jan");
  await expect(page.locator("hacasa-nova-header .bg").first()).toBeAttached();
  await page.locator("a.more:visible, button.more:visible").first().click();
  await expect(page.locator(".popup .pages").getByText("Sensoren")).toBeVisible();
  await page.locator(".overlay [data-close]:visible").first().click();

  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(card.locator(".subc")).toBeVisible();
  await expect(card.locator(".subc b")).toHaveText("2 jan hele dag");
  expect(errors).toEqual([]);
});
