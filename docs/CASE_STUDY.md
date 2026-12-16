# ExpertHub portfolio case study

[English](#english) · [Tiếng Việt](#tiếng-việt) · [Architecture and ERD](V2_SYSTEM_MAPS.md) · [Evidence and resume bullets](#resume-bullets)

## English

### Product brief

ExpertHub is a Vietnamese-first portfolio application that lets someone find a fictional specialist and rehearse a one-to-one consultation. A visitor can try the complete customer and expert loop without signing up. The managed reviewer workspace demonstrates the same concepts with real authentication, booking constraints and realtime updates. Experts, consultations, payments and earnings are simulated. No market validation or real customer outcomes are claimed.

### Walkthrough

Start in [Vietnamese](https://experthub-three.vercel.app/demo) or [English](https://experthub-three.vercel.app/en/demo) on production. The [recorded walkthrough](screenshots/flagship-walkthrough.webm) opens the v2.0 English landing page, finds and saves a design specialist, confirms a simulated checkout, sends a message, switches to the expert view, marks the consultation complete, and submits a review from the customer view. The recorded mutations run offline. To reproduce the captures, serve the v2.0 production build on port 45523 and run `npx playwright install chromium` followed by `node scripts/record-portfolio.mjs http://localhost:45523 docs/screenshots` from the repository root. [Production verification](PROJECT_STATUS.md#status--v200-production)

### Engineering decisions

The managed application shares Next.js handlers across locales. Public product metadata and the sitemap use stable URLs. Private routes use reviewer-only authentication. PostgreSQL enforces slot locking, pricing snapshots and role checks. Private Supabase Realtime broadcasts tell authenticated clients to reload their own durable records. Demo Mode uses a separate in-memory workspace with no database writes.

On-demand multilingual E5 runs on a first-party Node CPU function. The server checks catalog eligibility and indexed profile content before ranking. Keyword results are visible while inference runs and remain available if the model cannot serve the request. The v2.0 evaluation compared six ranking policies using a tuning split, a separate bilingual evaluation, and a Vietnamese confirmation cohort. A promising aggregate result did not hold across languages and the independent confirmation set, so the verified v1.5 ranking remains active. [Benchmark and raw evidence](AI_MATCHING.md#v20-ranking-experiments)

### Scope and limitations

The portfolio uses Vercel Hobby and Supabase Free. Public self-service registration and payments remain disabled. Demo Mode keeps simulated bookings and messages in the browser. Benchmark labels are synthetic and recorded Lighthouse checks are lab results. Public traffic capacity, business conversion and actual mentoring outcomes are unmeasured.

## Tiếng Việt

### Bài toán sản phẩm

ExpertHub mô phỏng hành trình tìm chuyên gia và chuẩn bị cho một buổi tư vấn 1:1. Chế độ demo cho phép trải nghiệm cả vai trò khách hàng và chuyên gia mà không cần tài khoản. Khu vực dành cho reviewer sử dụng xác thực, lịch hẹn và cập nhật realtime thật. Chuyên gia, dịch vụ và khoản thanh toán đều là dữ liệu hư cấu.

### Hành trình trải nghiệm

Mở Demo Mode v2.0 trên website thật bằng [tiếng Việt](https://experthub-three.vercel.app/demo) hoặc [tiếng Anh](https://experthub-three.vercel.app/en/demo), hoặc xem [video thao tác](screenshots/flagship-walkthrough.webm). Video đi từ trang chủ tiếng Anh đến chọn chuyên gia thiết kế, lưu hồ sơ, đặt lịch, gửi tin nhắn, hoàn thành buổi tư vấn ở vai trò chuyên gia và gửi đánh giá ở vai trò khách hàng. Các thao tác ghi dữ liệu demo chạy offline. [Kết quả xác minh production](PROJECT_STATUS.md#status--v200-production)

### Quyết định kỹ thuật

Hai ngôn ngữ dùng chung hệ thống route Next.js. PostgreSQL xác lập giá, khóa khung giờ và kiểm tra quyền ở các thao tác đặt lịch. Thông báo Realtime riêng tư yêu cầu ứng dụng tải lại dữ liệu mà người dùng được phép đọc. Demo Mode lưu trạng thái riêng trong bộ nhớ của tab nên không ảnh hưởng đến lịch hẹn production.

E5 chỉ chạy khi người dùng gửi yêu cầu ghép chuyên gia. Bộ lọc thời lượng, ngân sách, danh mục và lịch trống được áp dụng trước khi xếp hạng. Các thử nghiệm xếp hạng v2.0 có bộ chọn tham số và bộ kiểm tra độc lập. Kết quả theo ngôn ngữ và bộ xác nhận bổ sung chưa đủ để thay phương án đang hoạt động. Giao diện ghi rõ khi dùng gợi ý từ khóa. [Kết quả AI](AI_MATCHING.md#v20-ranking-experiments)

### Giới hạn

Đây là sản phẩm portfolio, không thu tiền hoặc mở đăng ký công khai. Điểm Lighthouse là phép đo trong phòng thử nghiệm. Bộ benchmark đo hồ sơ mô phỏng và chưa đại diện cho chất lượng ghép chuyên gia ngoài thực tế.

## Resume bullets

- Built a bilingual expert-discovery and simulated booking app with Next.js, TypeScript and Supabase, with PostgreSQL-enforced prices, slot locking and owner-level access controls. [Schema and authorization](DATABASE_SCHEMA.md)
- Implemented a browser-only customer/expert walkthrough spanning discovery, favorites, booking, messaging and reviews. Verified the interaction loop with networking disabled. [Walkthrough](screenshots/flagship-walkthrough.webm) · [Test](../tests/integration/experience.spec.mjs)
- Evaluated six multilingual E5 and lexical ranking policies on 62 labeled cases across tuning, bilingual holdout and Vietnamese confirmation, and retained the verified baseline when the candidate did not pass confirmation. [Benchmarks](AI_MATCHING.md#v20-ranking-experiments)

## AI-assisted development

The owner sets scope, branding and release approvals. AI assistance was used for implementation drafts, localization, evaluation fixtures, test automation, and documentation. Benchmark and CI scores are recorded from actual runs. Synthetic query labels and demo identities are editorial fixtures. Candidate policies were reviewed against separate test sets before any release decision.
