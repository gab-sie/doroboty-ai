/** Do Roboty UI logo: graphite quarter-circle module with an orange dot. */
export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`brand-mark inline-grid size-[26px] ${className}`}>
      <svg width="26" height="26" viewBox="0 0 26 26">
        <path d="M2 24V8a6 6 0 0 1 6-6a16 16 0 0 1 16 16a6 6 0 0 1-6 6Z" fill="#232126" />
        <circle cx="17.5" cy="17.5" r="4" fill="#F2602A" />
      </svg>
    </span>
  );
}
