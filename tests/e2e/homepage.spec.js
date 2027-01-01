import { expect, test } from "@playwright/test";

test.describe("EduSpark Homepage & Boundaries Smoke", () => {
  test("renders EduSpark branding, interactive showcase, core modules, and baseline security headers without runtime errors", async ({
    page,
  }) => {
    const consoleErrors = [];
    const pageErrors = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });

    page.on("pageerror", (error) => {
      pageErrors.push(error.message);
    });

    const response = await page.goto("/");
    expect(response?.status()).toBe(200);

    const headers = response?.headers() || {};
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["content-security-policy"]).toContain("default-src 'self'");

    await expect(page).toHaveTitle(/EduSpark/);
    await expect(
      page.getByRole("link", { name: /EduSpark/i }).first()
    ).toBeVisible();
    await expect(page.getByText("Learn · Prepare · Improve")).toHaveCount(0);
    await expect(
      page.getByRole("heading", {
        name: /One Platform\. Every Department\. Every B\.Tech Year\./i,
        level: 1,
      })
    ).toBeVisible();

    // Interactive product showcase tabs
    await expect(page.getByText("EduSpark Workspace Preview")).toBeVisible();
    await page.getByRole("tab", { name: /Early Support/i }).click();
    await expect(page.getByText(/Topic Readiness Signals/i)).toBeVisible();
    await page.getByRole("tab", { name: /Study Planner/i }).click();
    await expect(page.getByText(/Weekly Revision Schedule/i)).toBeVisible();

    // Core modules and configured departments
    await expect(
      page.getByRole("heading", { name: "Smart Exam Preparation" })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Early Learning Support" })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Personal Study Planner" })
    ).toBeVisible();
    await expect(page.getByText("CSE", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("ECE", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("CSM", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("CSD", { exact: true }).first()).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("renders the custom not-found boundary and navigates back home", async ({
    page,
  }) => {
    const response = await page.goto("/this-route-does-not-exist-phase-0");
    expect(response?.status()).toBe(404);
    await expect(page.getByText(/Page not found/i)).toBeVisible();
    await page.getByRole("link", { name: /Go to Homepage/i }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});
