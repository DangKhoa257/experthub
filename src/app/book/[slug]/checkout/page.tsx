import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { appointment, checkoutPath, uuid, vietnamDay } from "@/lib/booking";
import { BookingProgress } from "@/components/booking-progress";
import { DashboardSubmit } from "@/components/dashboard-submit";
import { money } from "@/lib/experts";
import { requireAccount } from "@/lib/supabase/account";
import { loadAvailability, loadExpert } from "@/lib/supabase/catalog";
import { currentUser } from "@/lib/supabase/server";
import { reserve } from "@/app/bookings/actions";

export default async function Checkout({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ service?: string; slot?: string }>;
}) {
  const { slug } = await params;
  const { service: serviceId, slot: slotId } = await searchParams;
  if (!uuid(serviceId) || !uuid(slotId)) notFound();
  const expert = await loadExpert(slug);
  const service = expert?.services.find((item) => item.id === serviceId);
  if (!expert?.id || !service) notFound();
  const back = `/book/${slug}?service=${service.id}`;
  if (!(await currentUser())) {
    redirect(`/auth/login?${new URLSearchParams({ next: checkoutPath(slug, serviceId, slotId) })}`);
  }
  const { role } = await requireAccount();
  const slot = (await loadAvailability(expert.id)).find(
    (item) => item.id === slotId && item.duration_minutes === service.duration_minutes,
  );
  return (
    <main className="wrap section account-page">
      <section className="account-panel">
        <Link href={slot ? `${back}&day=${vietnamDay(slot.starts_at)}` : back} className="textlink">
          ← Chọn lại khung giờ
        </Link>
        <h1>Xác nhận đặt lịch</h1>
        <BookingProgress current={2} />
        {role !== "customer" ? (
          <p>Đặt lịch mô phỏng dành cho tài khoản khách hàng.</p>
        ) : slot ? (
          <>
            <dl className="booking-summary">
              <div>
                <dt>Chuyên gia</dt>
                <dd>{expert.name}</dd>
              </div>
              <div>
                <dt>Dịch vụ</dt>
                <dd>
                  {service.title} · {service.duration_minutes} phút
                </dd>
              </div>
              <div>
                <dt>Thời gian</dt>
                <dd>{appointment(slot.starts_at, slot.ends_at)}</dd>
              </div>
              <div>
                <dt>Tổng mô phỏng</dt>
                <dd>{money(service.price_vnd)}</dd>
              </div>
            </dl>
            <p className="notice">
              Thanh toán mô phỏng. Không thu tiền và không yêu cầu thông tin thanh toán. Hệ thống
              xác nhận lại giá và lịch khi gửi yêu cầu.
            </p>
            <form
              className="account-form"
              action={reserve.bind(null, slug, service.id, slot.id, randomUUID())}
            >
              <DashboardSubmit pendingText="Đang xác nhận…">Xác nhận đặt lịch demo</DashboardSubmit>
            </form>
          </>
        ) : (
          <p role="status">Khung giờ này không còn trống. Vui lòng chọn giờ khác.</p>
        )}
      </section>
    </main>
  );
}
