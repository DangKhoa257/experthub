import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { supabaseConfig } from "@/lib/supabase/config";

export async function GET(request: Request) {
  const headers = {
    "Cache-Control": "private, no-store",
    "Cross-Origin-Resource-Policy": "same-origin",
  };
  if (request.headers.get("sec-fetch-site") !== "same-origin") {
    return new Response(null, { status: 403, headers });
  }
  const config = supabaseConfig();
  const [client, user] = await Promise.all([supabaseServer(), currentUser()]);
  if (!client || !user || !config) return new Response(null, { status: 401, headers });
  const { data, error } = await client.auth.getSession();
  if (error || !data.session || data.session.user.id !== user.id) {
    return new Response(null, { status: 401, headers });
  }
  return Response.json(
    { ...config, token: data.session.access_token, expiresAt: data.session.expires_at },
    { headers },
  );
}
