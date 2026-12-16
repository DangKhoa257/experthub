import { experts } from "./experts";

const sampleProfiles = {
  "minh-anh": [
    ["Rà soát mục tiêu nghề nghiệp", 30, 200000],
    ["Lập kế hoạch chuyển ngành", 60, 350000],
  ],
  "duc-phuc": [
    ["Góp ý prototype Figma", 30, 350000],
    ["Rà soát portfolio thiết kế", 60, 530000],
  ],
  "thanh-vy": [
    ["Định vị thương hiệu", 30, 400000],
    ["Lập kế hoạch thử nghiệm thương hiệu", 60, 580000],
  ],
} as const;

export const demoCatalog = experts.flatMap((expert) => {
  const slug = expert.slug as keyof typeof sampleProfiles;
  if (!Object.hasOwn(sampleProfiles, slug)) return [];
  return [{ ...expert, services: sampleProfiles[slug] }];
});
