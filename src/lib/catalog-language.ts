import { translate, type Language } from "./i18n.ts";
import type { Expert } from "./experts";

// Translate the deterministic seed template without replacing a reviewer's edits.
export function localizedProfile<T extends Expert>(profile: T, language: Language): T {
  if (language === "vi") return profile;
  const t = (message: string) => translate(language, message);
  const pattern =
    /^Hồ sơ hư cấu minh họa (\d+) năm kinh nghiệm về (.+?) trong (.+?)\. Buổi trao đổi tập trung vào cách (.+?)\. Bạn có thể mang theo một ví dụ đã loại bỏ thông tin cá nhân\.$/;
  const match = pattern.exec(profile.bio);
  const translated = match && match.slice(2).map(t);
  const templated = translated && match && translated[1] !== match[3] && translated[2] !== match[4];
  const role = profile.role.startsWith("Cố vấn ") ? profile.role.slice(7) : "";
  return {
    ...profile,
    role: role && templated ? `Advisor in ${t(role)}` : t(profile.role),
    tags: profile.tags.map(t),
    bio:
      match && translated && templated
        ? `Fictional profile with ${match[1]} years of experience in ${translated[0]} ${translated[1]}. The session focuses on how to ${translated[2]}. Bring an example with personal information removed.`
        : t(profile.bio),
  };
}
