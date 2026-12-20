import { expect, test } from "@playwright/test";
import { signInAsDemoStudent } from "./helpers";

test("empty sign-in shows field errors", async ({ page }) => {
  await page.goto("/auth/sign-in");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("Enter your email or username.")).toBeVisible();
  await expect(page.getByText("Enter your password.")).toBeVisible();
});

test("the admin account cannot use the student sign-in", async ({ page }) => {
  await page.goto("/auth/sign-in");
  await page.getByLabel(/Email or username/).fill("universe_admin");
  await page.getByLabel(/Password/).fill("anything");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText(/Admin accounts cannot sign in as a student/)).toBeVisible();
  await expect(page).toHaveURL(/sign-in/);
});

test("demo student signs in and lands on the dashboard", async ({ page }) => {
  await signInAsDemoStudent(page);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Good (Morning|Afternoon|Evening)/);
});

test("signed-out visitors are sent to sign-in", async ({ page }) => {
  await page.goto("/feed");
  await expect(page).toHaveURL(/auth\/sign-in/);
});
