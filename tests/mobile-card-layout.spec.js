import { test, expect } from "@playwright/test";

test("mobile room cards keep brightness and playback controls inside their tiles", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tests/header.html");
  await page.waitForFunction(() => window.panel?.home);
  await page.evaluate(() => {
    const panel = window.panel;
    const playerId = "media_player.speaker";
    const player = panel.hass.states[playerId];
    panel.hass = {
      ...panel.hass,
      states: {
        ...panel.hass.states,
        [playerId]: {
          ...player,
          attributes: { ...player.attributes, media_title: "S6 · E5 · Outlander [NL] [S06E05] — A long episode title" },
        },
      },
    };
    panel.userConfig = {
      ...panel.userConfig,
      groups: [{
        id: "lighting",
        name: "Sfeerverlichting met een lange naam",
        room: "living_room",
        size: "m",
        members: ["light.floor_lamp", "light.ceiling_light_living_room", "light.spots_tv_meubel", "light.ceiling_light_kitchen", "light.counter"],
      }],
      cards: { "group:lighting": { bottom: "steps" } },
      pages: { living_room: { add: [playerId] } },
    };
    panel.applyConfig();
    panel.route = { path: "/living_room", prefix: "" };
  });

  const group = page.locator(".strip .card.group.tiles.lane");
  await expect(group.locator(".gtiles.more button")).toHaveCount(5);
  await expect(group.locator(".steps button")).toHaveText(["25", "50", "75", "100"]);
  expect(await group.evaluate(card => {
    const bounds = selector => card.querySelector(selector).getBoundingClientRect();
    return bounds(".steps").top - bounds(".gtiles button").bottom >= 6
      && bounds(".steps button").bottom < card.getBoundingClientRect().bottom;
  })).toBe(true);

  const media = page.locator(".strip .card.media").filter({ hasText: "A long episode title" });
  await expect(media.locator(".prog")).toBeAttached();
  await expect(media.locator(".n")).toHaveCSS("white-space", "nowrap");
  expect(await media.evaluate(card => {
    const bounds = selector => card.querySelector(selector).getBoundingClientRect();
    return bounds(".s").bottom <= bounds(".prog").top
      && bounds(".prog").bottom < bounds(".ctl").top
      && bounds(".ctl").bottom < card.getBoundingClientRect().bottom;
  })).toBe(true);

  const bottomInset = locator => locator.evaluate(card => {
    const button = card.querySelector(".steps button, .ctl button");
    return card.getBoundingClientRect().bottom - button.getBoundingClientRect().bottom;
  });
  expect(await bottomInset(group)).toBeCloseTo(await bottomInset(media), 0);
});
