import { createClient } from "@supabase/supabase-js";

// The user's own external Supabase project (public URL + publishable key only).
// Lovable Cloud stays the app's main backend via "@/integrations/supabase/client".
export const EXTERNAL_SUPABASE_URL = "https://sesgfnnscqmmwrikyxom.supabase.co";
export const EXTERNAL_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_af_UsMYzOjtA_-1sjB0Tcg_9jVmvukN";

let _client: ReturnType<typeof createClient> | undefined;
export function getExternalSupabase() {
  if (!_client) {
    _client = createClient(EXTERNAL_SUPABASE_URL, EXTERNAL_SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, storageKey: "noesis-external-auth" },
    });
  }
  return _client;
}
