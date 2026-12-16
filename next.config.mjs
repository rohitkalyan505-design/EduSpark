const isDevelopment = process.env.NODE_ENV !== "production";

/**
 * Baseline Content-Security-Policy tailored for Next.js 16 App Router.
 * - Development allows `'unsafe-eval'` and `ws:`/`wss:` for Turbopack HMR.
 * - `'unsafe-inline'` is retained for scripts/styles because Next.js inline
 *   hydration payloads are not yet nonce-injected in Phase 2.2.
 * - Future phases must tighten `connect-src` / `frame-src` explicitly for
 *   Firebase Auth, Supabase, and the authorized payment gateway, and evaluate
 *   nonce-based `script-src` + `upgrade-insecure-requests` for HTTPS production.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  isDevelopment
    ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
    : "script-src 'self' 'unsafe-inline'",
  isDevelopment
    ? "connect-src 'self' ws: wss: https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com"
    : "connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com",
].join("; ");

const securityHeaders = [
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
  {
    key: "Content-Security-Policy",
    value: contentSecurityPolicy,
  },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Allow the Playwright/dev-server origin 127.0.0.1 to use Next.js dev resources (HMR).
  allowedDevOrigins: ["127.0.0.1"],
  experimental: {
    // Required on this Windows host because childProcesses fails with EACCES 127.0.0.1:61907
    // and workerThreads falls back to childProcesses on Node.js >=24.13.1.
    turbopackPluginRuntimeStrategy: "forceWorkerThreads",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
