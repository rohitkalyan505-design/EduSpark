# EduSpark — Firebase Email Verification Delivery Production-Readiness Report

## 1. Identified Cause of the Email-Delivery Problem
Two concrete code-level issues were fixed earlier, and **live Firebase project inspection** (`eduspark-5489e`) now reveals the exact external delivery risk factors:

### Live Firebase Authentication Configuration Observed (`identitytoolkit.googleapis.com/admin/v2/projects/eduspark-5489e/config`)
- `authorizedDomains`: `["localhost", "eduspark-5489e.firebaseapp.com", "eduspark-5489e.web.app"]` (`127.0.0.1` is **not** allowlisted; production custom domain will need adding before deploying custom continue URLs).
- `signIn.email`: `enabled: true`, `passwordRequired: true`.
- `notification.sendEmail.method`: **`"DEFAULT"`**
- `customSmtpConfigured`: **`false`**
- `dnsInfo.customDomainState`: **`"NOT_STARTED"`** (no verified custom SPF/DKIM sending domain)
- `verifyEmailTemplate`:
  - `senderLocalPart`: `"noreply"`
  - `senderDisplayName`: **`null`** (blank friendly sender name)
  - `subject`: `"Verify your email for %APP_NAME%"`
  - `replyTo`: `"noreply"`
  - `bodyFormat`: `"HTML"`
  - `customized`: **`false`**
- `callbackUri`: `"https://eduspark-5489e.firebaseapp.com/__/auth/action"`

### Root-Cause Assessment
- **Application-side causes (fixed)**:
  - Previously, `registerFirebaseAccount()` swallowed `sendEmailVerification()` errors silently and `/verify-email` unconditionally claimed an email had been sent.
  - Previously, `/verify-email` helpers read `auth.currentUser` before Firebase persistence hydration (`auth.authStateReady()`).
  - Previously, there was no resend cooldown (users clicking resend repeatedly quickly hit Firebase `TOO_MANY_ATTEMPTS_TRY_LATER`), no `?mode=verifyEmail&oobCode=...` action-code handler, and no tab-return (`visibilitychange`) status refresh.
- **Firebase delivery / inbox-receipt status**:
  - Live `accounts:sendOobCode` **succeeds (HTTP `200`)** on fresh registrations and fails with **`auth/too-many-requests`** on immediate retries.
  - **Actual reason emails reported since yesterday did not reach recipients' inboxes remains partially undetermined from API-only inspection** because HTTP `200` only proves Firebase queued the message—it does not expose SMTP bounce/spam-filter logs. However, `sendEmailMethod: "DEFAULT"`, `customSmtpConfigured: false`, `senderDisplayName: null`, and `dnsInfoState: "NOT_STARTED"` mean messages rely solely on Firebase's globally shared `noreply@eduspark-5489e.firebaseapp.com` domain with unconfigured sender reputation and unverified SPF/DKIM, making spam/junk filtering, institutional drops, and free-tier throttling the primary likely culprits.

## 2. Every Code and Configuration Change in This Cycle
- **`src/lib/firebase/client.js`**: Added `applyEmailVerificationCodeSafe(code)` (`checkActionCode` -> `applyActionCode` -> reload current user). Kept `registerFirebaseAccount()` returning explicit `{ idToken, emailVerified, verificationEmailRequested, verificationErrorCode }` and `waitForAuthUser()` awaiting `auth.authStateReady()`.
- **`src/lib/firebase/errorMessages.js`**: Added safe mapping for `auth/user-token-expired` alongside `auth/too-many-requests`, `auth/quota-exceeded`, `auth/unauthorized-continue-uri`, `auth/expired-action-code`, `auth/invalid-action-code`, and `auth/no-current-user`.
- **`src/components/auth/VerifyEmailPanel.js`**:
  - Added `?mode=verifyEmail&oobCode=...` handling via `applyEmailVerificationCodeSafe()` for valid, expired, and already-used verification links.
  - Added already-verified detection on load (`summary.emailVerified === true`).
  - Added throttled `visibilitychange` auto-check (5-second minimum interval) when returning from clicking a verification link in another tab.
  - Updated guidance to instruct users to verify their registered email spelling and check **Inbox**, **Spam/Junk**, and **Promotions** folders, while truthfully explaining queue acceptance vs inbox receipt.
- **`src/components/auth/FacultyRequestForm.js`**: Clarified partial-failure error message when Firebase account creation succeeds but `/api/v1/auth/faculty-request` fails, preventing dead-end duplicate-account confusion.
- **`tests/unit/firebaseAuthErrors.test.js`**: Added assertion for `auth/user-token-expired`.
- **`tests/e2e/auth.spec.js`**: Updated spam/junk/promotions assertion and added live invalid `oobCode` check (`?mode=verifyEmail&oobCode=invalid-test-code`).

## 3. Firebase Delivery Evidence and Limitations
- **Confirmed via live API**:
  - `GET identitytoolkit.googleapis.com/admin/v2/projects/eduspark-5489e/config` returned HTTP `200` with the exact config above.
  - `POST identitytoolkit.googleapis.com/v1/projects/eduspark-5489e/accounts:sendOobCode` (diagnostic `returnOobLink` probe for nonexistent email) returned HTTP `400 USER_NOT_FOUND`, proving Admin OOB API access is healthy.
  - Fresh Student registration (`accounts:sendOobCode`): HTTP `200`, `ok: true`.
  - Fresh Faculty registration (`accounts:sendOobCode`): HTTP `200`, `ok: true`.
  - Immediate retry `sendEmailVerification`: HTTP `400`, `TOO_MANY_ATTEMPTS_TRY_LATER` (`auth/too-many-requests`).
  - Custom `127.0.0.1` continue URL: `auth/unauthorized-continue-uri`.
  - Invalid `oobCode` on `/verify-email?mode=verifyEmail&oobCode=invalid-test-code`: rejected cleanly by Firebase and surfaced via safe error alert.
- **Limitation**: Firebase does not expose downstream SMTP delivery logs or recipient spam-folder placement via API. HTTP `200` confirms queue acceptance only.

## 4. Test-Account and Inbox Verification Results
- **Automated live Chromium checks (`verify_email_and_autofill.mjs`)**:
  - Clean `/login` load and post-logout `/login` load: empty `""` email/password, `autoComplete="off"`, `0` console/page errors.
  - Isolated Student registration: HTTP `200` from Firebase `accounts:sendOobCode`, landed on `/verify-email?emailStatus=sent`, preserved signed-in email across page reload, blocked `/student/dashboard` and `/onboarding` while unverified, refreshed cleanly to `/onboarding` once verified.
  - Isolated Faculty registration: HTTP `200` from Firebase `accounts:sendOobCode`, blocked `/faculty/dashboard` while unverified.
  - All isolated test users/rows were deleted immediately after verification.
- **Real human inbox delivery**: **Not verified in this environment** because no live Gmail/Outlook/college inbox credentials are available here.
- **Manual Inbox Verification Procedure (run with a real inbox you own)**:
  1. Register a brand-new student email address on `http://localhost:3000/register`.
  2. Confirm `/verify-email?emailStatus=sent` shows `"Firebase accepted your verification email request"`.
  3. Wait 2–3 minutes and check **Inbox**, **Spam/Junk**, **Promotions**, and **All Mail** for a message from `noreply@eduspark-5489e.firebaseapp.com` with subject `Verify your email for ...`.
  4. Click the verification link, return to the EduSpark tab, and confirm status flips to `"Email verified"` (or click `"I have verified my email"`).
  5. Record provider (Gmail / Outlook / college Workspace), folder received in, and link outcome.
  6. If the email does not arrive within 5 minutes, wait for the 60s cooldown, click `"Resend verification email"` **once**, and proceed with the Firebase Console SMTP steps below.

## 5. Full Regression, Playwright & E2E Results (After Final Edits)
- `npm run db:validate`: Passed — 1 file, 10/10 tests.
- `npm run db:test`: Passed — 1 file, 15/15 tests.
- `npm run test`: Passed — 21 files, 146/146 tests (includes `tests/unit/firebaseAuthErrors.test.js` and `tests/unit/serverPageAuth.test.js`).
- `npm run lint`: Passed — 0 errors, 0 warnings.
- `npm run build`: Passed — 102/102 routes built cleanly.
- `npm run test:e2e`: Passed — 20/20 Playwright Chromium tests (`30.0s`), including live invalid `oobCode` check on `/verify-email`.
- Live Chromium email verification flow (`verify_email_and_autofill.mjs`): Passed (`consoleErrors: []`, `pageErrors: []`).

## 6. Manual Firebase Console Actions Required (`eduspark-5489e`)
No paid services are required. Perform these steps directly in **Firebase Console → Project `eduspark-5489e`**:
1. **Authentication → Templates → Email address verification**:
   - Set **Sender name** (currently `null`) to `EduSpark`.
   - Confirm **From** / **Reply-to** address and replace `%APP_NAME%` subject if desired (e.g., `Verify your EduSpark account`).
   - *(Optional)* Customize **Action URL** only after adding your production domain to **Authorized domains** (since EduSpark now handles `?mode=verifyEmail&oobCode=...` cleanly on `/verify-email`).
2. **Authentication → Settings → Authorized domains**:
   - Keep `localhost`, `eduspark-5489e.firebaseapp.com`, and `eduspark-5489e.web.app`.
   - Add your live production domain before launching publicly. (Add `127.0.0.1` only if you want local custom continue URLs on `127.0.0.1`.)
3. **Authentication → Settings → SMTP settings (recommended for reliable inbox delivery)**:
   - Configure a free/existing SMTP relay (for example, an authorized Google Workspace / Gmail App Password account for testing, or a free-tier transactional SMTP provider such as Brevo or Mailgun free tier with SPF/DKIM DNS records) so emails no longer rely on Firebase's shared `noreply@eduspark-5489e.firebaseapp.com` domain.
   - Never commit SMTP credentials or passwords to this repository.
4. **Authentication → Usage**:
   - Check if daily email-verification quota limits were hit during recent testing bursts.

## 7. Exact Remaining Blockers
- External real-inbox SMTP verification and Firebase Console sender/SMTP configuration (`sendEmailMethod: "DEFAULT"`, `customSmtpConfigured: false`, `senderDisplayName: null`, `dnsInfoState: "NOT_STARTED"`).
- Official CMR Engineering College regulations, subjects, syllabus units, PYQs, and approved answers awaiting college authorization.
