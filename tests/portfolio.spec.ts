import { expect, test } from "@playwright/test";

const status = {
  status: "online",
  message: "Test system",
  accessLevel: "standard",
  environment: "test",
  timestamp: "2026-11-21T03:00:00.000Z",
};

test("writing links to published Substack posts while keeping draft topics", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const writing = page.getByRole("region", { name: "Notes from the work, still taking shape." });
  await writing.scrollIntoViewIfNeeded();
  for (const [name, href] of [
    ["The Yes-Man - LLM Sycophancy", "https://kwasiakosa.substack.com/p/the-yes-man-llm-sycophancy"],
    ["Confidently Wrong - LLM Hallucination", "https://kwasiakosa.substack.com/p/confidently-wrong-learning-to-talk"],
  ]) {
    const link = writing.getByRole("link", { name, exact: true });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", href);
    await link.focus();
    await expect(link).toBeFocused();
  }
  await expect(writing.getByText("Draft: The Bouncer Problem — Agent Gateways", { exact: true })).toBeVisible();
  await expect(writing.getByText("Draft: The Forgetting Machine — LLM Blindspot", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("Building presents the engineering portfolio and Spaced Trainer as peer catalogue entries", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const building = page.getByRole("region", { name: "Project catalogue." });
  const catalogue = building.getByRole("list", { name: "Current projects" });
  for (const [title, slug] of [
    ["Interactive Engineering Portfolio", "engineering-portfolio"],
    ["Spaced Trainer", "spaced-trainer"],
  ]) {
    const item = catalogue.getByRole("listitem").filter({
      has: page.getByRole("heading", { name: title, level: 3, exact: true }),
    });
    const link = item.getByRole("link", { name: title, exact: true });
    await expect(link).toHaveAttribute("href", `/builds#${slug}`);
    await expect(link).toHaveCSS("text-decoration-line", "underline");
  }
  const browse = building.getByRole("link", { name: "Browse all builds" });
  await expect(browse).toHaveAttribute("href", "/builds");
  await expect(browse).toHaveCSS("text-decoration-line", "underline");
  await catalogue.getByRole("link", { name: "Interactive Engineering Portfolio" }).press("Enter");
  await expect(page).toHaveURL(/\/builds#engineering-portfolio$/);
  const entry = page.locator("article#engineering-portfolio");
  await expect(entry.getByRole("heading", { name: "Interactive Engineering Portfolio", level: 2 })).toBeVisible();
  const source = entry.getByRole("link", { name: "View source (opens in a new tab)" });
  await expect(source).toHaveAttribute("href", "https://github.com/Akosah285/engineering-portfolio");
  await expect(source).toHaveCSS("text-decoration-line", "underline");
  await expect(entry.locator(".project-arrival")).toBeVisible();
});

test("a Spaced Trainer link opens its build and the arrival marker follows browser history", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const project = page.getByRole("link", { name: "Spaced Trainer" });
  await expect(project).toHaveAttribute("href", "/builds#spaced-trainer");
  await project.click();
  await expect(page).toHaveURL(/\/builds#spaced-trainer$/);
  const entry = page.locator("article#spaced-trainer");
  await expect(entry.getByRole("heading", { name: "Spaced Trainer" })).toBeVisible();
  await expect(entry.getByRole("link", { name: /View source/ })).toHaveAttribute(
    "href",
    "https://github.com/Akosah285/spaced-learner",
  );
  await expect(entry.locator(".project-arrival")).toBeVisible();
  await page.evaluate(() => { location.hash = "green%2Dcircuit"; });
  await expect(page.locator("#green-circuit .project-arrival")).toBeVisible();
  await expect(entry.locator(".project-arrival")).toBeHidden();
  await page.goBack();
  await expect(entry.locator(".project-arrival")).toBeVisible();
  await page.evaluate(() => { location.hash = "%not-a-project"; });
  await expect(page.locator(".project-arrival:visible")).toHaveCount(0);
  await expect(entry.getByRole("heading")).toBeVisible();
});

test("journey theme can be switched and remembered", async ({ page }) => {
  await page.goto("/journey");
  const journey = page.getByRole("main");
  const toggle = page.getByRole("button", { name: "Dark mode" });
  await expect(journey).toHaveAttribute("data-theme", "light");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");

  await toggle.click();
  await expect(journey).toHaveAttribute("data-theme", "dark");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(journey).toHaveAttribute("data-theme", "dark");
  await expect(journey).toHaveCSS("background-color", "rgb(16, 28, 23)");
  await page.getByRole("link", { name: "Toolkit", exact: true }).click();
  await expect(page).toHaveURL(/#toolkit-heading$/);
  await page.goto("/builds");
  await expect(page.getByRole("main")).not.toHaveAttribute("data-theme");
  await page.goto("/journey");
  await expect(journey).toHaveAttribute("data-theme", "dark");

  await toggle.focus();
  await page.keyboard.press("Space");
  await expect(journey).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(journey).toHaveAttribute("data-theme", "light");
});

test("[prototype] original homepage preserves its readable charcoal theme in both system modes", async ({ page }) => {
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await page.goto("/?variant=current");
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(10, 10, 10)");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("color", "rgb(255, 255, 255)");
  }
});

test("portfolio uses its loaded display, reading and code fonts", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("body")).toHaveCSS("font-family", /inter/i);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("font-family", /space[ _]grotesk/i);
  await expect(page.locator("header a").first()).toHaveCSS("font-family", /jetbrains[ _]mono/i);
});

test("[prototype] original home hydrates without animation mismatch under reduced motion", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?variant=current");
  const hero = page.locator("section").filter({ has: page.getByRole("heading", { level: 1 }) });
  await expect(hero).toHaveCSS("transform", "none");
  await page.getByRole("link", { name: "Explore Builds", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Builds", exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("[prototype] compact homepage keeps highlight labels separate and footer links touchable", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/?variant=current");
  const heading = page.getByRole("heading", { name: "Selected Highlights" });
  const caption = page.getByText("One build, one school project");
  const headingBounds = await heading.boundingBox();
  const captionBounds = await caption.boundingBox();
  expect(headingBounds).not.toBeNull();
  expect(captionBounds).not.toBeNull();
  expect(captionBounds!.y).toBeGreaterThanOrEqual(headingBounds!.y + headingBounds!.height);
  for (const link of await page.locator("footer a").all()) {
    const bounds = await link.boundingBox();
    expect(bounds!.height).toBeGreaterThanOrEqual(44);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("[prototype] home highlights open separate build and schoolwork destinations", async ({ page }) => {
  await page.goto("/?variant=current");
  await page.getByRole("link", { name: /Green Circuit \(Personal Cloud Platform\)/ }).click();
  await expect(page).toHaveURL(/\/builds#green-circuit$/);
  await expect(page.getByRole("heading", { name: "Builds", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Autonomous Maze Solving Bot" })).toHaveCount(0);
  await page.goto("/?variant=current");
  await page.getByRole("link", { name: /Autonomous Maze Solving Bot/ }).click();
  await expect(page).toHaveURL(/\/schoolwork#autonomous-maze-solving-bot$/);
  await expect(page.getByRole("heading", { name: "Schoolwork", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Green Circuit (Personal Cloud Platform)" })).toHaveCount(0);
});

test("legacy work bookmarks still expose both project categories", async ({ page }) => {
  await page.goto("/work#autonomous-maze-solving-bot");
  await expect(page.locator("#autonomous-maze-solving-bot")).toBeVisible();
  await expect(page.locator("#green-circuit")).toBeAttached();
});

test("navigation explains private access and fits narrow screens", async ({ page, isMobile }) => {
  await page.goto("/builds");
  const navigation = page.getByRole("navigation", { name: "Main navigation" });
  if (isMobile) {
    await navigation.getByRole("button", { name: "Menu", exact: true }).click();
    await expect(navigation.getByRole("button", { name: "Menu", exact: true })).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(navigation.getByRole("button", { name: "Menu", exact: true })).toHaveAttribute("aria-expanded", "false");
    await navigation.getByRole("button", { name: "Menu", exact: true }).click();
  }
  await navigation.getByRole("link", { name: "Private Lab", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Private Lab", exact: true })).toBeVisible();
  await expect(page.getByText(/GitHub sign-in/).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Enter Private Lab" })).toHaveAttribute("href", "/lab");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("coursework announces expansion and collapses its content", async ({ page }) => {
  await page.goto("/academics");
  const disclosure = page.getByRole("button", { name: /Systems, Control & Hardware/ });
  await expect(disclosure).toHaveAttribute("aria-expanded", "true");
  const panelId = await disclosure.getAttribute("aria-controls");
  expect(panelId).toBeTruthy();
  await expect(page.locator(`[id="${panelId}"]`)).toBeVisible();
  await page.keyboard.press("Tab");
  await disclosure.focus();
  await expect(disclosure).toHaveCSS("outline-style", "solid");
  await expect(disclosure).toHaveCSS("outline-offset", "-4px");
  await disclosure.click();
  await expect(disclosure).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator(`[id="${panelId}"]`)).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("Lab reports failures, retries, and retains explicitly stale data", async ({ page }) => {
  let available = false;
  await page.route("**/api/status", async (route) => {
    await route.fulfill(
      available
        ? { status: 200, json: status }
        : { status: 503, json: { error: "Unavailable" } }
    );
  });
  await page.goto("/lab");
  await expect(page.locator("main [role='alert']")).toContainText("Status unavailable");
  await expect(page.getByText("Querying /api/status...")).toBeHidden();
  available = true;
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.locator("pre")).toContainText("Test system");
  await expect(page.getByRole("status")).toHaveText("Status refreshed.");
  const ping = page.getByRole("button", { name: "Ping API" });
  await expect(ping.locator("svg.lucide-check")).toHaveCSS("opacity", "1");
  available = false;
  await ping.click();
  await expect(page.locator("main [role='alert']")).toContainText("Status unavailable");
  await expect(page.getByRole("button", { name: "Retry" }).locator("svg.lucide-check")).toHaveCSS("opacity", "0");
  await expect(page.getByText("Status refreshed.", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Last successful response")).toBeVisible();
  await expect(page.locator("pre")).toContainText("Test system");
});

test("Lab distinguishes denied access and malformed successful responses", async ({ page }) => {
  await page.route("**/api/status", (route) => route.fulfill({ status: 403, json: {} }));
  await page.goto("/lab");
  await expect(page.locator("main [role='alert']")).toContainText("Access denied");
  await expect(page.getByRole("link", { name: "Sign in with GitHub" })).toHaveAttribute("href", "/.auth/login/github?post_login_redirect_uri=/lab");
  await page.unroute("**/api/status");
  await page.route("**/api/status", (route) => route.fulfill({ status: 200, json: { status: "online" } }));
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.locator("main [role='alert']")).toContainText("Status unavailable");
  await expect(page.locator("pre")).toHaveCount(0);
});
