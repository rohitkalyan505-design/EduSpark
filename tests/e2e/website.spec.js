import { expect, test } from "@playwright/test";

test.describe("Public website navigation, HOD content, and protected routes", () => {
  test("public header shows Login when signed out and navigates to login page", async ({
    page,
  }) => {
    await page.goto("/");

    const header = page.locator("header");
    await expect(header.getByRole("link", { name: "Dashboard" })).toHaveCount(0);
    await expect(
      header.getByRole("link", { name: "Student Dashboard" })
    ).toHaveCount(0);
    const loginLink = header.getByRole("link", { name: /^Login$/i });
    await expect(loginLink).toBeVisible();

    await loginLink.click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { name: "Sign in to EduSpark" })
    ).toBeVisible();
  });

  test("About page is concise and excludes removed sections", async ({
    page,
  }) => {
    await page.goto("/about");
    await expect(
      page.getByRole("heading", { level: 1, name: "About EduSpark" })
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Prepare" })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Understand" })
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Plan" })).toBeVisible();

    await expect(page.getByText(/Complements existing college systems/i)).toHaveCount(0);
    await expect(page.getByText(/Academic governance/i)).toHaveCount(0);
    await expect(page.getByText(/Institutional alignment/i)).toHaveCount(0);
  });

  test("Features, How It Works, and Departments omit repeated middle CTA button groups", async ({
    page,
  }) => {
    for (const [route, heading] of [
      ["/features", /Built for structured B\.Tech preparation/i],
      ["/how-it-works", /How EduSpark Works/i],
      ["/departments", /Configured B\.Tech Departments/i],
    ]) {
      await page.goto(route);
      await expect(
        page.getByRole("heading", { level: 1, name: heading })
      ).toBeVisible();
      const main = page.locator("main");
      await expect(
        main.getByRole("link", { name: /Get Started|Create student account/i })
      ).toHaveCount(0);
      await expect(main.getByRole("link", { name: /^Login$/i })).toHaveCount(0);
    }
  });

  test("public pages load via client-side navigation without full-page reloads", async ({
    page,
  }) => {
    await page.goto("/");
    await page.evaluate(() => {
      window.__edusparkNavMarker = "preserved";
    });

    const header = page.locator("header");
    await header.getByRole("link", { name: "About" }).click();
    await expect(page).toHaveURL(/\/about$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "About EduSpark" })
    ).toBeVisible();

    await header.getByRole("link", { name: "Features" }).click();
    await expect(page).toHaveURL(/\/features$/);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Built for structured B\.Tech preparation/i,
      })
    ).toBeVisible();

    await header.getByRole("link", { name: "How It Works" }).click();
    await expect(page).toHaveURL(/\/how-it-works$/);
    await expect(page.getByText("Create Account")).toBeVisible();
    await expect(page.getByText("Identify Learning Gaps")).toBeVisible();

    const marker = await page.evaluate(() => window.__edusparkNavMarker);
    expect(marker).toBe("preserved");

    await page.goBack();
    await expect(page).toHaveURL(/\/features$/);
    await page.goForward();
    await expect(page).toHaveURL(/\/how-it-works$/);
  });

  test("homepage smooth section anchors do not hide headings behind sticky header", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Departments" }).first().click();
    await expect(page).toHaveURL(/\/#departments$|\/departments$/);

    await page.goto("/");
    await page.locator('nav[aria-label="Homepage sections"] a[href="#departments"]').click();
    await page.waitForTimeout(450);

    const rect = await page.locator("#departments").evaluate((el) => {
      const headerHeight = document.querySelector("header")?.getBoundingClientRect().height || 0;
      const top = el.getBoundingClientRect().top;
      return { headerHeight, top };
    });
    expect(rect.top).toBeGreaterThanOrEqual(rect.headerHeight - 2);
  });

  test("Back to Top button works on About page as well as Homepage", async ({
    page,
  }) => {
    for (const [route, viewport] of [
      ["/", { width: 1280, height: 720 }],
      ["/features", { width: 1280, height: 720 }],
      ["/about", { width: 1280, height: 520 }],
    ]) {
      await page.setViewportSize(viewport);
      await page.goto(route, { waitUntil: "networkidle" });
      await expect(page.getByRole("button", { name: "Back to top" })).toHaveCount(0);
      await page.evaluate(() =>
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" })
      );
      const backToTop = page.getByRole("button", { name: "Back to top" });
      await expect(backToTop).toBeVisible();
      await backToTop.click();
      await expect
        .poll(() => page.evaluate(() => Math.round(window.scrollY)), {
          timeout: 3000,
        })
        .toBeLessThanOrEqual(20);
    }
  });

  test("homepage links work for features, login and registration", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /Explore Features/i }).click();
    await expect(page).toHaveURL(/\/features$/);

    await page.goto("/");
    await page.locator("header").getByRole("link", { name: /^Login$/i }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { name: "Sign in to EduSpark" })
    ).toBeVisible();

    await page.goto("/");
    await page.getByRole("link", { name: /Get Started/i }).first().click();
    await expect(page).toHaveURL(/\/register$/);
    await expect(
      page.getByRole("heading", { name: "Create a student account" })
    ).toBeVisible();
  });

  test("mobile navigation opens, navigates and closes", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const menuButton = page.getByRole("button", {
      name: /Open navigation menu/i,
    });
    await expect(menuButton).toBeVisible();
    await menuButton.click();

    const mobileNav = page.getByRole("navigation", {
      name: "Mobile navigation",
    });
    await expect(mobileNav).toBeVisible();
    await mobileNav.getByRole("link", { name: "Departments" }).click();
    await expect(page).toHaveURL(/\/departments$/);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Configured B\.Tech Departments/i,
      })
    ).toBeVisible();
    await expect(mobileNav).toBeHidden();
  });

  test("mobile navigation closes when Escape is pressed", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const menuButton = page.getByRole("button", {
      name: /Open navigation menu/i,
    });
    await menuButton.click();
    const mobileNav = page.getByRole("navigation", {
      name: "Mobile navigation",
    });
    await expect(mobileNav).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(mobileNav).toBeHidden();
  });

  test("additional protected academic routes redirect unauthenticated users to login", async ({
    page,
  }) => {
    for (const route of [
      "/student/library",
      "/student/practice",
      "/student/progress",
      "/student/planner",
      "/faculty/profile",
      "/faculty/resources",
      "/faculty/settings",
      "/faculty/help",
      "/admin/academics",
      "/admin/help",
    ]) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/login$/);
    }
  });

  test("footer Privacy Policy, Terms of Use, and Legal summary pages load without 404", async ({
    page,
  }) => {
    await page.goto("/");
    const footer = page.locator("footer");

    await footer.getByRole("link", { name: "Privacy Policy" }).click();
    await expect(page).toHaveURL(/\/privacy$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Privacy Policy" })
    ).toBeVisible();
    await expect(
      page.getByText(/Last updated: December 20, 2026 — Plain-language overview/i)
    ).toBeVisible();

    await footer.getByRole("link", { name: "Terms of Use" }).click();
    await expect(page).toHaveURL(/\/terms$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Terms of Use" })
    ).toBeVisible();
    await expect(
      page.getByText(/Last updated: December 20, 2026 — Guidelines for accounts/i)
    ).toBeVisible();

    const legalResp = await page.goto("/legal");
    expect(legalResp?.status()).toBe(200);
    await expect(
      page.getByRole("heading", { level: 1, name: /Privacy and terms summary/i })
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Open Privacy Policy" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Open Terms of Use" })).toBeVisible();
  });
});
