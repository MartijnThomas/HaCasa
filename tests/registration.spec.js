import { test, expect } from "@playwright/test";

test("header registers independently even when another fork already owns its element", async ({ page }) => {
  await page.goto("/tests/empty.html");
  const registered = await page.evaluate(async () => {
    class ExistingFork extends HTMLElement {}
    customElements.define("hacasa-nova-fork", ExistingFork);
    await import("/dist-header/hacasa-nova-header.js");
    return {
      originalUnchanged: customElements.get("hacasa-nova-fork") === ExistingFork,
      headerAvailable: !!customElements.get("hacasa-nova-header"),
      headerCardAvailable: !!customElements.get("hacasa-nova-header-card"),
    };
  });
  expect(registered).toEqual({ originalUnchanged: true, headerAvailable: true, headerCardAvailable: true });
});

test("home and room settings remain available after the fork bundle loaded first", async ({ page }) => {
  await page.goto("/tests/header.html?forkFirst");
  await page.waitForFunction(() => window.panel?.home);
  expect(await page.evaluate(() => customElements.get("hacasa-nova-header") !== customElements.get("hacasa-nova-fork"))).toBe(true);
  for (const key of ["home", "living_room"]) {
    await page.evaluate(pageKey => window.panel.openPopup({ type: "page", key: pageKey }), key);
    const heading = page.locator(".header-sensor-settings .sh");
    await expect(heading).toContainText("Extra kopwaarden");
    await expect(heading.getByText("Fork", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Kopwaarde toevoegen", exact: true })).toBeVisible();
  }
});

test("header settings show a distinguishable version", async ({ page }) => {
  await page.goto("/tests/header.html");
  await page.waitForFunction(() => window.panel?.home);
  await page.evaluate(() => { window.panel.route = { path: "/-/settings", prefix: "" }; });
  const release = process.env.GITHUB_REF_NAME?.match(/^header-.+-(\d+)$/)?.[1];
  const stamp = ["3.2.0-beta.5-header", release && `r${release}`, process.env.GITHUB_SHA?.slice(0, 7)].filter(Boolean).join(" · ");
  await expect(page.locator(".phead")).toContainText(stamp);
});
