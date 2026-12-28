import { expect, test } from "@playwright/test";
import { stubApi } from "./stubApi.js";

test("a candidate can run code and get a scorecard", async ({ page }) => {
  await stubApi(page);
  await page.goto("/");
  await page.getByRole("checkbox", { name: /Record this session/ }).uncheck();
  await page.getByRole("button", { name: "Start interview" }).click();
  await expect(page.getByText("Talk me through your plan.").first()).toBeVisible();

  await page.locator(".cm-content").click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.insertText(
    "function solve(nums, target) { const seen = new Map(); for (let i = 0; i < nums.length; i++) { if (seen.has(target - nums[i])) return [seen.get(target - nums[i]), i]; seen.set(nums[i], i); } }"
  );
  await page.getByRole("button", { name: "Run code" }).click();
  await expect(page.getByText("3/3 passed")).toBeVisible();

  await page.getByRole("button", { name: "Wrap up interview" }).click();
  await expect(page.getByRole("heading", { name: "Coaching Scorecard" })).toBeVisible();
  await expect(page.getByText("Lean hire")).toBeVisible();
});
