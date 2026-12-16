import "server-only";

function secureOrigin(value: string, name: string) {
  const url = new URL(value);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    ((!local || process.env.VERCEL) && url.protocol !== "https:") ||
    (url.protocol !== "https:" && url.protocol !== "http:") ||
    (local && process.env.VERCEL) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error(`${name} must be an HTTPS origin outside local development.`);
  }
  return url.origin;
}

export function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url && !key) return null;
  if (!url || !key) throw new Error("Set both Supabase public variables.");
  // Accept public keys only, including the legacy anon key emitted by local CLI versions.
  const legacyRole = () => {
    try {
      return JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString()).role;
    } catch {
      return null;
    }
  };
  if (!key.startsWith("sb_publishable_") && legacyRole() !== "anon") {
    throw new Error("Expected a Supabase publishable or anon key.");
  }
  return { url: secureOrigin(url, "NEXT_PUBLIC_SUPABASE_URL"), key };
}

export function siteUrl() {
  return secureOrigin(
    process.env.EXPERTHUB_SITE_URL || "http://localhost:3000",
    "EXPERTHUB_SITE_URL",
  );
}

export function reviewerOnly() {
  return process.env.EXPERTHUB_REVIEWER_ONLY === "true";
}
