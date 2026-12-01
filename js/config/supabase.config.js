/**
 * AVERO — Supabase Configuration
 * By RaynTech
 *
 * Replace the placeholder values below with your own Supabase project URL
 * and publishable/anon key. NEVER place a service_role key or OAuth client
 * secret in frontend code.
 */

export const SUPABASE_CONFIG = Object.freeze({
  url: "YOUR_SUPABASE_PROJECT_URL",
  anonKey: "YOUR_SUPABASE_PUBLISHABLE_ANON_KEY"
});

/**
 * Determine whether valid-looking Supabase credentials have been configured.
 * @returns {boolean}
 */
export function isSupabaseConfigured() {
  const { url, anonKey } = SUPABASE_CONFIG;
  return (
    typeof url === "string" &&
    url.startsWith("https://") &&
    !url.includes("YOUR_SUPABASE") &&
    typeof anonKey === "string" &&
    anonKey.length > 20 &&
    !anonKey.includes("YOUR_SUPABASE")
  );
}

