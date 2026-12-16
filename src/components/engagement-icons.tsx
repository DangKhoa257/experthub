export function EngagementIcon({ name }: { name: "heart" | "bell" | "chat" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {name === "heart" ? (
        <path d="M20.8 5.8a5 5 0 0 0-7 0L12 7.6l-1.8-1.8a5 5 0 0 0-7 7l8.8 8.1 8.8-8.1a5 5 0 0 0 0-7Z" />
      ) : name === "bell" ? (
        <path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" />
      ) : (
        <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-3.7-.8L3 21l1.8-5.3A8.5 8.5 0 1 1 21 11.5ZM8 12h8" />
      )}
    </svg>
  );
}
