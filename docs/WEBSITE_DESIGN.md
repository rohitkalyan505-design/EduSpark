# EduSpark – Website Design & Navigation Specification

**Brand Name:** EduSpark  
**Tagline:** *One Platform. Every Department. Every B.Tech Year.*  
**Visual Cue:** *LEARN · PREPARE · IMPROVE*  
**Theme Policy (Finalized Decision 4):** **Light theme only initially.** (Dark-styled presentation graphics in `EDU SPARK.pdf` are illustrative slides only; the production web UI strictly uses the light palette below.)

---

## 1. Visual Identity & Design Tokens (Tailwind CSS v4)

| Token Role | Exact Value | Usage |
| :--- | :--- | :--- |
| **Primary Colour** | `#173B70` (Navy Blue) | Primary headers, primary buttons, active nav indicators, academic hierarchy badges |
| **Background** | `#FFFFFF` (White) | Main page canvas, cards, modals, forms, primary reading surfaces |
| **Accent** | `#7955B8` (Purple) | Secondary highlights, Early-Support badges, progress accents, CTA highlights |
| **Secondary Background** | `#F3F5F9` (Light Grey) | App shell background, sidebars, subtle card containers, table header bands |
| **Design Style** | Modern Professional | Clean typography, generous whitespace, clear action hierarchy, uncluttered screens. Uses a system font stack (`--font-sans` / `--font-mono` in `globals.css`); no external font requests. |
| **Icons** | `lucide-react` | Consistent stroke icons across navigation, module cards, and status badges |
| **UI Library** | `shadcn/ui` (JavaScript) | Accessible primitives customized to Tailwind v4 `@theme` CSS variables in `globals.css` |

### UX & Layout Principles
* **Uncluttered Screens**: Never cram all three modules onto one dense dashboard; use focused cards linking into dedicated module workspaces.
* **Every Screen Supports 4 States**: Loading (skeletons), Empty (helpful call to action), Error (recoverable retry/message), and Success (clear feedback & confirmation dialogs for destructive actions).
* **Source Badges**: Library items must clearly display provenance badges (`Official Paper`, `Faculty Curated`, `Practice Question`) and verification status.

---

## 2. Public Website (`(public)` & `(auth)`)

### 2.1 Public Pages Inventory
| Route | Page Title | Purpose & Key Content |
| :--- | :--- | :--- |
| `/` | **Home** | Primary landing page introducing EduSpark |
| `/about` | **About** | Project vision, problem solved, CMR Engineering College pilot scope |
| `/features` | **Features** | Detailed walkthrough of the 3 integrated core modules |
| `/how-it-works` | **How It Works** | 6-step student journey from profile setup to reassessment |
| `/departments` | **Departments** | Supported B.Tech departments, years, and regulation-aware structure |
| `/pricing` | **Pricing** | Transparent ₹59 one-time access offer (explicitly "No subscription") |
| `/contact` | **Contact / Help** | Support contact details, FAQ pointers, and help inquiry path |
| `/legal` | **Privacy Policy & Terms** | Data collection transparency, retention/deletion rights, access rules (sub-tabs or `/legal/privacy` & `/legal/terms`) |
| `/login` | **Login** | Unified Firebase email/password login with role-based redirect |
| `/register` | **Student Registration** | Student sign-up (email/password) triggering verification email |
| `/faculty-request` | **Faculty Account Request** | Faculty onboarding request form (remains pending until Admin approval) |
| `/forgot-password` | **Forgot Password** | Secure Firebase password-reset email flow |
| `/verify-email` | **Verify Email** | Email verification status check, resend link, and post-verification continuation |

### 2.2 Required Homepage (`/`) Sections (8 Sections in Order)
1. **Header**: EduSpark logo, top navigation (`About`, `Features`, `How It Works`, `Departments`, `Pricing`, `Contact`), and `Login` / `Get Started` CTAs.
2. **Hero Section**: Value proposition (*"One Platform. Every Department. Every B.Tech Year."*), short overview, primary Student Sign-Up CTA, and secondary Explore Features CTA.
3. **Three Core Module Cards**: Clear visual cards for *Smart Examination Preparation Library*, *AI Academic Early-Support Engine*, and *AI Personal Learning and Study Planner*.
4. **How EduSpark Works**: Visual 6-step loop (`Select Dept/Regulation/Year/Sem → Find Resources → Practice → Identify Gaps → Plan Study → Reassess & Track`).
5. **Department & Year Coverage**: Coverage across B.Tech Years 1–4, all semesters, regulations, and departments (e.g., CSE, ECE, CSM, CSD, and college-configured branches).
6. **Proposed Pricing Section**: Clear **₹59 One-Time Payment** card highlighting zero recurring charges (plus transparent demo/policy note if entitlement duration is pending finalization).
7. **Frequently Asked Questions (FAQ)**: Answers covering access, official vs. practice questions, faculty approval, and ₹59 pricing.
8. **Footer**: Brand summary, quick links, contact info, Privacy Policy, and Terms of Use.

---

## 3. Role-Specific Workspace Navigation & Layouts

### 3.1 Student Workspace (`/student/*`)
* **Sidebar / Responsive Nav (10 items)**:
  1. `Dashboard` (`/student/dashboard`)
  2. `My Subjects` (`/student/subjects`)
  3. `Examination Library` (`/student/library`)
  4. `Academic Early-Support` (`/student/early-support`)
  5. `Study Planner` (`/student/planner`)
  6. `My Progress` (`/student/progress`)
  7. `Bookmarks` (`/student/bookmarks`) *(also accessible from Library)*
  8. `Notifications` (`/student/notifications`)
  9. `My Profile` (`/student/profile`) *(includes academic Dept/Regulation/Year/Sem & ₹59 access status)*
  10. `Help and Support` (`/student/help`) + `Logout` action
* **Dashboard Layout (`/student/dashboard`)**:
  * **Header Context Badge**: `CMR Engineering College · Department · Regulation · Year · Semester`.
  * **4 Module Quick-Access Cards**: Exam Library, Early Support, Study Planner, My Progress.
  * **Actionable Widgets**: Current Subjects, Today's Study Tasks & Priorities, Upcoming Examinations (displaying official Admin dates alongside personal study milestones), Recently Accessed Study Resources, Topics Needing Attention, Study-Plan Completion %, and Learning Progress chart (`Recharts`).

### 3.2 Faculty Workspace (`/faculty/*`)
* **Sidebar / Responsive Nav (10 items + Logout)**:
  1. `Dashboard` (`/faculty/dashboard`)
  2. `My Assigned Subjects` (`/faculty/subjects`)
  3. `Academic Resource Management` (`/faculty/resources`)
  4. `Question Paper Management` (`/faculty/resources?type=question_paper` or dedicated view)
  5. `Important Questions` (`/faculty/questions`)
  6. `Answer & Explanation Management` (`/faculty/answers`)
  7. `Practice Assessment Management` (`/faculty/assessments`)
  8. `Content Verification & Status` (`/faculty/reviews` — tracks Draft / Pending Admin Approval / Changes Requested / Published)
  9. `Assigned Student Progress` (`/faculty/student-progress` — authorized scope only)
  10. `Notifications` (`/faculty/notifications`) & `Profile` (`/faculty/profile`) + `Logout`
* **Note**: Pending or rejected faculty accounts are blocked from `/faculty/*` and routed to a clear status screen until Administrator approval.

### 3.3 Administrator Workspace (`/admin/*`)
* **Sidebar / Responsive Nav (grouped for clarity)**:
  * **Overview**: `Overview` (`/admin/dashboard`)
  * **Accounts & Access**: `Student Management` (`/admin/users`), `Faculty Management` (`/admin/users?role=faculty`), `Faculty Requests` (`/admin/faculty-requests`)
  * **Academic Structure**: `Department Management` (`/admin/departments`), `Programme Management` (`/admin/programmes`), `Regulation Management` (`/admin/regulations`), `Year, Semester & Exam Dates` (`/admin/semesters`), `Subject & Syllabus Management` (`/admin/subjects`)
  * **Content & Governance**: `Academic Content Management` (`/admin/content`), `Content Approval Queue` (`/admin/approvals`), `Question Bank Management` (`/admin/content?tab=questions`)
  * **Platform Operations**: `Payment Management` (`/admin/payments`), `Reports & Analytics` (`/admin/reports`), `Notifications` (`/admin/notifications`), `Website Settings` (`/admin/settings`), `Security & Audit Logs` (`/admin/audit-logs`)

---

## 4. Responsive Breakpoints & Navigation Behavior
* **Desktop (`>= 1024px`)**: Fixed left sidebar (`#F3F5F9` surface) + top utility header (`#FFFFFF`) + scrollable main workspace.
* **Tablet (`768px–1023px`)**: Collapsible sidebar drawer + compact top bar.
* **Mobile (`< 768px`)**: Slide-over navigation drawer, single-column stacked cards, touch-friendly filters and assessment controls.

---

## 5. Phase 6 Implementation Status

* **Public routes implemented:** `/`, `/about`, `/features`, `/how-it-works`, `/departments`, `/pricing`, `/contact`, `/legal`. Public pages share `SiteHeader`, `SiteFooter` and `PublicPageShell`. The header and footer link only to working routes. Anchor links `/legal#privacy` and `/legal#terms` resolve to the two legal sections.
* **Homepage sections implemented:** header, hero, three planned module cards, six-step how-it-works, department/year coverage, proposed ₹59 pricing with a “payments not enabled” note, FAQ and footer. Planned modules carry “Planned module” / “Coming soon” labels; no statistics, endorsements or CMR catalog data are fabricated.
* **Shared workspace shell:** `WorkspaceShell` renders the fixed desktop sidebar, top header, trusted user name/email, role label and secure `LogoutButton`. `WorkspaceMobileMenu` provides an accessible drawer below `1024px`; `WorkspaceNavList` renders enabled links and disabled “Soon” items with descriptions.
* **Role navigation:** Navigation definitions live in `src/lib/navigation/workspaceNavigation.js`. Only implemented links are enabled: student `/student/dashboard`; faculty `/faculty/dashboard`; admin `/admin/dashboard`, `/admin/academics` and `/admin/faculty-requests`. Future items have `href: null` and `enabled: false`.
* **Dashboard foundations:** Student and faculty pages show trusted data from server guards and catalog queries only. The faculty assignment list uses real `faculty_assignments` rows and matching offering summaries. Missing or failed loads show empty/error states. No marks, CGPA, attendance, exams, scores or study hours are invented.
* **Admin integration:** The administrator dashboard and all 11 `/admin/academics/*` pages keep their Phase 5 functionality while using the shared shell and navigation.
* **Known visual note:** `lucide-react` and `shadcn/ui` are still not installed. Phase 6 uses text labels, CSS cards and inline styling with the documented navy/white/purple token palette and no new dependencies.
