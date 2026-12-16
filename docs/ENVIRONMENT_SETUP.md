# Environment Setup Guide for EduSpark

This guide explains how to configure `.env.local` for EduSpark. It does not ask you to send secrets through chat. Enter all real values locally.

## 1. File rules

- `.env.local` is ignored by Git.
- `.env.example` is committed and contains placeholders only.
- Never commit real credentials.
- Never print secret values in logs or terminal output.
- Never put private Firebase Admin or Supabase service-role values in `NEXT_PUBLIC_*` variables.

## 2. Create the local environment file

From the project root:

```bash
cp .env.example .env.local
```

Then replace every placeholder with the value from your Firebase and Supabase projects.

## 3. Complete environment template

```dotenv
# Application URL
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Firebase Authentication client configuration (public)
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_web_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_firebase_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_firebase_web_app_id

# Firebase Admin SDK configuration (server-only secrets)
FIREBASE_PROJECT_ID=your_firebase_project_id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your_project_id.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nREPLACE_WITH_PRIVATE_KEY\n-----END PRIVATE KEY-----\n"

# Supabase configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
SUPABASE_STORAGE_BUCKET=academic-resources

# Application policy
EDUSPARK_PAYMENT_MODE=simulated_demo
EDUSPARK_PRICE_INR=59

# Optional future payment gateway values (keep commented until approved)
# RAZORPAY_KEY_ID=your_razorpay_key_id
# RAZORPAY_KEY_SECRET=your_razorpay_key_secret
# RAZORPAY_WEBHOOK_SECRET=your_razorpay_webhook_secret
```

## 4. Variable groups

### 4.1 Public browser variables

These variables use the `NEXT_PUBLIC_` prefix and may be bundled into browser JavaScript:

- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 4.2 Server-only secrets

These variables must not use the `NEXT_PUBLIC_` prefix and must not be imported into client components:

- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

### 4.3 Non-secret configuration

- `SUPABASE_STORAGE_BUCKET`
- `EDUSPARK_PAYMENT_MODE`
- `EDUSPARK_PRICE_INR`

## 5. Validation behavior

The application already has configuration guards:

- `src/lib/firebase/config.js` rejects missing or placeholder public Firebase values.
- `src/server/firebase/admin.js` rejects missing or placeholder Firebase Admin values.
- `src/server/supabase/adminClient.js` rejects missing or placeholder Supabase server values.

These guards return safe messages. They do not include credential values.

If configuration is missing, authenticated pages and APIs return a service-unavailable state or a safe `503` response. Public pages still work.

## 6. Private key formatting

`FIREBASE_PRIVATE_KEY` may be stored with escaped `\n` sequences. The application converts them to real newlines. You may also remove surrounding quotes if your local format requires it.

Never edit the key content beyond formatting. Do not share it in chat.

## 7. Security checks

Before running the app, verify:

- `.env.local` is ignored by Git.
- `.env.example` has no real values.
- No service-account JSON is committed.
- No private key is in browser code.
- No secret value appears in terminal output.
- No `NEXT_PUBLIC_` variable contains a private key.

## 8. Stage B verification commands

After `.env.local` is complete, run:

- `npm run lint`
- `npm run test`
- `npm run db:validate`
- `npm run db:test`
- `npm run build`

Live authentication and database tests require real services and are documented separately. Do not claim them as passed until they are tested.
