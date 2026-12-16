import { test, expect } from "@playwright/test";

test.describe("Phase 6 public website and protected routes", () => {
  test("public pages load and expose working header and footer navigation", async ({ page }) => {
    const pageErrors = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    const routes = [
      ["/about", /One academic workspace for every department and every B\.Tech year/i],
      ["/features", /Built in phases, with honest status labels/i],
      ["/how-it-works", /A simple loop from preparation to improvement/i],
      ["/departments", /Departments, regulations and semesters are configured, not invented/i],
      ["/pricing", /Proposed one-time access\. No recurring subscription\./i],
      ["/contact", /Find the right help route/i],
      ["/legal", /Privacy and terms summary/i],
    ];

    for (const [route, heading] of routes) {
      const response = await page.goto(route);
      expect(response, route).not.toBeNull();
      expect(response.status(), route).toBe(200);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    }

    await page.goto("/about");
    await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Features" }).click();
    await expect(page).toHaveURL(/\/features$/);
    await expect(
      page.getByRole("heading", { level: 1, name: /Built in phases, with honest status labels/i })
    ).toBeVisible();

    await page.getByRole("contentinfo").getByRole("link", { name: "Pricing" }).click();
    await expect(page).toHaveURL(/\/pricing$/);
    await expect(page.getByText(/Payments are not enabled yet/i).first()).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test("homepage links work for features, login and registration", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Explore Features" }).click();
    await expect(page).toHaveURL(/\/features$/);

    await page.goto("/");
    await page.getByRole("link", { name: "Sign in to your workspace" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Sign in to EduSpark" })).toBeVisible();

    await page.goto("/");
    await page
      .locator("#overview")
      .getByRole("link", { name: "Create student account" })
      .click();
    await expect(page).toHaveURL(/\/register$/);
    await expect(page.getByRole("heading", { name: "Create a student account" })).toBeVisible();
  });

  test("mobile navigation opens, navigates and closes", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const menuButton = page.getByRole("button", { name: "Open navigation menu" });
    await expect(menuButton).toBeVisible();
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
    await menuButton.click();
    await expect(page.getByRole("button", { name: "Close navigation menu" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );

    const mobileNav = page.getByRole("navigation", { name: "Mobile primary navigation" });
    await expect(mobileNav).toBeVisible();
    await mobileNav.getByRole("link", { name: "Pricing" }).click();
    await expect(page).toHaveURL(/\/pricing$/);
    await expect(
      page.getByRole("heading", { level: 1, name: /Proposed one-time access\. No recurring subscription\./i })
    ).toBeVisible();
  });

  test("mobile navigation closes when Escape is pressed", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const menuButton = page.getByRole("button", { name: "Open navigation menu" });
    await menuButton.click();
    const mobileNav = page.getByRole("navigation", { name: "Mobile primary navigation" });
    await expect(mobileNav).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(mobileNav).toBeHidden();
    await expect(menuButton).toBeFocused();
  });

  test("additional protected academic routes redirect unauthenticated users to login", async ({
    page,
  }) => {
    const routes = [
      "/student/dashboard",
      "/faculty/dashboard",
      "/admin/dashboard",
      "/admin/academics",
      "/admin/academics/institutions",
      "/admin/academics/topics",
      "/account-status",
      "/faculty-status",
    ];

    for (const route of routes) {
      await page.goto(route);
      await expect(page, route).toHaveURL(/\/login$/);
      await expect(page.getByRole("heading", { name: "Sign in to EduSpark" })).toBeVisible();
    }
  });
});
