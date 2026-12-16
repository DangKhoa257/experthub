export default function InboxLoading() {
  return (
    <main className="wrap section dashboard" aria-busy="true">
      <h1>Hộp thư</h1>
      <p role="status">Đang tải cuộc trò chuyện…</p>
      <div className="conversation-layout" aria-hidden="true">
        <div className="dashboard-panel engagement-skeleton" />
        <div className="dashboard-panel engagement-skeleton" />
      </div>
    </main>
  );
}
