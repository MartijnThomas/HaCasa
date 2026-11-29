import { test, expect } from "@playwright/test";

const co2 = { id: "co2", entity: "sensor.living_room_co2", icon: "mdi:molecule-co2", text: "CO₂", showValue: true, placement: "header", thresholdAbove: 1000 };
const header = page => page.locator(".title .temp .header-indicators");
const row = page => page.locator(".title .tl > .pills");

test.beforeEach(async ({ page }) => {
  await page.goto("/tests/header.html");
  await page.waitForFunction(() => window.setPills && window.panel.home);
});

test("live threshold transitions, equality, unavailable and recovery", async ({ page }) => {
  await page.evaluate(config => window.setPills([config]), co2);
  await expect(header(page)).toHaveCount(0);
  await page.evaluate(() => window.setState("1201"));
  await expect(header(page)).toContainText("CO₂ 1201 ppm");
  await expect(row(page)).not.toContainText("CO₂");
  for (const state of ["1000", "unknown", "unavailable", ""]) {
    await page.evaluate(value => window.setState(value), state);
    await expect(header(page)).toHaveCount(0);
  }
  await page.evaluate(() => window.setState("1300"));
  await expect(header(page)).toContainText("1300 ppm");
  await page.evaluate(() => window.setState("800"));
  await expect(header(page)).toHaveCount(0);
});

test("legacy pills, both placement, hidden and existing conditions", async ({ page }) => {
  await page.evaluate(config => window.setPills([{ ...config, placement: undefined, thresholdAbove: undefined }]), co2);
  await expect(header(page)).toHaveCount(0);
  await expect(row(page)).toContainText("CO₂ 940 ppm");
  await page.evaluate(config => window.setPills([{ ...config, placement: "both", thresholdAbove: undefined }]), co2);
  await expect(header(page)).toContainText("940 ppm");
  await expect(row(page)).toContainText("940 ppm");
  await page.evaluate(config => window.setPills([{ ...config, thresholdAbove: 800, visEntity: "light.floor_lamp", visValue: "off" }]), co2);
  await expect(header(page)).toHaveCount(0);
  await page.evaluate(config => window.setPills([{ ...config, thresholdAbove: 800, hidden: true }]), co2);
  await expect(header(page)).toHaveCount(0);
});

test("template text and visibility still update", async ({ page }) => {
  await page.evaluate(async config => {
    await window.setPills([{ ...config, text: "{{ states('sensor.living_room_co2') }}", showValue: false, tplVisible: "{{ true }}", thresholdAbove: 800 }]);
    window.templateCallbacks.get("{{ states('sensor.living_room_co2') }}")({ result: "CO₂ 940 ppm" });
    window.templateCallbacks.get("{{ true }}")({ result: false });
    await window.panel.updateComplete;
  }, co2);
  await expect(header(page)).toHaveCount(0);
  await page.evaluate(async () => {
    window.templateCallbacks.get("{{ states('sensor.living_room_co2') }}")({ result: "CO₂ 1100 ppm" });
    window.templateCallbacks.get("{{ true }}")({ result: true });
    await window.panel.updateComplete;
  });
  await expect(header(page)).toContainText("CO₂ 1100 ppm");
});

test("lower thresholds and room scope work without weather", async ({ page }) => {
  await page.evaluate(async () => {
    await window.setPills([{ id: "humidity", entity: "sensor.living_room_humidity", text: "Vocht", showValue: true, placement: "header", thresholdBelow: 30 }], "living_room");
    window.panel.route = { path: "/living-room", prefix: "" };
    await window.panel.updateComplete;
  });
  await expect(header(page)).toHaveCount(0);
  await page.evaluate(() => window.setState("20", "sensor.living_room_humidity"));
  await expect(header(page)).toContainText("Vocht 20 %");
  await page.evaluate(async () => { window.panel.route = { path: "/", prefix: "" }; await window.panel.updateComplete; });
  await expect(header(page)).toHaveCount(0);
});

test("header actions work with pointer and keyboard", async ({ page }) => {
  await page.evaluate(async config => {
    window.actions = [];
    window.panel.moreInfo = entity => window.actions.push(entity);
    await window.setPills([{ ...config, thresholdAbove: 800 }]);
  }, co2);
  const button = header(page).getByRole("button");
  await button.click();
  await button.press("Enter");
  await button.press("Space");
  await expect.poll(() => page.evaluate(() => window.actions)).toEqual(Array(3).fill(co2.entity));
});

test("editor can save placement and zero thresholds in the fork settings", async ({ page }) => {
  await page.evaluate(async config => {
    await window.setPills([{ ...config, placement: undefined, thresholdAbove: undefined }]);
    window.panel.openPopup({ type: "pilledit", key: "home", pill: "co2" });
  }, co2);
  const editor = page.locator(".ped");
  await editor.getByRole("button", { name: "Bovenin", exact: true }).click();
  await editor.getByRole("spinbutton", { name: "Ondergrens", exact: true }).fill("0");
  await editor.getByRole("spinbutton", { name: "Ondergrens", exact: true }).blur();
  await editor.getByRole("spinbutton", { name: "Bovengrens", exact: true }).fill("1000");
  await editor.getByRole("spinbutton", { name: "Bovengrens", exact: true }).blur();
  await editor.getByRole("button", { name: "Klaar", exact: true }).click();
  await page.getByRole("button", { name: "Opslaan", exact: true }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("mock:hacasa_nova_fork"))?.pages.home.pills[0])).toMatchObject({ placement: "header", thresholdBelow: 0, thresholdAbove: 1000 });
});

test("individual indicators flow inline with humidity on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(config => window.setPills([
    { ...config, thresholdAbove: 800 },
    { ...config, id: "voc", text: "VOC", showValue: false, thresholdAbove: undefined },
  ]), co2);
  const boxes = await page.locator(".title .temp").evaluate(element => {
    const humidity = [...element.children].find(child => child.tagName === "SPAN" && child.textContent.includes("luchtvochtigheid"));
    const co2 = element.querySelector(".header-indicators button");
    return { humidity: humidity.getBoundingClientRect().toJSON(), co2: co2.getBoundingClientRect().toJSON() };
  });
  expect(Math.abs(boxes.humidity.y + boxes.humidity.height / 2 - boxes.co2.y - boxes.co2.height / 2)).toBeLessThan(2);
  expect(boxes.co2.left).toBeGreaterThan(boxes.humidity.right);
});

for (const width of [320, 390, 900, 1280]) {
  test(`header fits at ${width}px with multiple indicators and long labels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(config => window.setPills([
      { ...config, thresholdAbove: 800 },
      { ...config, id: "humidity", entity: "sensor.living_room_humidity", text: "Luchtvochtigheid", thresholdAbove: undefined },
      { ...config, id: "long", text: "Eenheelerglangeluchtkwaliteitsindicatorzonderwoordafbreking".repeat(2), thresholdAbove: undefined },
    ]), co2);
    await expect(header(page).getByRole("button")).toHaveCount(3);
    const bounds = await header(page).getByRole("button").evaluateAll(elements => elements.map(element => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, right: rect.right, scroll: element.scrollWidth, width: element.clientWidth };
    }));
    for (const boundsOfButton of bounds) {
      expect(boundsOfButton.left).toBeGreaterThanOrEqual(0);
      expect(boundsOfButton.right).toBeLessThanOrEqual(width);
      expect(boundsOfButton.scroll).toBeLessThanOrEqual(boundsOfButton.width + 1);
    }
  });
}
