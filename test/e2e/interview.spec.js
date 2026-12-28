import { expect, test } from "@playwright/test";
import { stubApi } from "./stubApi.js";

test("a candidate can run code and get a scorecard", async ({ page }) => {
  await stubApi(page);
  await page.goto("/");
  await page.getByRole("checkbox", { name: /Record this session/ }).uncheck();
  await page.getByLabel("Topic").selectOption("Stacks");
  await page.getByRole("button", { name: "Start interview" }).click();
  await expect(page.getByText("Talk me through your plan.").first()).toBeVisible();
  await expect(page.getByText("Valid Parentheses").first()).toBeVisible();

  await page.locator(".cm-content").click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.insertText(
    "function solve(s) { const closes = { ')': '(', ']': '[', '}': '{' }; const open = []; for (const c of s) { if (!closes[c]) open.push(c); else if (open.pop() !== closes[c]) return false; } return open.length === 0; }"
  );
  await page.getByRole("button", { name: "Run code" }).click();
  await expect(page.getByText("4/4 passed")).toBeVisible();

  await page.getByRole("button", { name: "Wrap up interview" }).click();
  await expect(page.getByRole("heading", { name: "Coaching Scorecard" })).toBeVisible();
  await expect(page.getByText("Lean hire")).toBeVisible();
});
