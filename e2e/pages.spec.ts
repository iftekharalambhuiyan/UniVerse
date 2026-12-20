import { expect, test } from "@playwright/test";
import { trackErrors } from "./helpers";

const PAGES: [string, string | RegExp][] = [
  ["/dashboard", /Good (Morning|Afternoon|Evening)/],
  ["/feed", "Feed"],
  ["/chat", "Messages"],
  ["/spaces", "Spaces"],
  ["/deadlines", "Deadlines"],
  ["/routine", "My Routine"],
  ["/notes", "My Notes"],
  ["/shared-notes", "Shared Notes"],
  ["/tools", "Tools"],
  ["/commute", "Commute"],
  ["/accommodation", "Accommodation"],
  ["/peers", "Find Peers"],
  ["/connections", "Connections"],
  ["/marketplace", "Marketplace"],
  ["/lost-found", "Lost & Found"],
  ["/jobs", "Job Board"],
  ["/plans", "Student Plans"],
  ["/support", "Support"],
  ["/settings", "Settings"],
  ["/dishari", "Dishari AI"],
];

for (const [path, heading] of PAGES) {
  test(`${path} opens without errors`, async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(heading);
    await expect(page.getByText(/something went wrong|application error/i)).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}
