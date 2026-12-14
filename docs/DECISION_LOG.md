# EduSpark – Architectural & Product Decision Log

This log records all finalized baseline decisions from `EDU SPARK.pdf`, our initial environment audit, resolved blueprint contradictions, and remaining open items requiring stakeholder confirmation.

---

## 1. Finalized Decisions

| ID | Decision | Rationale / Source |
| :--- | :--- | :--- |
| **DEC-001** | **JavaScript-first development using JSDoc and Zod** | PDF Section 6 + Finalized Decision 1. Keeps codebase approachable while maintaining runtime validation (`Zod`) and IDE contracts (`JSDoc` + `jsconfig.json`) without mixed `.ts`/`.js` friction. `src/types/` replaced by JSDoc + Zod schemas in `src/lib/validation/`. |
| **DEC-002** | **Next.js App Router (`16.x`), React (`19.x`), Tailwind CSS v4 (`4.x`)** | Verified compatible with local Node.js `v24.18.0` and npm `11.16.0`. Uses CSS-first `@theme` configuration in `globals.css`. |
| **DEC-003** | **shadcn/ui configured for JavaScript** | Finalized Decision 3. `components.json` configured with `"tsx": false` + `lucide-react` + `recharts`. |
| **DEC-004** | **Light theme only initially** | Finalized Decision 4 & PDF Section 2.1 (`#FFFFFF`, `#F3F5F9`, `#173B70`, `#7955B8`). Overrides dark-mode slide visuals shown in PDF illustrations. |
| **DEC-005** | **Firebase Authentication for identity** | PDF Section 6.2 & Decision 5. Email/password, email verification, and password reset. Phone SMS OTP excluded to stay within ₹0 Spark tier. |
| **DEC-006** | **Supabase PostgreSQL + private Supabase Storage** | PDF Sections 6.3, 8.2 & Decision 6. Relational 47-table model + private `academic-resources` bucket with short-lived signed URLs. |
| **DEC-007** | **Mandatory Administrator approval for faculty content** | Decision 7 (resolves PDF p. 24 ambiguity). Faculty cannot self-approve or self-publish resources, questions, answers, or assessments. |
| **DEC-008** | **CMR Engineering College as initial institution scope** | Decision 8. Initial seed targets CMR Engineering College while preserving `institutions` table and `{institution-id}` storage prefix for future expansion. |
| **DEC-009** | **Regulation mandatory on student academic profile** | Decision 9 (resolves PDF p. 5 vs. p. 19 gap). `student_profiles` stores `regulation_id` alongside department, programme, year, and semester. |
| **DEC-010** | **Official vs. personal exam date separation** | Decision 10 (resolves PDF p. 6 ambiguity). Admins manage `official_admin` exam calendar dates; students manage `student_personal` study dates in `exam_schedules`. |
| **DEC-011** | **Fixed ₹59 one-time payment (never a subscription)** | PDF Section 9 & Decision 11. Server-verified payment writes `payments` and separately activates `access_entitlements`. |
| **DEC-012** | **Configurable entitlement duration (`expires_at` nullable)** | PDF p. 42 & Decision 12. Controlled via `system_settings` and `access_entitlements` until B.Tech-course vs. lifetime policy is finalized. |
| **DEC-013** | **Server-side Firebase verification + `service_role` + deny-all RLS** | PDF Section 6.4 & Decision 13 (resolves RLS vs. `service_role` ambiguity). Next.js verifies Firebase ID tokens, enforces policies in `src/server/policies/`, queries Supabase server-side, and locks `anon`/`authenticated` RLS to deny-all. |
| **DEC-014** | **No paid APIs / ₹0 initial build strategy** | PDF Section 10 & Decision 14. Early-Support & Study Planner run deterministically without paid AI APIs. |
| **DEC-015** | **Commercial hosting evaluation before live payments** | Audit finding & Decision 15. Vercel Hobby prohibits commercial apps; evaluate Cloudflare Workers/Pages or Vercel Pro before accepting real ₹59 payments. |
| **DEC-016** | **Reconciled Documentation & App Route Map** | Resolved PDF p. 50 vs. p. 73 doc names (11 docs in `docs/` including `SECURITY_AND_PRIVACY.md`) and aligned `/student/bookmarks`, `/student/help`, `/faculty/reviews`, `/faculty/notifications`, `/faculty/profile`, `/admin/notifications`, `/admin/audit-logs`. |

---

## 2. Remaining Unresolved Decisions & Risks (Require Stakeholder Input Before Relevant Phases)

| Item | Target Phase | Details / Risk |
| :--- | :---: | :--- |
| **1. Exact ₹59 Entitlement Duration** | Before Phase 14 | Finalize whether ₹59 covers 4-year B.Tech access (plus handling branch changes / detained years) or lifetime access. |
| **2. Actual CMR Academic Catalog & Calendar** | Before Phase 6 | Official CMR Engineering College departments, programmes, regulations (e.g., R20/R22/R24—to be supplied, never invented), subjects, units, topics, and exam dates must be provided by college stakeholders. |
| **3. Institutional Consent & Content Licensing** | Before Pilot | Obtain formal CMR permission before any student pilot and verify copyright/permission for hosting previous-year papers and faculty notes. |
| **4. Commercial Hosting & Payment Gateway Choice** | Before Phase 14 / Go-Live | Select commercial host (Cloudflare Workers/Pages vs. Vercel Pro) and approve payment gateway (e.g., Razorpay, ~2.36% fee = ~₹1.39 on ₹59). |
| **5. Supabase Free-Tier Operational Limits** | Before Pilot / Rollout | 7-day inactivity auto-pause, `500 MB` DB, `1 GB` Storage, `10 GB` egress, and no automated PITR backups—requires monitoring and PDF compression, and upgrade to Pro (`$25/mo`) for production reliability. |
| **6. Minor Schema Enhancements (`resource_access_logs`, `important_question_sets` items)** | Phase 3 | Confirm whether *Recently viewed* & *Download history* use `audit_logs` or a dedicated 48th table, and whether important-question sets map individual `questions` via a join table. |
| **7. Malware Scanning & Transactional Email** | Phase 8 / 14 | Decide whether faculty PDF uploads rely strictly on trusted CMR faculty + Admin review or add a free scanning check, and choose a free-tier email provider if non-Auth emails (receipts/alerts) are needed. |
