import { test, expect } from "@playwright/test";

const ACADEMIC_PAGES = [
  "/admin/academics",
  "/admin/academics/institutions",
  "/admin/academics/departments",
  "/admin/academics/programmes",
  "/admin/academics/regulations",
  "/admin/academics/academic-years",
  "/admin/academics/semesters",
  "/admin/academics/subjects",
  "/admin/academics/subject-offerings",
  "/admin/academics/syllabus-units",
  "/admin/academics/topics",
];

test.describe("EduSpark administrator academic management access control", () => {
  test("redirects unauthenticated users from every academic management page", async ({
    page,
  }) => {
    const pageErrors = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    for (const route of ACADEMIC_PAGES) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/login$/);
      await expect(
        page.getByRole("heading", { name: "Sign in to EduSpark" })
      ).toBeVisible();
    }

    expect(pageErrors).toEqual([]);
  });

  test("rejects unauthenticated academic catalog API requests safely", async ({
    request,
  }) => {
    const id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const calls = [
      request.get("/api/v1/admin/academics/overview"),
      request.get("/api/v1/admin/academics/options"),
      request.get("/api/v1/admin/academics/institutions"),
      request.get(`/api/v1/admin/academics/institutions/${id}`),
      request.get("/api/v1/admin/academics/subject-offerings?page=1&pageSize=10"),
      request.post("/api/v1/admin/academics/institutions", {
        data: { code: "NOPE", name: "Nope" },
      }),
      request.patch(`/api/v1/admin/academics/topics/${id}`, {
        data: { topicOrder: 2 },
      }),
    ];

    for (const response of await Promise.all(calls)) {
      expect(response.status()).toBe(401);
      const body = await response.json();
      expect(body.success).toBe(false);
      expect(body.error.code).toBe("UNAUTHENTICATED");
      expect(body.error.message).not.toMatch(/stack|private key|service_role/i);
    }
  });
});
