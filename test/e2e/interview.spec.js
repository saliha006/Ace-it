import { expect, test } from "@playwright/test";
import { stubApi } from "./stubApi.js";

test("the code side stays about two thirds wide, even with a long line", async ({ page }) => {
  await stubApi(page);
  await page.goto("/");
  await page.getByRole("checkbox", { name: /Record this session/ }).uncheck();
  await page.getByRole("button", { name: "Start interview" }).click();
  await page.locator(".cm-content").click();
  await page.keyboard.insertText(`// ${"a very long comment ".repeat(20)}`);

  const codeSide = await page.locator(".panel-left").boundingBox();
  const interviewerSide = await page.locator(".panel-right").boundingBox();
  const share = codeSide.width / (codeSide.width + interviewerSide.width);
  expect(share).toBeGreaterThan(0.65);
  expect(share).toBeLessThan(0.7);
});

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
