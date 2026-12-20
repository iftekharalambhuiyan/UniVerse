import { expect, test } from "@playwright/test";
import { setSettings, trackErrors } from "./helpers";

test.describe("dashboard", () => {
  test("Spaces list shows each space's logo", async ({ page }) => {
    await page.goto("/dashboard");
    const panel = page.locator("section#space");
    await expect(panel.getByRole("listitem").first()).toBeVisible();
    const logos = panel.locator("li img");
    await expect(logos.first()).toBeVisible();
    expect(await logos.count()).toBe(await panel.getByRole("listitem").count());
  });

  test("a walking pet stops where it is when clicked to sleep", async ({ page }) => {
    await setSettings(page, { pets: ["dog"] });
    await page.goto("/dashboard");
    const pet = page.getByRole("button", { name: /^Dog, / });
    await expect(pet).toHaveAccessibleName("Dog, walk", { timeout: 20_000 });
    await page.waitForTimeout(400); // let it get going
    await pet.click({ force: true }); // it is moving, so skip the wait for it to hold still
    await expect(pet).toHaveAccessibleName("Dog, sleeping");
    const x1 = (await pet.boundingBox())!.x;
    await page.waitForTimeout(1200);
    const x2 = (await pet.boundingBox())!.x;
    expect(Math.abs(x2 - x1)).toBeLessThan(1);
  });
});

test.describe("feed", () => {
  test("reactions offer Wow, not Haha", async ({ page }) => {
    await page.goto("/feed");
    const firstPost = page.locator("article").filter({ has: page.getByRole("button", { name: "Like" }) }).first();
    await expect(firstPost.getByRole("button", { name: "Wow" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Haha" })).toHaveCount(0);
    await firstPost.getByRole("button", { name: "Wow" }).click();
    await expect(firstPost.getByRole("button", { name: "Wow" })).toHaveAttribute("aria-pressed", "true");
  });

  test("sponsored post has a yellow border and a photo", async ({ page }) => {
    await page.goto("/feed");
    const ad = page.locator('article[aria-label^="Sponsored"]').first();
    await ad.scrollIntoViewIfNeeded();
    await expect(ad).toBeVisible();
    // Chrome may report the colour as lab(); paint it to read plain RGB
    const [r, g, b] = await ad.evaluate((el) => {
      const ctx = document.createElement("canvas").getContext("2d")!;
      ctx.fillStyle = getComputedStyle(el).borderTopColor;
      ctx.fillRect(0, 0, 1, 1);
      return [...ctx.getImageData(0, 0, 1, 1).data];
    });
    expect(r).toBeGreaterThan(200);
    expect(g).toBeGreaterThan(120);
    expect(b).toBeLessThan(100);
    const img = ad.locator("img");
    await expect(img).toBeVisible();
    expect(await img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  });

  test("a new post can be written and published", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/feed");
    const text = `E2E post ${Date.now()}`;
    await page.getByRole("textbox", { name: "New post" }).fill(text);
    await page.getByRole("button", { name: "Post", exact: true }).click();
    await expect(page.getByText(text)).toBeVisible();
    await expect(page.getByRole("textbox", { name: "New post" })).toHaveValue("");
    expect(errors).toEqual([]);
  });
});

test("chat: a message can be sent", async ({ page }) => {
  await page.goto("/chat");
  await page.getByRole("button", { name: /^Nafisa Rahman.*(AM|PM)/ }).click();
  const box = page.getByRole("textbox", { name: /message/i });
  const text = `E2E hello ${Date.now()}`;
  await box.fill(text);
  await box.press("Enter");
  await expect(page.getByText(text).first()).toBeVisible();
  await expect(box).toHaveValue("");
});

test("marketplace cards carry a Report button", async ({ page }) => {
  await page.goto("/marketplace");
  await expect(page.getByRole("button", { name: /Report/ }).first()).toBeVisible();
});

test("deadlines: Add deadline opens the form", async ({ page }) => {
  await page.goto("/deadlines");
  await page.getByRole("button", { name: "Add deadline" }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("theme switch flips light and dark", async ({ page }) => {
  await setSettings(page, { theme: "light" });
  await page.goto("/dashboard");
  await expect(page.locator("html")).toHaveAttribute("data-resolved-theme", "light");
  await page.getByRole("button", { name: /Switch to dark mode/i }).first().click();
  await expect(page.locator("html")).toHaveAttribute("data-resolved-theme", "dark");
});
