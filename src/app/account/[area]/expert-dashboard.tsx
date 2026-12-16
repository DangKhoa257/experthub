import Link from "next/link";
import { BookingGroups, DashboardCounts, DashboardSection } from "@/components/dashboard";
import { DashboardSubmit } from "@/components/dashboard-submit";
import { appointment } from "@/lib/booking";
import { money } from "@/lib/experts";
import { requireExpertArea } from "@/lib/supabase/account";
import { loadBookings } from "@/lib/supabase/bookings";
import type { Tables } from "@/lib/supabase/database.types";
import { saveExpertProfile, saveService, saveSlot } from "./management-actions";
import { ManagementNotice, type DashboardQuery } from "./management-ui";

function Duration({ value = 30 }: { value?: number }) {
  return (
    <label>
      Thời lượng
      <select name="duration" defaultValue={value}>
        <option value="30">30 phút</option>
        <option value="60">60 phút</option>
      </select>
    </label>
  );
}

function ServiceForm({ service }: { service?: Tables<"services"> }) {
  return (
    <form
      className="account-form management-form"
      action={saveService.bind(null, service?.id ?? null)}
    >
      <label>
        Tên dịch vụ
        <input name="title" defaultValue={service?.title} maxLength={120} required />
      </label>
      <label>
        Mô tả
        <textarea
          name="description"
          defaultValue={service?.description}
          maxLength={2000}
          required
          rows={3}
        />
      </label>
      <div className="management-fields">
        <label>
          Giá mô phỏng (VND)
          <input
            name="price"
            type="number"
            min="0"
            max="2147483647"
            defaultValue={service?.price_vnd}
            required
          />
        </label>
        <Duration value={service?.duration_minutes} />
      </div>
      <label className="dashboard-check">
        <input type="checkbox" name="active" defaultChecked={service?.active ?? true} /> Khách có
        thể đặt dịch vụ này
      </label>
      <DashboardSubmit>{service ? "Lưu dịch vụ" : "Thêm dịch vụ"}</DashboardSubmit>
    </form>
  );
}

function SlotForm({ slot }: { slot?: Tables<"slots"> }) {
  const start = slot ? Date.parse(slot.starts_at) : null;
  const local =
    start === null ? undefined : new Date(start + 7 * 3600_000).toISOString().slice(0, 16);
  const duration = slot
    ? (Date.parse(slot.ends_at) - Date.parse(slot.starts_at)) / 60_000
    : undefined;
  return (
    <form className="account-form management-form" action={saveSlot.bind(null, slot?.id ?? null)}>
      <div className="management-fields">
        <label>
          Bắt đầu (GMT+7)
          <input type="datetime-local" name="starts_at" defaultValue={local} required />
        </label>
        <Duration value={duration} />
      </div>
      <label className="dashboard-check">
        <input type="checkbox" name="active" defaultChecked={slot?.active ?? true} /> Mở khung giờ
        cho khách
      </label>
      <DashboardSubmit>{slot ? "Lưu khung giờ" : "Thêm khung giờ"}</DashboardSubmit>
    </form>
  );
}

export async function ExpertDashboard({ query }: { query: DashboardQuery }) {
  const { client, expertId } = await requireExpertArea();
  const header = (
    <div className="dashboard-head">
      <div className="eyebrow">Chuyên gia · Bản demo</div>
      <h1>Bảng điều khiển chuyên gia</h1>
      <nav className="dashboard-nav" aria-label="Các mục quản lý chuyên gia">
        <Link href="/account">← Tài khoản</Link>
        {expertId && (
          <>
            <a href="#profile">Hồ sơ</a>
            <a href="#services">Dịch vụ</a>
            <a href="#slots">Khung giờ</a>
            <a href="#appointments">Lịch được phân công</a>
          </>
        )}
      </nav>
    </div>
  );
  if (!expertId)
    return (
      <main className="wrap section dashboard">
        {header}
        <p className="notice">Tài khoản này chưa được gán hồ sơ chuyên gia.</p>
      </main>
    );

  const [profile, services, slots, bookings] = await Promise.all([
    client
      .from("experts")
      .select("slug,display_name,headline,bio,experience_years,skills,published,is_demo")
      .eq("id", expertId)
      .single(),
    client
      .from("services")
      .select("*", { count: "exact" })
      .eq("expert_id", expertId)
      .order("title"),
    client
      .from("slots")
      .select("*", { count: "exact" })
      .eq("expert_id", expertId)
      .gt("starts_at", new Date().toISOString())
      .order("starts_at"),
    loadBookings(client, expertId),
  ]);
  if (profile.error || services.error || slots.error)
    throw new Error("Unable to load expert workspace.");
  const { rows, snapshotTime } = bookings;
  const upcoming = rows.filter(
    (booking) => booking.status === "confirmed" && Date.parse(booking.starts_at) > snapshotTime,
  );
  const reserved = new Set(upcoming.map((booking) => booking.slot_id));
  const serviceFilter =
    query.services === "active" || query.services === "inactive" ? query.services : "all";
  const slotFilter =
    query.slots === "open" || query.slots === "reserved" || query.slots === "inactive"
      ? query.slots
      : "all";
  const shownServices = services.data.filter(
    (service) => serviceFilter === "all" || service.active === (serviceFilter === "active"),
  );
  const slotState = (slot: Tables<"slots">) =>
    reserved.has(slot.id) ? "reserved" : slot.active ? "open" : "inactive";
  const shownSlots = slots.data.filter(
    (slot) => slotFilter === "all" || slotState(slot) === slotFilter,
  );
  const earnings = rows.reduce(
    (total, row) => (row.status === "completed" ? total + row.price_vnd : total),
    0,
  );
  const expert = profile.data;
  return (
    <main className="wrap section dashboard">
      {header}
      <DashboardCounts
        entries={[
          ["Lịch sắp tới", upcoming.length],
          ["Dịch vụ đang mở", services.data.filter((service) => service.active).length],
          ["Khung giờ tương lai", slots.count ?? slots.data.length],
          ["Thu nhập mô phỏng từ lịch đã xong", money(earnings)],
        ]}
      />
      <DashboardSection id="profile" title="Hồ sơ chuyên môn">
        <ManagementNotice section="profile" query={query} />
        <p>
          {expert.published ? "Đang công khai" : "Đang ẩn"}
          {expert.is_demo ? " · Hồ sơ hư cấu" : ""}
        </p>
        {expert.published && expert.is_demo && (
          <Link href={`/experts/${expert.slug}`} className="textlink">
            Xem hồ sơ công khai
          </Link>
        )}
        <form className="account-form management-form" action={saveExpertProfile}>
          <label>
            Tên chuyên gia
            <input name="display_name" defaultValue={expert.display_name} maxLength={80} required />
          </label>
          <label>
            Chức danh
            <input name="headline" defaultValue={expert.headline} maxLength={120} required />
          </label>
          <label>
            Giới thiệu
            <textarea name="bio" defaultValue={expert.bio} maxLength={3000} rows={4} required />
          </label>
          <label>
            Số năm kinh nghiệm
            <input
              name="experience"
              type="number"
              min="0"
              max="60"
              defaultValue={expert.experience_years}
              required
            />
          </label>
          <label>
            Kỹ năng (mỗi dòng một kỹ năng, tối đa 20)
            <textarea name="skills" defaultValue={expert.skills.join("\n")} rows={3} required />
          </label>
          <DashboardSubmit>Lưu hồ sơ chuyên môn</DashboardSubmit>
        </form>
      </DashboardSection>
      <DashboardSection id="services" title="Dịch vụ tư vấn">
        <ManagementNotice section="services" query={query} />
        <p>
          Thay đổi dịch vụ áp dụng với lượt đặt mới. Biên nhận cũ giữ giá và tên tại thời điểm đặt.
        </p>
        <nav className="dashboard-nav" aria-label="Lọc dịch vụ">
          {[
            ["all", "Tất cả"],
            ["active", "Đang mở"],
            ["inactive", "Đang tắt"],
          ].map(([value, label]) => (
            <Link
              key={value}
              href={`?services=${value}&slots=${slotFilter}#services`}
              aria-current={value === serviceFilter ? "true" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        {!shownServices.length && <p className="dashboard-empty">Chưa có dịch vụ trong mục này.</p>}
        {shownServices.map((service) => (
          <details className="management-item" key={service.id}>
            <summary>
              {service.title} · {service.duration_minutes} phút · {money(service.price_vnd)} ·{" "}
              {service.active ? "Đang mở" : "Đang tắt"}
            </summary>
            <ServiceForm service={service} />
          </details>
        ))}
        <details className="management-item">
          <summary>Tạo dịch vụ</summary>
          <ServiceForm />
        </details>
      </DashboardSection>
      <DashboardSection id="slots" title="Khung giờ làm việc">
        <ManagementNotice section="slots" query={query} />
        <p>Chỉnh sửa khung giờ tương lai theo giờ Việt Nam. Khung đã được đặt sẽ bị khóa.</p>
        <nav className="dashboard-nav" aria-label="Lọc khung giờ">
          {[
            ["all", "Tất cả"],
            ["open", "Còn trống"],
            ["reserved", "Đã đặt"],
            ["inactive", "Đang tắt"],
          ].map(([value, label]) => (
            <Link
              key={value}
              href={`?slots=${value}&services=${serviceFilter}#slots`}
              aria-current={value === slotFilter ? "true" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        {!shownSlots.length && (
          <p className="dashboard-empty">Chưa có khung giờ tương lai trong mục này.</p>
        )}
        {shownSlots.map((slot) => (
          <details className="management-item" key={slot.id}>
            <summary>
              {appointment(slot.starts_at, slot.ends_at)} ·{" "}
              {reserved.has(slot.id) ? "Đã được đặt" : slot.active ? "Đang mở" : "Đang tắt"}
            </summary>
            {reserved.has(slot.id) ? (
              <p>Biên nhận giữ nguyên khung giờ đã đặt.</p>
            ) : (
              <SlotForm slot={slot} />
            )}
          </details>
        ))}
        <details className="management-item">
          <summary>Tạo khung giờ</summary>
          <SlotForm />
        </details>
      </DashboardSection>
      <section id="appointments" aria-labelledby="appointments-heading">
        <h2 id="appointments-heading">Lịch được phân công</h2>
        <p>Mở chi tiết để đánh dấu hoàn thành sau khi buổi tư vấn kết thúc.</p>
        <BookingGroups rows={rows} now={snapshotTime} expert />
      </section>
    </main>
  );
}
