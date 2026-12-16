import { getI18n } from "@/lib/i18n-server";
import Link from "@/components/locale";
import { BookingGroups, DashboardCounts, DashboardSection } from "@/components/dashboard";
import { DashboardSubmit } from "@/components/dashboard-submit";
import { appointment } from "@/lib/booking";
import { money } from "@/lib/experts";
import { requireExpertArea } from "@/lib/supabase/account";
import { loadBookings } from "@/lib/supabase/bookings";
import type { Tables } from "@/lib/supabase/database.types";
import { saveExpertProfile, saveService, saveSlot } from "./management-actions";
import { ManagementNotice, type DashboardQuery } from "./management-ui";

async function Duration({ value = 30 }: { value?: number }) {
  const { t } = await getI18n();
  return (
    <label>
      {t("Thời lượng")}
      <select name="duration" defaultValue={value}>
        <option value="30">{t("30 phút")}</option>
        <option value="60">{t("60 phút")}</option>
      </select>
    </label>
  );
}

async function ServiceForm({ service }: { service?: Tables<"services"> }) {
  const { t } = await getI18n();
  return (
    <form
      className="account-form management-form"
      action={saveService.bind(null, service?.id ?? null)}
    >
      <label>
        {t("Tên dịch vụ")}
        <input name="title" defaultValue={service?.title} maxLength={120} required />
      </label>
      <label>
        {t("Mô tả")}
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
          {t("Giá mô phỏng (VND)")}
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
        <input type="checkbox" name="active" defaultChecked={service?.active ?? true} />
        {" " + t("Khách có thể đặt dịch vụ này")}
      </label>
      <DashboardSubmit>{service ? t("Lưu dịch vụ") : t("Thêm dịch vụ")}</DashboardSubmit>
    </form>
  );
}

async function SlotForm({ slot }: { slot?: Tables<"slots"> }) {
  const { t } = await getI18n();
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
          {t("Bắt đầu (GMT+7)")}
          <input type="datetime-local" name="starts_at" defaultValue={local} required />
        </label>
        <Duration value={duration} />
      </div>
      <label className="dashboard-check">
        <input type="checkbox" name="active" defaultChecked={slot?.active ?? true} />
        {" " + t("Mở khung giờ cho khách")}
      </label>
      <DashboardSubmit>{slot ? t("Lưu khung giờ") : t("Thêm khung giờ")}</DashboardSubmit>
    </form>
  );
}

export async function ExpertDashboard({ query }: { query: DashboardQuery }) {
  const { language, t } = await getI18n();
  const { client, expertId } = await requireExpertArea();
  const header = (
    <div className="dashboard-head">
      <div className="eyebrow">{t("Chuyên gia · Bản demo")}</div>
      <h1>{t("Bảng điều khiển chuyên gia")}</h1>
      <nav className="dashboard-nav" aria-label={t("Các mục quản lý chuyên gia")}>
        <Link href="/account">{t("← Tài khoản")}</Link>
        {expertId && (
          <>
            <a href="#profile">{t("Hồ sơ")}</a>
            <a href="#services">{t("Dịch vụ")}</a>
            <a href="#slots">{t("Khung giờ")}</a>
            <a href="#appointments">{t("Lịch được phân công")}</a>
          </>
        )}
      </nav>
    </div>
  );
  if (!expertId)
    return (
      <main className="wrap section dashboard">
        {header}
        <p className="notice">{t("Tài khoản này chưa được gán hồ sơ chuyên gia.")}</p>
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
          [t("Lịch sắp tới"), upcoming.length],
          [t("Dịch vụ đang mở"), services.data.filter((service) => service.active).length],
          [t("Khung giờ tương lai"), slots.count ?? slots.data.length],
          [t("Thu nhập mô phỏng từ lịch đã xong"), money(earnings, language)],
        ]}
      />
      <DashboardSection id="profile" title={t("Hồ sơ chuyên môn")}>
        <ManagementNotice section="profile" query={query} />
        <p>
          {expert.published ? t("Đang công khai") : t("Đang ẩn")}
          {expert.is_demo ? t(" · Hồ sơ hư cấu") : ""}
        </p>
        {expert.published && expert.is_demo && (
          <Link href={`/experts/${expert.slug}`} className="textlink">
            {t("Xem hồ sơ công khai")}
          </Link>
        )}
        <form className="account-form management-form" action={saveExpertProfile}>
          <label>
            {t("Tên chuyên gia")}
            <input name="display_name" defaultValue={expert.display_name} maxLength={80} required />
          </label>
          <label>
            {t("Chức danh")}
            <input name="headline" defaultValue={expert.headline} maxLength={120} required />
          </label>
          <label>
            {t("Giới thiệu")}
            <textarea name="bio" defaultValue={expert.bio} maxLength={3000} rows={4} required />
          </label>
          <label>
            {t("Số năm kinh nghiệm")}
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
            {t("Kỹ năng (mỗi dòng một kỹ năng, tối đa 20)")}
            <textarea name="skills" defaultValue={expert.skills.join("\n")} rows={3} required />
          </label>
          <DashboardSubmit>{t("Lưu hồ sơ chuyên môn")}</DashboardSubmit>
        </form>
      </DashboardSection>
      <DashboardSection id="services" title={t("Dịch vụ tư vấn")}>
        <ManagementNotice section="services" query={query} />
        <p>
          {t(
            "Thay đổi dịch vụ áp dụng với lượt đặt mới. Biên nhận cũ giữ giá và tên tại thời điểm đặt.",
          )}
        </p>
        <nav className="dashboard-nav" aria-label={t("Lọc dịch vụ")}>
          {[
            ["all", t("Tất cả")],
            ["active", t("Đang mở")],
            ["inactive", t("Đang tắt")],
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
        {!shownServices.length && (
          <p className="dashboard-empty">{t("Chưa có dịch vụ trong mục này.")}</p>
        )}
        {shownServices.map((service) => (
          <details className="management-item" key={service.id}>
            <summary>
              {t(service.title)} · {service.duration_minutes}
              {" " + t("phút ·") + " "}
              {money(service.price_vnd, language)} · {service.active ? t("Đang mở") : t("Đang tắt")}
            </summary>
            <ServiceForm service={service} />
          </details>
        ))}
        <details className="management-item">
          <summary>{t("Tạo dịch vụ")}</summary>
          <ServiceForm />
        </details>
      </DashboardSection>
      <DashboardSection id="slots" title={t("Khung giờ làm việc")}>
        <ManagementNotice section="slots" query={query} />
        <p>{t("Chỉnh sửa khung giờ tương lai theo giờ Việt Nam. Khung đã được đặt sẽ bị khóa.")}</p>
        <nav className="dashboard-nav" aria-label={t("Lọc khung giờ")}>
          {[
            ["all", t("Tất cả")],
            ["open", t("Còn trống")],
            ["reserved", t("Đã đặt")],
            ["inactive", t("Đang tắt")],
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
          <p className="dashboard-empty">{t("Chưa có khung giờ tương lai trong mục này.")}</p>
        )}
        {shownSlots.map((slot) => (
          <details className="management-item" key={slot.id}>
            <summary>
              {appointment(slot.starts_at, slot.ends_at, language)} ·{" "}
              {reserved.has(slot.id)
                ? t("Đã được đặt")
                : slot.active
                  ? t("Đang mở")
                  : t("Đang tắt")}
            </summary>
            {reserved.has(slot.id) ? (
              <p>{t("Biên nhận giữ nguyên khung giờ đã đặt.")}</p>
            ) : (
              <SlotForm slot={slot} />
            )}
          </details>
        ))}
        <details className="management-item">
          <summary>{t("Tạo khung giờ")}</summary>
          <SlotForm />
        </details>
      </DashboardSection>
      <section id="appointments" aria-labelledby="appointments-heading">
        <h2 id="appointments-heading">{t("Lịch được phân công")}</h2>
        <p>{t("Mở chi tiết để đánh dấu hoàn thành sau khi buổi tư vấn kết thúc.")}</p>
        <BookingGroups rows={rows} now={snapshotTime} expert />
      </section>
    </main>
  );
}
