import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let browserClient: SupabaseClient | null = null;
let clientPromise: Promise<SupabaseClient | null> | null = null;

export function getSupabaseBrowserClient(): Promise<SupabaseClient | null> {
  if (browserClient) return Promise.resolve(browserClient);
  if (!clientPromise) {
    clientPromise = fetch("/api/config", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return null;
        const config = (await response.json()) as {
          supabaseUrl?: string;
          supabasePublishableKey?: string;
        };
        if (!config.supabaseUrl || !config.supabasePublishableKey) return null;
        browserClient = createClient(config.supabaseUrl, config.supabasePublishableKey, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
          },
        });
        return browserClient;
      })
      .catch(() => null);
  }
  return clientPromise;
}
