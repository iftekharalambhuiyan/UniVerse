import { expect, test } from "@playwright/test";

// Every private endpoint must refuse a request with no session
for (const path of ["/api/me", "/api/feed", "/api/dashboard", "/api/chats", "/api/connections", "/api/notes", "/api/admin", "/api/notifications"]) {
  test(`GET ${path} needs a session`, async ({ request }) => {
    const res = await request.get(path);
    expect(res.status()).toBe(401);
  });
}

test("refresh without a token is refused", async ({ request }) => {
  const res = await request.post("/api/auth/refresh");
  expect(res.status()).toBe(401);
});
