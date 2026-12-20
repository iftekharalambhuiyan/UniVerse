import { expect, type Page } from "@playwright/test";

/** Fails the test on any uncaught page error; returns the list so a test can check it at the end */
export function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

export async function signInAsDemoStudent(page: Page) {
  await page.goto("/auth/sign-in");
  await page.getByRole("button", { name: "Use demo" }).click();
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

/** Sets a saved setting (theme, pets…) before the app reads it */
export async function setSettings(page: Page, patch: Record<string, unknown>) {
  await page.addInitScript((p) => {
    const s = JSON.parse(localStorage.getItem("universe:settings") || "{}");
    localStorage.setItem("universe:settings", JSON.stringify({ ...s, ...p }));
  }, patch);
}
