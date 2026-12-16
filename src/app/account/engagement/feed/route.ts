import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { loadFeed } from "@/lib/supabase/engagement";

export async function GET() {
  const [client, user] = await Promise.all([supabaseServer(), currentUser()]);
  if (!client || !user) return new Response(null, { status: 401 });
  return Response.json(await loadFeed(client), {
    headers: { "Cache-Control": "private, no-store" },
  });
}
