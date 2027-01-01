# EduSpark — Verification Email Delivery, Login Autofill & Runtime Error Investigation Report

## 1. Actual Reason Verification Emails Were Not Arriving / Failing Silently
1. **Silent error suppression in EduSpark signup (`src/lib/firebase/client.js`)**:
   `registerFirebaseAccount()` wrapped `await sendEmailVerification(credential.user)` in a silent `try { ... } catch {}` block. Whenever Firebase rejected the send request (`auth/too-many-requests`, `auth/quota-exceeded`, network failure, or continue-URL rejection), the registration UI discarded the error and redirected to `/verify-email`, which unconditionally showed `"We sent a verification link to ..."` even when no email was queued.
2. **Firebase Auth IndexedDB hydration race on `/verify-email`**:
   `getCurrentFirebaseUserSummary()`, `refreshCurrentFirebaseUser()`, `resendVerificationEmail()`, and `getFreshIdToken()` read `auth.currentUser` synchronously without awaiting `auth.authStateReady()`. Reloading `/verify-email` or returning from clicking a link in another tab caused `auth.currentUser` to be `null` before persistence hydrated, displaying a blank email and causing clicks on `"Resend verification email"` or `"I have verified my email"` to fail with `"You are not signed in."` (`auth/no-current-user`).
3. **Firebase rate-limiting & default shared-mailer deliverability vs request acceptance**:
   Live probing against Firebase project `eduspark-5489e` (`eduspark-5489e.firebaseapp.com`) established:
   - First-time `sendEmailVerification(user)` using default Firebase action handler succeeds (`accounts:sendOobCode` HTTP `200`, queued by Firebase).
   - An immediate repeat verification call returns `auth/too-many-requests` (`TOO_MANY_ATTEMPTS_TRY_LATER`, HTTP `400`).
   - Passing a custom `ActionCodeSettings` continue URL on `127.0.0.1` returns `auth/unauthorized-continue-uri` (`127.0.0.1` is not in Firebase Authorized Domains by default).
   - Calling Admin SDK `generateEmailVerificationLink(...)` returned `auth/internal-error`.
   - Accepting `accounts:sendOobCode` (HTTP `200`) only means Firebase queued the email on its default shared sender (`noreply@eduspark-5489e.firebaseapp.com`). Free-tier shared-sender emails can still be filtered to Spam/Junk, throttled after repeated signups/resends, or blocked by institutional mail servers without EduSpark receiving an SMTP bounce error.

## 2. Firebase Configuration Inspected
- Public Firebase project configuration inspected via `src/lib/firebase/config.js` and live runtime checks (no secrets exposed):
  - Project ID: `eduspark-5489e`
  - Auth Domain: `eduspark-5489e.firebaseapp.com`
  - Required public env fields present (`apiKeyConfigured: true`)
  - CSP `connect-src` in `next.config.mjs` permits `https://identitytoolkit.googleapis.com`, `https://securetoken.googleapis.com`, and `https://www.googleapis.com`.
- Live Identity Toolkit verification requests executed in isolated test runs verified HTTP `200` acceptance on clean registrations and exact error codes (`TOO_MANY_ATTEMPTS_TRY_LATER`, `auth/unauthorized-continue-uri`) on repeat or unallowlisted continue-URL calls.

## 3. Exact Files Changed
- `src/lib/firebase/client.js`
- `src/lib/firebase/errorMessages.js`
- `src/components/auth/RegisterForm.js`
- `src/components/auth/FacultyRequestForm.js`
- `src/components/auth/VerifyEmailPanel.js`
- `src/components/auth/LoginForm.js`
- `tests/unit/firebaseAuthErrors.test.js` (new)
- `tests/e2e/auth.spec.js`
- `docs/EDUSPARK_EMAIL_DELIVERY_AND_AUTH_FIX_REPORT.md` (new)
- `docs/EDUSPARK_IMPLEMENTATION_CONTINUATION_CHECKPOINT.md`

## 4. Changes Made to Registration and Resend Flows
- **`src/lib/firebase/client.js`**:
  - `registerFirebaseAccount()` now returns `{ idToken, emailVerified, verificationEmailRequested, verificationErrorCode }` instead of swallowing `sendEmailVerification()` errors.
  - Added `waitForAuthUser()` awaiting `auth.authStateReady()` before reading `auth.currentUser` in `getFreshIdToken()`, `resendVerificationEmail()`, `getCurrentFirebaseUserSummary()`, and `refreshCurrentFirebaseUser()`.
- **`src/lib/firebase/errorMessages.js`**:
  - Added explicit safe user messages for `auth/too-many-requests`, `auth/quota-exceeded`, `auth/unauthorized-continue-uri`, `auth/invalid-continue-uri`, `auth/missing-continue-uri`, `auth/expired-action-code`, `auth/invalid-action-code`, and `auth/no-current-user`.
  - Added `buildVerificationNextPath()` so `/verify-email` receives non-sensitive status params (`?emailStatus=sent` or `?emailStatus=failed&code=...`).
- **`src/components/auth/RegisterForm.js` & `src/components/auth/FacultyRequestForm.js`**:
  - Routed post-signup verification redirects through `buildVerificationNextPath()` preserving Firebase request success/failure outcome.
- **`src/components/auth/VerifyEmailPanel.js`**:
  - Removed false `"We sent a verification link"` messaging when a verification email was not accepted or when navigating directly without an active send outcome.
  - Differentiated success, error, and neutral status alerts visually and semantically (`role="alert"` on errors).
  - Added Inbox + Spam/Junk guidance and explicitly explained that Firebase accepting a send request means queuing rather than guaranteed inbox placement.
  - Added a 60-second resend cooldown timer (also triggered on `auth/too-many-requests`) to prevent rapid repeat resend throttling.

## 5. Login Autofill Root Cause and Fix
- **Inspection**:
  - `LoginForm.js` initializes `email` and `password` with `useState("")` and zero default/demo values.
  - Repository scan confirmed zero `localStorage` or `sessionStorage` credential storage anywhere in `src/`.
  - Pre-populated login fields in the user's browser screenshot stem from browser password manager / autofill extension matches for the local origin when `autoComplete="email"` / `autoComplete="current-password"` were set.
- **Fix (`src/components/auth/LoginForm.js`)**:
  - Added `autoComplete="off"` on `<form>` and `autoComplete="off"` on `#login-email` to discourage unsolicited form-history and email prefill without adding brittle hidden-field or `readonly` hacks that break accessibility. Password field retains clean password-input behavior.
- **Important limitation**: Browsers and third-party password managers can override `autocomplete="off"` when the user previously saved credentials for `localhost:3000` / `127.0.0.1:3000`; clearing saved site entries or disabling auto-sign-in in Chrome Settings stops browser-side autofill.

## 6. Runtime TypeError (`Cannot read properties of undefined (reading 'toLowerCase')`)
- **Origin confirmed**: The stack trace in the supplied screenshot points to `chrome-extension://.../data/inject/exam.js`, which is an external Chrome extension script injecting into pages, not an EduSpark source file.
- **EduSpark audit**:
  - Audited all `.toLowerCase()` calls across `src/` (`AcademicManagerPanel.js`, `AdminContentApprovalsPanel.js`, `WorkspaceNavList.js`, `passwordStrength.js`, `authSchemas.js`, `contactInquirySchema.js`, `context.js`, `userRepository.js`, `authService.js`): all are either string-guarded or operate on validated fields/static labels.
  - Running `/login`, `/register`, `/verify-email`, and `/onboarding` in a clean Chromium profile with `--disable-extensions` produced **0 console errors** and **0 page errors**.

## 7. Actual Verification Results (Acceptance vs Inbox Delivery)
- In clean headless Chromium (`verify_email_and_autofill.mjs`) using real isolated accounts on `eduspark-5489e`:
  - Student signup on `/register`: Firebase `accounts:sendOobCode` returned HTTP `200`, UI navigated to `/verify-email?emailStatus=sent`, displayed acceptance banner + spam guidance + `60s` cooldown, preserved signed-in email across page reload, blocked `/student/dashboard` and `/onboarding` while unverified, and redirected to `/onboarding` after verification status refresh.
  - Faculty signup on `/faculty-request`: Firebase `accounts:sendOobCode` returned HTTP `200`, UI navigated to `/verify-email?emailStatus=sent`, and unverified faculty stayed blocked from `/faculty/dashboard`.
  - Clean `/login` load and post-logout `/login` load rendered empty `""` email and password fields with `0` console/page errors.
- **Distinction**: Automated runs verified Firebase **request acceptance (`HTTP 200`)** and end-to-end verification enforcement; real human inbox receipt (SMTP arrival to Gmail/college email) cannot be completed autonomously because no automated external Gmail/college inbox credentials exist in this environment.

## 8. Test Results and Remaining Limitations
All checks executed **after final code edits**:
- `npm run db:validate`: Passed — 1 file, 10/10 tests.
- `npm run db:test`: Passed — 1 file, 15/15 tests.
- `npm run test`: Passed — 20 files, 145/145 tests (including new `tests/unit/firebaseAuthErrors.test.js`).
- `npm run lint`: Passed — 0 errors, 0 warnings.
- `npm run build`: Passed (`BypassSandbox: true` due to Windows Turbopack junction creation limits inside sandbox) — 102 routes built cleanly.
- `npm run test:e2e`: Passed (`BypassSandbox: true` to reach localhost dev server) — 20/20 Playwright Chromium tests passed (including two new tests in `tests/e2e/auth.spec.js` for empty login autofill hygiene and `/verify-email` truthful status banners).

## 9. Manual Firebase Console Actions to Check
Because Firebase's `accounts:sendOobCode` returns HTTP `200` on clean calls yet emails may still fail to reach user inboxes (and Admin SDK `generateEmailVerificationLink` returned `auth/internal-error`), check these settings in **Firebase Console (`eduspark-5489e`)**:
1. **Authentication -> Templates -> Email address verification**: Ensure the template is enabled, sender name/reply-to is clean, and action URL points to an authorized domain.
2. **Authentication -> Settings -> Authorized domains**: Verify your deployed domain and `localhost` are listed (and add `127.0.0.1` only if testing local custom continue URLs on `127.0.0.1`).
3. **Authentication -> Usage / Quotas & Spam Deliverability**: Review whether daily unconfigured Spark email limits were hit during recent testing, and consider configuring **Authentication -> Settings -> SMTP settings** with a free verified sender/SMTP provider (such as an authorized Gmail/Workspace or Brevo/Mailgun free-tier SMTP relay) so verification emails no longer rely on Firebase's globally shared `noreply@eduspark-5489e.firebaseapp.com` domain.
