import "server-only";

export function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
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
  return { url, key };
}

export function siteUrl() {
  const url = new URL(process.env.EXPERTHUB_SITE_URL || "http://localhost:3000");
  if (
    url.protocol !== "https:" &&
    !(url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
  ) {
    throw new Error("EXPERTHUB_SITE_URL must use HTTPS outside localhost.");
  }
  return url.origin;
}
