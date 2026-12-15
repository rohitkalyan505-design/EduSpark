import { test, expect } from "@playwright/test";

test.describe("EduSpark Homepage & Boundaries Smoke", () => {
  test("renders EduSpark branding, core modules, and baseline security headers without runtime errors", async ({
    page,
  }) => {
    const pageErrors = [];
    const consoleErrors = [];

    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });

    const response = await page.goto("/");
    expect(response).not.toBeNull();
    expect(response.status()).toBe(200);

    const headers = response.headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["content-security-policy"]).toContain("default-src 'self'");

    await expect(page).toHaveTitle(/EduSpark/);
    await expect(
      page.getByRole("link", { name: /EduSpark/i }).first()
    ).toBeVisible();
    await expect(page.getByText("Learn · Prepare · Improve")).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: /Structured exam preparation, early gap detection, and focused study planning/i,
      })
    ).toBeVisible();

    await expect(
      page.getByRole("heading", {
        name: "Smart Examination Preparation Library",
      })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: "AI Academic Early-Support Engine",
      })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: "AI Personal Learning & Study Planner",
      })
    ).toBeVisible();

    await expect(
      page.getByText(/Something went wrong while loading this page/i)
    ).toHaveCount(0);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("renders the custom not-found boundary and navigates back home", async ({
    page,
  }) => {
    const response = await page.goto("/non-existent-eduspark-route");
    expect(response).not.toBeNull();
    expect(response.status()).toBe(404);

    await expect(
      page.getByRole("heading", {
        name: /This EduSpark page could not be found/i,
      })
    ).toBeVisible();

    await page.getByRole("link", { name: "Go to Homepage" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("heading", {
        name: /Structured exam preparation, early gap detection, and focused study planning/i,
      })
    ).toBeVisible();
  });
});
