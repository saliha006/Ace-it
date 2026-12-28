import { stat } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { stubApi } from "./stubApi.js";

async function finishInterview(page) {
  await page.getByRole("button", { name: "Wrap up interview" }).click();
  await page.getByRole("button", { name: "Review your session" }).click();
}

test("a recorded session can be watched, downloaded and deleted", async ({ page }) => {
  const uploads = [];
  page.on("request", (request) => {
    if (/video/.test(request.headers()["content-type"] ?? "")) uploads.push(request.url());
  });
  await stubApi(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Start interview" }).click();
  await expect(page.getByText("Recording", { exact: true })).toBeVisible();
  await page.waitForTimeout(4000);
  await finishInterview(page);

  const video = page.locator("video");
  await expect.poll(() => video.evaluate((v) => Number.isFinite(v.duration) && v.duration)).toBeGreaterThan(3);
  expect(await video.evaluate((v) => v.videoWidth)).toBeGreaterThan(0);
  await expect.poll(() => video.evaluate((v) => v.currentTime)).toBeLessThan(1);

  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^ace-it-session-\d{4}-\d\d-\d\d\.webm$/);
  expect((await stat(await file.path())).size).toBeGreaterThan(1000);

  await page.getByRole("button", { name: "Delete now" }).click();
  await expect(video).toHaveCount(0);
  expect(uploads).toEqual([]);
});

test("the interview goes ahead when the share prompt is turned down", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getDisplayMedia = () => Promise.reject(new DOMException("Permission denied", "NotAllowedError"));
  });
  await stubApi(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Start interview" }).click();
  await expect(page.getByText("Talk me through your plan.").first()).toBeVisible();
  await expect(page.getByText("Recording", { exact: true })).toHaveCount(0);
  await finishInterview(page);
  await expect(page.locator("video")).toHaveCount(0);
  await expect(page.locator(".timeline")).toBeVisible();
});
