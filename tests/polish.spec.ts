import { expect, test } from "@playwright/test";

test("portal controls have comfortable hit areas and the menu becomes readable promptly", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  for (const control of [
    page.locator(".portal-wordmark"),
    page.getByRole("button", { name: "Menu", exact: true }),
    page.getByRole("link", { name: "Contact", exact: true }),
  ]) {
    const bounds = await control.boundingBox();
    expect(bounds?.height).toBeGreaterThanOrEqual(44);
    expect(bounds?.width).toBeGreaterThanOrEqual(44);
  }
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  const menu = page.getByRole("navigation", { name: "Portal sections", includeHidden: true });
  const last = menu.getByRole("button").last();
  await expect(last.locator(".portal-label")).toHaveCSS("opacity", "1", { timeout: 600 });
  await last.focus();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Menu", exact: true })).toBeFocused();
  await expect(menu).toHaveAttribute("inert", "");
  await expect(menu.getByRole("button")).toHaveCount(0);
});

test("Lab action stays the same width and confirms only manual refreshes", async ({ page }) => {
  let release = () => {};
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/status", async route => {
    await pending;
    await route.fulfill({ json: {
      status: "online", message: "Test system", accessLevel: "standard",
      environment: "test", timestamp: "2026-12-09T12:00:00.000Z",
    } });
  });
  await page.goto("/lab");
  await page.evaluate(() => document.fonts.ready);
  const loading = await page.getByRole("button", { name: "Loading..." }).boundingBox();
  release();
  const ready = page.getByRole("button", { name: "Ping API" });
  await expect(ready).toBeEnabled();
  const readyBounds = await ready.boundingBox();
  expect(readyBounds?.width).toBe(loading?.width);
  const check = ready.locator("svg.lucide-check");
  await expect(check).toHaveCSS("opacity", "0");
  await ready.click();
  await expect(page.getByRole("status")).toHaveText("Status refreshed.");
  await expect(check).toHaveCSS("opacity", "1");
  await expect(ready).toBeEnabled();
  await expect(check).toHaveCSS("opacity", "0");
  await page.unroute("**/api/status");
  await page.route("**/api/status", route => route.fulfill({ status: 503, json: { error: "Unavailable" } }));
  await ready.click();
  const retry = page.getByRole("button", { name: "Retry" });
  await expect(retry).toBeEnabled();
  expect((await retry.boundingBox())?.width).toBe(loading?.width);
});

test("press feedback keeps the portal scroll cue centered", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const cue = page.getByRole("button", { name: "Start somewhere" });
  await cue.hover();
  const before = await cue.boundingBox();
  if (!before) throw new Error("Missing scroll cue");
  await page.mouse.down();
  await expect(cue).toHaveCSS("scale", "0.96");
  const pressed = await cue.boundingBox();
  if (!pressed) throw new Error("Missing pressed scroll cue");
  expect(pressed.x + pressed.width / 2).toBeCloseTo(before.x + before.width / 2, 0);
  expect(pressed.y + pressed.height / 2).toBeCloseTo(before.y + before.height / 2, 0);
  await page.mouse.up();
});

test("coursework panels leave the interaction tree when closed and reopen without losing focus", async ({ page }) => {
  await page.goto("/academics");
  const control = page.getByRole("button", { name: /Systems, Control & Hardware/ });
  const id = await control.getAttribute("aria-controls");
  const panel = page.locator(`[id="${id}"]`);
  await control.click();
  await expect(panel).toHaveAttribute("inert", "");
  await expect(panel).toHaveAttribute("aria-hidden", "true");
  await expect(panel).toBeHidden();
  await control.click();
  await expect(panel).not.toHaveAttribute("inert");
  await expect(panel).toBeVisible();
  await expect(control).toBeFocused();
});

test("the closed portal menu tracks both scrolling and section jumps", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  await expect(menu).toHaveAccessibleDescription("Current section: Introduction");
  const nodes = menu.locator(".portal-wayfinder > span");
  await expect(nodes).toHaveCount(4);
  const writing = page.getByRole("region", { name: "Notes from the work, still taking shape." });
  await writing.evaluate(el => el.scrollIntoView({ block: "start" }));
  await expect(menu).toHaveAccessibleDescription("Current section: Writing");
  await expect(nodes.nth(2)).toHaveAttribute("data-current", "true");
  await menu.click();
  await page.getByRole("button", { name: "Learning", exact: true }).click();
  await expect(menu).toHaveAccessibleDescription("Current section: Learning");
  await expect(nodes.nth(1)).toHaveAttribute("data-current", "true");
  await expect(menu).toBeFocused();
});

test("project notes reverse from the keyboard without moving focus", async ({ page }) => {
  await page.goto("/schoolwork#autonomous-maze-solving-bot");
  const notes = page.locator("#autonomous-maze-solving-bot details");
  const toggle = notes.locator("summary");
  const arrow = toggle.locator("svg");
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(notes).toHaveAttribute("open");
  await page.keyboard.press("Space");
  await page.keyboard.press("Enter");
  await expect(notes.getByText("Takeaway", { exact: true })).toBeVisible();
  await expect(arrow).toHaveCSS("rotate", "90deg");
  await page.keyboard.press("Space");
  await expect(notes.getByText("Takeaway", { exact: true })).toBeHidden();
  await expect(arrow).not.toHaveCSS("rotate", "90deg");
  await expect(toggle).toBeFocused();
});
