export const dynamic = "force-dynamic";

export async function GET() {
  // Bracket access keeps these values dynamic so the running container,
  // rather than the Docker build, supplies the Supabase configuration.
  const env = process.env as Record<string, string | undefined>;
  const supabaseUrl = env["NEXT_PUBLIC_SUPABASE_URL"];
  const supabasePublishableKey = env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"];

  return Response.json(
    { supabaseUrl, supabasePublishableKey },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
