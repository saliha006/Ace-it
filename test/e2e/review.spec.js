import { expect, test } from "@playwright/test";
import { stubApi } from "./stubApi.js";

test("the review shows where the candidate went quiet and missed a hint", async ({ page }) => {
  await page.clock.install();
  await stubApi(page, { turn: { response: "What would make the lookup faster?", hintGiven: true, progress: -0.5 } });
  await page.goto("/");
  await page.getByRole("checkbox", { name: /Record this session/ }).uncheck();
  await page.getByRole("button", { name: "Start interview" }).click();
  const hints = page.locator(".role-interviewer .role-label");
  await expect(hints).toHaveCount(1);
  await page.getByRole("button", { name: "Mic on" }).click();

  // Say nothing through the reading time and the approach stage.
  await page.clock.runFor("03:01");
  await expect(hints).toHaveCount(2);
  await page.clock.runFor("01:20");
  await expect(hints).toHaveCount(3);

  await page.getByRole("button", { name: "Wrap up interview" }).click();
  await page.getByRole("button", { name: "Review your session" }).click();

  await expect(page.getByRole("heading", { name: "Session review" })).toBeVisible();
  await expect(page.locator(".timeline-moment.off-track").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: /^Hint didn't land, 0:0/ })).toBeVisible();
  await expect(page.locator(".moment-item", { hasText: "Start here" })).toHaveCount(1);

  await page.locator(".moment-item.stuck").first().click();
  await expect(page.getByRole("heading", { name: /^Went quiet, 3:0/ })).toBeVisible();

  await page.getByRole("button", { name: "Back to scorecard" }).click();
  await expect(page.getByRole("heading", { name: "Coaching Scorecard" })).toBeVisible();
});

test("a session with nothing to flag says so", async ({ page }) => {
  await stubApi(page);
  await page.goto("/");
  await page.getByRole("checkbox", { name: /Record this session/ }).uncheck();
  await page.getByRole("button", { name: "Start interview" }).click();
  await expect(page.getByText("Talk me through your plan.").first()).toBeVisible();
  await page.getByRole("button", { name: "Wrap up interview" }).click();
  await page.getByRole("button", { name: "Review your session" }).click();
  await expect(page.getByText("No stuck moments found in this session.")).toBeVisible();
});
