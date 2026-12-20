import { test as setup } from "@playwright/test";
import { signInAsDemoStudent } from "./helpers";

setup("sign in as the demo student", async ({ page }) => {
  await signInAsDemoStudent(page);
  await page.context().storageState({ path: "e2e/.auth/student.json" });
});
