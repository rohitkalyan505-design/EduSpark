import { createClient } from "@supabase/supabase-js";
import { ConfigurationError } from "@/server/errors";

let cachedClient = null;
let cachedSignature = "";

/**
 * Returns the server-only Supabase configuration from environment variables.
 * @returns {{ url: string, serviceRoleKey: string }}
 */
export function getSupabaseAdminConfig() {
  return {
    url: (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim(),
    serviceRoleKey: (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim(),
  };
}

/**
 * Returns true when the server-only Supabase URL and service role key are set
 * and are not placeholders from .env.example.
 * @param {{ url?: string, serviceRoleKey?: string }} config
 * @returns {boolean}
 */
export function isSupabaseAdminConfigured(config) {
  if (!config) return false;
  const { url, serviceRoleKey } = config;
  if (!url || !serviceRoleKey) return false;
  if (url.includes("your-project-ref") || url.startsWith("your_")) return false;
  if (serviceRoleKey.startsWith("your_") || serviceRoleKey.length < 20) return false;
  return /^https?:\/\//.test(url);
}

/**
 * Returns the lazy server-only Supabase client using the service role key.
 * This client bypasses RLS, so callers must always verify Firebase identity
 * and run authorization policies before using it.
 * @returns {import("@supabase/supabase-js").SupabaseClient}
 */
export function getSupabaseAdminClient() {
  const config = getSupabaseAdminConfig();
  if (!isSupabaseAdminConfigured(config)) {
    throw new ConfigurationError(
      "Supabase server configuration is missing. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on the server."
    );
  }

  const signature = `${config.url}:${config.serviceRoleKey.slice(-8)}`;
  if (cachedClient && cachedSignature === signature) {
    return cachedClient;
  }

  cachedClient = createClient(config.url, config.serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  cachedSignature = signature;
  return cachedClient;
}

