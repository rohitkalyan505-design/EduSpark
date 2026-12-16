# Firebase Setup Guide for EduSpark

This guide prepares a new Firebase project for EduSpark. It does not create the project for you. Follow the steps in the Firebase Console.

Official console: https://console.firebase.google.com/

## 1. Sign in

1. Open the Firebase Console.
2. Sign in with the Google account that should own EduSpark.
3. Use an account that you control and can keep for the project lifetime.

## 2. Create the Firebase project

1. Click **Create a project** or **Add project**.
2. Enter the project name `EduSpark`.
3. Choose whether to enable Google Analytics. For a zero-cost first setup, you can disable it.
4. Click **Create project**.
5. Wait until provisioning finishes.

Do not enable paid services or billing upgrades during this setup.

## 3. Register the EduSpark web app

1. In the project overview, click the Web icon (`</>`).
2. Enter an app nickname, for example `EduSpark Web`.
3. Do not enable Firebase Hosting unless you have a deployment plan.
4. Click **Register app**.
5. Copy the public web configuration values shown by Firebase.

These public values are safe for browser code. They are not secrets.

## 4. Required public Firebase values

Map the Firebase config to these environment variables:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

The application requires `apiKey`, `authDomain`, `projectId`, and `appId`. Fill all six values anyway.

## 5. Enable Firebase Authentication

1. In the left menu, open **Build > Authentication**.
2. Click **Get started**.
3. Open the **Sign-in method** tab.
4. Enable **Email/Password**.
5. Do not enable phone authentication. SMS is not free.
6. Save the provider settings.

## 6. Configure authorized domains

1. Open **Authentication > Settings**.
2. Review **Authorized domains**.
3. Keep `localhost` for local development.
4. Add your real deployment domain only after you choose hosting.
5. Do not add wildcard or unrelated domains.

## 7. Review email verification settings

EduSpark calls `sendEmailVerification` after registration. Firebase sends the verification email.

1. Confirm Email/Password is enabled.
2. Confirm the sender domain settings are acceptable for your project.
3. Test registration and verification after Stage B.
4. If emails go to spam, review Firebase email settings and sender reputation.

Firebase Auth free-tier email/password features are available on the Spark plan. Avoid phone/SMS features.

## 8. Review password reset configuration

EduSpark calls `sendPasswordResetEmail`. Firebase sends the reset email.

1. Confirm Email/Password is enabled.
2. Keep the default reset flow unless you have a documented reason to change it.
3. Test password reset only after real credentials are configured.

## 9. Create the Firebase Admin service account securely

The server needs a service account to verify ID tokens and session cookies.

1. Open **Project settings**.
2. Open the **Service accounts** tab.
3. Click **Generate new private key**.
4. Download the JSON file to your local machine only.
5. Store it in a secure password manager or encrypted storage.
6. Do not paste the JSON into chat.
7. Do not commit it to Git.
8. Do not copy it into browser code.
9. Do not store it in a public environment variable.

From that JSON, map only these values into `.env.local`:

- `FIREBASE_PROJECT_ID` = `project_id`
- `FIREBASE_CLIENT_EMAIL` = `client_email`
- `FIREBASE_PRIVATE_KEY` = `private_key`

The private key is a secret. Keep it server-only.

## 10. Public versus private credentials

### Public Firebase web configuration

These values are bundled into browser JavaScript:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

They identify the Firebase project. They are not private keys.

### Private Firebase Admin credentials

These values stay on the server only:

- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`

They can verify tokens and manage users. Never expose them to browser code.

## 11. Free-tier notes

- Firebase Authentication Spark plan supports email/password authentication.
- Phone/SMS authentication is not free and must not be enabled.
- Review Firebase current pricing and limits before production use.
- Do not enable billing upgrades without user approval.

## 12. Stage B checklist

After you create the Firebase project, be ready to provide locally, without sharing secrets in chat:

- All six `NEXT_PUBLIC_FIREBASE_*` values.
- `FIREBASE_PROJECT_ID`.
- `FIREBASE_CLIENT_EMAIL`.
- `FIREBASE_PRIVATE_KEY`.

The application validates missing or placeholder values and returns a safe configuration error. It does not print secret values.
