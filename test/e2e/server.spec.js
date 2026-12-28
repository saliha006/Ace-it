import { expect, test } from "@playwright/test";

for (const path of ["/", "/src/main.js", "/assets/avatars/maya.jpg"]) {
  test(`serves ${path}`, async ({ request }) => {
    expect((await request.get(path)).status()).toBe(200);
  });
}

for (const path of ["/.git/config", "/.env", "/server/server.js", "/package.json"]) {
  test(`does not serve ${path}`, async ({ request }) => {
    expect((await request.get(path)).status()).toBe(404);
  });
}
