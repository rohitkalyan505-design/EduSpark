# EduSpark — Phase 2: Actual Email Delivery Remediation Report

Date: December 29, 2026.

Status: PARTIALLY COMPLETE. Real inbox delivery is not yet verified.

## 1. Code implementation

### 1.1 Files changed in this phase

- `src/lib/firebase/client.js`
  - Renamed and exported `sendFirebaseEmailWithFallback` (was private). This helper tries the EduSpark continue URL first and falls back to Firebase's default action URL when the domain is not allowlisted.
  - All verification and password-reset sends still use this helper. No authentication or authorization logic changed.
- `tests/unit/firebaseClientEmail.test.js`
  - Added 4 tests for fallback behavior: no settings, accepted settings, unauthorized continue URL fallback, and unrelated error rethrow.
- `EDUSPARK_EMAIL_DELIVERY_PHASE2_REPORT.md` (this file).

### 1.2 Behavior preserved

- Firebase Authentication remains the email sender. No new dependency was added.
- Existing Firebase UIDs, accounts, faculty requests, and administrator permissions are untouched.
- Verification status is still checked server-side through Firebase. Client-side status is never trusted.
- Registration still reports honest send status (`verificationEmailRequested` and `verificationErrorCode`).
- Unverified users are still blocked from protected routes and onboarding.
- Resend throttling (`auth/too-many-requests`) still surfaces a 60-second cooldown in the UI.

### 1.3 Automated verification

- `npm run test`: 23 test files, 166/166 tests passed.
- `npm run lint`: 0 errors, 0 warnings.
- `npm run build`: passed.

## 2. Provider configuration

### 2.1 Providers compared (free tiers, December 2026)

| Provider | Free allowance | Domain requirement for real recipients | Card required | Notes |
|---|---|---|---|---|
| Firebase Authentication (Spark) | Shared with project quota | No custom domain for default sender | No | Already integrated. Sender is `noreply@<project>.firebaseapp.com`. |
| Resend | 3,000/month, 100/day | Yes. Sandbox sends only to the account owner's address. | No | Good API/SMTP, but requires a verified domain to reach students. |
| Brevo | 300/day | Yes for best deliverability; account approval needed | No | Higher daily cap, but free emails carry a Brevo footer. |
| Mailgun | 100/day | Yes, 1 custom domain | No | 1-day log retention on free plan. |
| Mailjet | 6,000/month, 200/day | Sender verification required | No | Mailjet logo in footer on free plan. |
| Mailtrap | 4,000/month, 150/day | 1 sending domain | No | Sent and received share the quota. |
| SMTP2GO | 1,000/month | Sender domain verification | Work email to sign up | Stricter signup. |
| Postmark | 100/month | Verified sender signature or domain | No | Positioned for testing, not production. |
| Gmail / Google Workspace SMTP | Depends on account limits | Uses the Gmail address as sender | No (app password) | Useful for founder-run tests only. Not suitable as the production sender for many users. |

### 2.2 Selected solution

- Selected provider: Firebase Authentication email delivery on the Spark (free) plan.
- Reason: It is already integrated, costs ₹0, needs no new dependency or secret, keeps secrets out of browser code, and does not require a domain to function.
- External SMTP/API providers remain optional. They can be added later through Firebase Console custom SMTP if the shared sender lands in spam or throttles.
- No external provider was silently introduced. Any provider that needs a domain, approval, or card is reported here as a dependency.

### 2.3 Firebase Console settings still required (founder)

1. Set the sender display name to `EduSpark` in Authentication -> Templates.
2. Paste the templates from `docs/email-templates/`.
3. Add the production domain to Authentication -> Settings -> Authorized domains.
4. Review usage and quotas.
5. Optional: configure custom SMTP only if shared-sender emails land in spam or throttle.

## 3. Domain and DNS dependencies

- Default Firebase sender (`noreply@eduspark-5489e.firebaseapp.com`): no DNS change is required.
- Production continue URLs: the production domain must be added to Firebase authorized domains. `localhost` stays for development. Do not use `127.0.0.1` unless it is allowlisted.
- Custom SMTP (optional, founder-configured): requires a sending domain you control, plus SPF, DKIM, and DMARC DNS records for that domain. Without these records, deliverability will not improve.
- External providers (Resend, Brevo, Mailgun, etc.): require a verified custom domain to send to real recipients. Resend's free tier only sends to the account owner's address until a domain is verified. This is a dependency, not a code change.
- No domain is owned or configured in this repository. No DNS records were changed.

## 4. Actual delivery tests

Status: NOT VERIFIED in this environment.

Reason: No live Gmail or college inbox credentials were available, and no unsolicited messages may be sent to faculty. The environment cannot read an inbox, so inbox receipt, spam placement, sender identity, and link completion cannot be confirmed from code.

### 4.1 Test procedure for the founder

Use one authorized Gmail address and, if possible, one college email address. Do not use live faculty accounts.

1. Register a new test account with the Gmail address.
2. Record the Firebase response: HTTP status and any error code.
3. Open the inbox, spam/junk, and promotions folders. Record placement and sender name.
4. Click the verification link. Confirm it returns to EduSpark and verification completes.
5. Repeat the resend flow after the 60-second cooldown. Record throttling behavior.
6. Request a password reset for the same address. Record inbox placement and link completion.
7. Delete the test account after testing. Do not touch `rohitkalyan505@gmail.com`, existing faculty/student accounts, or `priya.bamini@cmrec.ac.in`.

### 4.2 Results template

| Item | Gmail result | College email result |
|---|---|---|
| Provider response | Not run | Not run |
| Inbox receipt | Not run | Not run |
| Spam placement | Not run | Not run |
| Sender identity | Not run | Not run |
| Verification link | Not run | Not run |
| Password-reset link | Not run | Not run |
| Expiration handling | Not run | Not run |

No mocked test or HTTP 200 response is treated as proof of delivery.

## 5. Remaining founder actions

1. Complete the Firebase Console steps in section 2.3.
2. Run the real inbox tests in section 4.1 and fill in the results table.
3. Decide whether to keep the Firebase shared sender or add custom SMTP with a verified domain.
4. If a custom domain is chosen, configure SPF, DKIM, and DMARC before launch.
5. Re-run `npm run test`, `npm run lint`, and `npm run build` after any console or DNS change.

## 6. Final status

- Code implementation: complete for the selected Firebase-native solution.
- Provider configuration: pending founder action in Firebase Console.
- Domain/DNS dependencies: documented; none configured yet.
- Actual delivery tests: not verified.
- Overall status: PARTIALLY COMPLETE. Do not mark COMPLETE until real inbox delivery is verified.