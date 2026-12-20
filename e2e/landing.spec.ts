import { expect, test } from "@playwright/test";
import { setSettings, trackErrors } from "./helpers";

const luminance = (rgb: string) => {
  const [r, g, b] = (rgb.match(/[\d.]+/g) ?? []).map(Number);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
};

test("landing page renders its sections without errors", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (const id of ["features", "why"]) await expect(page.locator(`#${id}`)).toBeAttached();
  await expect(page.getByRole("link", { name: "Sign in" }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("Why UniVerse reads as dark text in light mode", async ({ page }) => {
  await setSettings(page, { theme: "light" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-resolved-theme", "light");
  const why = page.locator("#why");
  await why.scrollIntoViewIfNeeded();
  const color = await why.evaluate((el) => getComputedStyle(el).color);
  expect(luminance(color)).toBeLessThan(0.3);
});

test("light mode page background is blue, not white", async ({ page }) => {
  await setSettings(page, { theme: "light" });
  await page.goto("/auth/sign-in");
  const bg = await page.locator(".auth-glass-shell").first().evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(bg).not.toContain("255, 255, 255, 0.66");
  expect(bg).toContain("gradient");
});

test("FAQ opens one answer at a time", async ({ page }) => {
  await page.goto("/");
  const second = page.getByRole("button", { name: "How do I verify my student account?" });
  await second.scrollIntoViewIfNeeded();
  await second.click();
  await expect(second).toHaveAttribute("data-state", "open");
  await expect(page.getByRole("button", { name: "Who can join UniVerse?" })).toHaveAttribute("data-state", "closed");
});

test("sign-up page shows the account form", async ({ page }) => {
  await page.goto("/auth/sign-up");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("textbox").first()).toBeVisible();
});
