import { test, expect } from "@playwright/test";

test.describe("TinyWorld canvas", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector("canvas", { state: "visible" });
  });

  test("loads without console errors in normal operation", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    await page.waitForTimeout(1000);
    expect(errors).toEqual([]);
  });

  test("places a pixel and it persists across refresh", async ({ page }) => {
    // Pick a colour (red = first palette button).
    await page.click('button[aria-label^="Colour"]:first-child');

    // Click a cell near the centre-left of the canvas.
    const canvas = page.locator("canvas");
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    await page.click("canvas", {
      position: { x: box!.x + 120, y: box!.y + 120 },
    });

    // Persisted in localStorage (dev mode).
    const pixels = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("tw:pixels") || "[]")
    );
    expect(pixels.length).toBeGreaterThan(0);

    // Reload and verify persistence.
    await page.reload();
    await page.waitForSelector("canvas", { state: "visible" });
    const pixelsAfterReload = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("tw:pixels") || "[]")
    );
    expect(pixelsAfterReload.length).toBeGreaterThan(0);
  });

  test("enforces the placement cooldown", async ({ page }) => {
    const canvas = page.locator("canvas");
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();

    await page.click("canvas", { position: { x: box!.x + 50, y: box!.y + 50 } });

    // Immediate second click should be rejected by cooldown → error toast.
    await page.click("canvas", { position: { x: box!.x + 60, y: box!.y + 60 } });
    await page.waitForTimeout(500);
    const toast = page.locator("text=Please wait");
    await expect(toast).toBeVisible();
  });

  test("renders responsively on mobile with no horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.reload();
    await page.waitForSelector("canvas", { state: "visible" });

    const noHorizontalOverflow = await page.evaluate(() =>
      document.documentElement.scrollWidth <= window.innerWidth + 2
    );
    expect(noHorizontalOverflow).toBe(true);

    // Canvas is present and usable on mobile.
    await expect(page.locator("canvas")).toBeVisible();
  });
});
