import { test, expect } from "@playwright/test";

test.describe("EduSpark authentication UI and route protection", () => {
  test("renders login, register, forgot-password, verify-email and faculty-request pages", async ({
    page,
  }) => {
    const pageErrors = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Sign in to EduSpark" })).toBeVisible();
    await expect(page.getByLabel("Email address")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
    await expect(page.getByRole("link", { name: "Forgot password?" })).toBeVisible();

    await page.goto("/register");
    await expect(page.getByRole("heading", { name: "Create a student account" })).toBeVisible();
    await expect(page.getByLabel("Full name")).toBeVisible();
    await expect(page.getByLabel("Confirm password")).toBeVisible();
    await expect(page.getByRole("button", { name: "Create student account" })).toBeVisible();

    await page.goto("/forgot-password");
    await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Send password reset email" })
    ).toBeVisible();

    await page.goto("/verify-email");
    await expect(
      page.getByRole("heading", { name: "Verify your email address" })
    ).toBeVisible();

    await page.goto("/faculty-request");
    await expect(page.getByRole("heading", { name: "Request faculty access" })).toBeVisible();
    await expect(page.getByLabel("Full name")).toBeVisible();
    await expect(page.getByLabel("Department")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Submit faculty access request" })
    ).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test("validates login and registration fields client-side without credentials", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Please enter a valid email address.")).toBeVisible();

    await page.goto("/register");
    await page.getByLabel("Full name").fill("Asha Kumar");
    await page.getByLabel("Email address").fill("asha@example.com");
    await page.getByLabel("Password", { exact: true }).fill("password");
    await page.getByLabel("Confirm password").fill("password");
    await page.getByRole("button", { name: "Create student account" }).click();
    await expect(
      page.getByText(/Password must contain at least one number/i)
    ).toBeVisible();
  });

  test("redirects unauthenticated users away from protected role pages", async ({ page }) => {
    const protectedPaths = [
      "/student/dashboard",
      "/faculty/dashboard",
      "/admin/dashboard",
      "/admin/faculty-requests",
      "/onboarding",
    ];

    for (const route of protectedPaths) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/login$/);
      await expect(page.getByRole("heading", { name: "Sign in to EduSpark" })).toBeVisible();
    }
  });

  test("rejects unauthenticated API requests with safe JSON errors", async ({ request }) => {
    const me = await request.get("/api/v1/auth/me");
    expect(me.status()).toBe(401);
    const meBody = await me.json();
    expect(meBody.success).toBe(false);
    expect(meBody.error.code).toBe("UNAUTHENTICATED");

    const admin = await request.get("/api/v1/admin/faculty-requests");
    expect(admin.status()).toBe(401);
    const adminBody = await admin.json();
    expect(adminBody.success).toBe(false);
    expect(adminBody.error.code).toBe("UNAUTHENTICATED");

    const faculty = await request.get("/api/v1/faculty/assignments");
    expect(faculty.status()).toBe(401);

    const session = await request.post("/api/v1/auth/session", {
      data: { idToken: "x".repeat(40) },
    });
    expect([401, 503]).toContain(session.status());
    const sessionBody = await session.json();
    expect(sessionBody.success).toBe(false);
    expect(sessionBody.error.message).not.toMatch(/stack|private key/i);
  });

  test("renders login form with empty inputs and autoComplete off on clean page load", async ({
    page,
  }) => {
    const consoleErrors = [];
    const pageErrors = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/login");
    const form = page.locator("form");
    await expect(form).toHaveAttribute("autocomplete", "off");

    const emailInput = page.getByLabel("Email address");
    const passwordInput = page.getByLabel("Password");
    await expect(emailInput).toHaveValue("");
    await expect(emailInput).toHaveAttribute("autocomplete", "off");
    await expect(passwordInput).toHaveValue("");

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("verify-email page distinguishes Firebase acceptance from failure honestly", async ({
    page,
  }) => {
    await page.goto("/verify-email?emailStatus=sent");
    await expect(
      page.getByText(/Firebase accepted your verification email request/i)
    ).toBeVisible();
    await expect(
      page.getByText(/spam\/junk, and promotions folders/i).first()
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Resend verification email \(/i })
    ).toBeDisabled();

    await page.goto("/verify-email?emailStatus=failed&code=auth%2Ftoo-many-requests");
    await expect(
      page.getByText(/Firebase did not accept the verification email request/i)
    ).toBeVisible();
    await expect(
      page.getByText(/Too many verification or sign-in attempts/i)
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Resend verification email" })
    ).toBeEnabled();

    await page.goto("/verify-email?mode=verifyEmail&oobCode=invalid-test-code");
    await expect(
      page.getByText(/already been used or is invalid|invalid, expired/i)
    ).toBeVisible();
  });
});
