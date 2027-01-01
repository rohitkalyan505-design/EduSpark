# EduSpark — Recurring Runtime TypeError Root Cause & Resolution Report

## 1. Exact Root Cause
The recurring error:

```text
TypeError: Cannot read properties of undefined (reading 'toLowerCase')
    at HTMLDocument.<anonymous> (chrome-extension://deojfdehldjjfmcjcfaojgaibalafifc/data/inject/exam.js:263:19)
```

originates **100% inside a third-party unpacked Chrome extension**, NOT inside EduSpark.

Exact offending line read from `C:\Users\vishn\Downloads\NeoPass-1.5.1\NeoPass-1.5.1\data\inject\exam.js` (line 263, column 19):

```js
if (event.key.toLowerCase() === "t" && typingInitialized && !event.ctrlKey && !event.altKey && !event.shiftKey && !event.metaKey) {
```

Its global `document` `keydown` listener assumes `event.key` is always a string. When Chrome Password Manager / autofill (or any synthetic `keydown` `Event` where `event.key` is `undefined`) dispatches an event on the page, `event.key.toLowerCase()` throws `TypeError: Cannot read properties of undefined (reading 'toLowerCase')`.

## 2. Identified Extension Name, Version, ID & Profiles
- **Extension ID**: `deojfdehldjjfmcjcfaojgaibalafifc`
- **Manifest Name**: `NeoExamShield`
- **Version**: `1.5.1`
- **Description**: *"To prevent malpractice, identifies and blocks third-party browser extensions during tests on the Iamneo portal. Also provides tools for AI responses, custom copy/paste, and keeping the window active."*
- **Install Type**: Unpacked developer extension (`location: 4`)
- **Local Folder**: `C:\Users\vishn\Downloads\NeoPass-1.5.1\NeoPass-1.5.1`
- **Chrome Profiles Loading It** (verified in `Secure Preferences`):
  - `Profile 14`
  - `Profile 39`

## 3. Why the Error Keeps Appearing
1. Its `manifest.json` injects content scripts into **`"https://*/*"` and `"http://*/*"`** (excluding only `*://*.discord.com/*` and `*://*.figma.com/*`), so it runs on **every website and local dev server** (`http://localhost:3000`, `http://127.0.0.1:3000`), not just exam portals.
2. It is loaded unpacked in **both** Chrome `Profile 14` and `Profile 39`.
3. Whenever Chrome triggers an autofill/synthetic `keydown` event where `event.key === undefined` (for example on `/login`), `exam.js:263:19` crashes immediately and Next.js 16 displays its uncaught-runtime-error overlay over EduSpark.

## 4. Reproducible Side-by-Side Chromium Evidence
Executed `reproduce_neopass_error.mjs` against `http://127.0.0.1:3000/login` dispatching `new Event("keydown", { bubbles: true, cancelable: true })` (matching synthetic autofill `keydown` where `event.key === undefined`):

| Environment | Errors on Load | `toLowerCase` Page Errors | Console Errors | Result |
| --- | --- | --- | --- | --- |
| Clean Chromium (`--disable-extensions`) | `[]` | `0` | `0` | Clean — zero errors |
| Chromium with `NeoPass-1.5.1` loaded (`--load-extension=...`) | `[]` | `1` | `12` | Reproduced **exact** `TypeError: Cannot read properties of undefined (reading 'toLowerCase')` at `chrome-extension://deojfdehldjjfmcjcfaojgaibalafifc/data/inject/exam.js:263:19` |

## 5. EduSpark Source Audit Findings
Audited every `.toLowerCase()` call and every `addEventListener(` call across `src/`:
- `src/components/layout/WorkspaceNavList.js` (lines 24–25): `String(item?.key || "").toLowerCase()` / `String(item?.href || "").toLowerCase()` — null/undefined safe.
- `src/lib/auth/passwordStrength.js` (line 28): `const value = typeof password === "string" ? password : "";` — type-guarded.
- `src/server/auth/context.js` (line 54): `typeof decoded.email === "string" ? decoded.email.toLowerCase() : null;` — type-guarded.
- `src/server/repositories/userRepository.js`: guarded by `if (identity.email)` or Zod-validated email inputs.
- `src/lib/validation/authSchemas.js` & `contactInquirySchema.js`: Zod string transforms.
- `src/components/admin/academic/AcademicManagerPanel.js` & `AdminContentApprovalsPanel.js`: static label strings only.
- **Document/window listeners in `src/`**: `VerifyEmailPanel.js` (`visibilitychange`), `BackToTopButton.js` (`scroll`), `SiteHeader.js` (`keydown` checking `event.key === "Escape"`), `WorkspaceMobileMenu.js` (`keydown` checking `event.key === "Escape"`). **Zero** EduSpark listeners call `.toLowerCase()` on `event.key`.

## 6. Code Changes and Regression Tests
- **No EduSpark source files were modified to hide or swallow this third-party extension error.**
- **No files inside `C:\Users\vishn\Downloads\NeoPass-1.5.1\NeoPass-1.5.1` or user Chrome profiles were modified.**
- Previous EduSpark fixes (`await connection()` in `src/server/auth/context.js`, `autoComplete="off"` in `src/components/auth/LoginForm.js`, Firebase verification error propagation / `authStateReady()` / `applyActionCode` / cooldown in `src/lib/firebase/client.js` & `VerifyEmailPanel.js`) remain intact and verified by `tests/unit/serverPageAuth.test.js`, `tests/unit/firebaseAuthErrors.test.js`, and `tests/e2e/auth.spec.js`.

## 7. Complete Automated Test Results
- `npm run db:validate`: Passed — 1 file, 10/10 tests.
- `npm run db:test`: Passed — 1 file, 15/15 tests.
- `npm run test`: Passed — 21 files, 146/146 tests.
- `npm run lint`: Passed — 0 errors, 0 warnings.
- `npm run build`: Passed — `102/102` routes built cleanly.
- `npm run test:e2e`: Passed — `20/20` Playwright Chromium tests (`34.2s`).

## 8. Manual Chrome Action Required (Permanent Resolution)
To permanently stop `NeoExamShield` (`deojfdehldjjfmcjcfaojgaibalafifc`) from crashing inside EduSpark tabs:
1. Open Chrome **Profile 14** and navigate to `chrome://extensions`.
2. Locate **NeoExamShield** (version `1.5.1`, ID `deojfdehldjjfmcjcfaojgaibalafifc`, loaded from `C:\Users\vishn\Downloads\NeoPass-1.5.1\NeoPass-1.5.1`).
3. Choose one:
   - **Recommended for development/demos**: Toggle **NeoExamShield** **Off** (or click **Remove** if no longer needed), **or**
   - **Restrict site access**: Open **Details → Site access → On specific sites** so it does **not** inject into `http://localhost:3000` or `http://127.0.0.1:3000` (note: check IAMNEO rules before changing exam-day settings).
4. Repeat steps 1–3 in Chrome **Profile 39** (it is installed in **both** profiles).
5. Refresh `http://localhost:3000` — the Next.js overlay for `exam.js:263:19` will disappear immediately.
6. *(Optional demo tip)* Use a dedicated clean Chrome profile without unpacked extensions when demonstrating EduSpark to the HOD.

## 9. Remaining Limitations / Unresolved Items
- **Third-party extension file cannot be fixed by EduSpark**: A web application cannot prevent a browser extension with `<all_urls>` / `http://*/*` permissions from injecting buggy `keydown` listeners into the page. The permanent fix requires disabling, removing, or restricting `NeoExamShield` (`deojfdehldjjfmcjcfaojgaibalafifc`) in Chrome `Profile 14` and `Profile 39` as described above.
- **External items from prior checkpoints still open**: Real human inbox SMTP receipt test & optional Firebase Console Custom SMTP / sender display name setup for `eduspark-5489e`, and official CMR Engineering College academic resources awaiting authorization.
