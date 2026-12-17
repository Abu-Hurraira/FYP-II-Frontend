/** Small "Grader" badge shown next to grader names. */
/** The grader badge. */
export default function GraderBadge() {
  return (
    <span
      className="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold"
      style={{ backgroundColor: "var(--brand-dark)", color: "#ffffff" }}
    >
      Grader
    </span>
  );
}
