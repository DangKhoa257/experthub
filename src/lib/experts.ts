export const categories = [
  { slug: "data-ai", name: "Data & AI", description: "Dữ liệu, ML, AI", icon: "✳" },
  { slug: "cong-nghe", name: "Công nghệ", description: "Lập trình, phần mềm", icon: "⌘" },
  { slug: "marketing", name: "Marketing", description: "Growth, thương hiệu", icon: "◈" },
  { slug: "kinh-doanh", name: "Kinh doanh", description: "Startup, quản trị", icon: "▣" },
  { slug: "nghe-nghiep", name: "Nghề nghiệp", description: "CV, phỏng vấn", icon: "◇" },
  { slug: "thiet-ke", name: "Thiết kế", description: "UI/UX, sản phẩm", icon: "✿" },
] as const;

export type CategorySlug = (typeof categories)[number]["slug"];
export type Expert = {
  slug: string;
  name: string;
  role: string;
  category: CategorySlug;
  tags: readonly string[];
  price: number;
  bio: string;
  color: string;
  initials: string;
};

const people: Omit<Expert, "slug" | "initials">[] = [
  {
    name: "Minh Anh",
    role: "Cố vấn Data & AI",
    category: "data-ai",
    tags: ["Data Analyst", "Python", "AI"],
    price: 450000,
    bio: "Cùng bạn xây dựng lộ trình học dữ liệu từ nền tảng đến dự án đầu tiên.",
    color: "#dce6d1",
  },
  {
    name: "Gia Huy",
    role: "Kỹ sư phần mềm",
    category: "cong-nghe",
    tags: ["Full-stack", "Web", "System Design"],
    price: 550000,
    bio: "Trao đổi về kỹ năng lập trình, kiến trúc ứng dụng và phát triển nghề nghiệp.",
    color: "#eadbc8",
  },
  {
    name: "Thanh Vy",
    role: "Cố vấn thương hiệu",
    category: "marketing",
    tags: ["Marketing", "Thương hiệu", "Growth"],
    price: 400000,
    bio: "Biến định vị thương hiệu thành những bước thử nghiệm có thể thực hiện.",
    color: "#e4dbeb",
  },
  {
    name: "Quang Nam",
    role: "Cố vấn kinh doanh",
    category: "kinh-doanh",
    tags: ["Startup", "Kinh doanh", "Chiến lược"],
    price: 650000,
    bio: "Thảo luận mô hình kinh doanh, khách hàng mục tiêu và kế hoạch ra mắt.",
    color: "#dce3df",
  },
  {
    name: "Hà Linh",
    role: "Cố vấn nghề nghiệp",
    category: "nghe-nghiep",
    tags: ["CV", "Phỏng vấn", "Hướng nghiệp"],
    price: 300000,
    bio: "Cùng chuẩn bị CV, luyện phỏng vấn và tìm hướng đi phù hợp.",
    color: "#e7e7ce",
  },
  {
    name: "Đức Phúc",
    role: "Nhà thiết kế sản phẩm",
    category: "thiet-ke",
    tags: ["UI/UX", "Figma", "Product Design"],
    price: 350000,
    bio: "Góp ý portfolio và cách tiếp cận bài toán thiết kế sản phẩm.",
    color: "#d9e5e6",
  },
  {
    name: "Bảo Ngọc",
    role: "Cố vấn phân tích dữ liệu",
    category: "data-ai",
    tags: ["SQL", "Dashboard", "Data Analyst"],
    price: 380000,
    bio: "Luyện tư duy phân tích và kể chuyện bằng dữ liệu qua ví dụ thực hành.",
    color: "#dfe9dd",
  },
  {
    name: "Tuấn Kiệt",
    role: "Kỹ sư frontend",
    category: "cong-nghe",
    tags: ["React", "TypeScript", "Web"],
    price: 420000,
    bio: "Xây dựng nền tảng frontend vững chắc và cải thiện chất lượng mã nguồn.",
    color: "#e8dfd1",
  },
  {
    name: "Mỹ Duyên",
    role: "Chuyên gia nội dung",
    category: "marketing",
    tags: ["Content", "SEO", "Marketing"],
    price: 320000,
    bio: "Lập kế hoạch nội dung rõ mục tiêu và phù hợp nguồn lực nhỏ.",
    color: "#ece1e8",
  },
  {
    name: "Khánh Toàn",
    role: "Cố vấn vận hành",
    category: "kinh-doanh",
    tags: ["Vận hành", "Quản trị", "Startup"],
    price: 480000,
    bio: "Sắp xếp quy trình và xác định ưu tiên khi đội nhóm đang phát triển.",
    color: "#e2e8db",
  },
  {
    name: "Phương Thảo",
    role: "Cố vấn chuyển ngành",
    category: "nghe-nghiep",
    tags: ["Chuyển ngành", "CV", "Phỏng vấn"],
    price: 350000,
    bio: "Xác định kỹ năng chuyển đổi và lập kế hoạch ứng tuyển thực tế.",
    color: "#eae6d5",
  },
  {
    name: "Hoàng Long",
    role: "Nhà thiết kế UX",
    category: "thiet-ke",
    tags: ["UX Research", "Figma", "Portfolio"],
    price: 390000,
    bio: "Xem lại quy trình nghiên cứu và cách trình bày một case study thiết kế.",
    color: "#dce6e9",
  },
];

const slugs = [
  "minh-anh",
  "gia-huy",
  "thanh-vy",
  "quang-nam",
  "ha-linh",
  "duc-phuc",
  "bao-ngoc",
  "tuan-kiet",
  "my-duyen",
  "khanh-toan",
  "phuong-thao",
  "hoang-long",
];
export const experts: Expert[] = people.map((person, index) => ({
  ...person,
  slug: slugs[index],
  initials: person.name
    .split(" ")
    .map((word) => word[0])
    .join(""),
}));
const vietnameseNumber = new Intl.NumberFormat("vi-VN");
const englishVnd = new Intl.NumberFormat("en-US", { style: "currency", currency: "VND" });
export const money = (amount: number, language: "vi" | "en" = "vi") =>
  language === "en" ? englishVnd.format(amount) : `${vietnameseNumber.format(amount)}đ`;
