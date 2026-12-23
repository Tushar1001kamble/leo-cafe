/** Lion mark: one wavy mane line around a calm face. Same drawing as app/icon.svg. */
export function Lion({ className = 'size-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M32 7c4 0 5 4 8.500 4.500S47 10 50 13s.500 6 1.500 9.500S57 27 57 32s-4 6-5.500 9.500S53 48 50 51s-6 .500-9.500 1.500S36 57 32 57s-5-3-8.500-4.500S17 54 14 51s-.500-6-1.500-9.500S7 37 7 32s4-6 5.500-9.500S11 16 14 13s6-1 9.500-1.500S28 7 32 7z" />
      <path d="M20 27c0-7 5-11 12-11s12 4 12 11c0 9-5 19-12 19S20 36 20 27z" />
      <path d="M26 28h.01M38 28h.01" strokeWidth="3.8" />
      <path d="M28.500 35h7L32 38.500zM32 38.500V41" />
    </svg>
  );
}
export const Logo = () => (
  <span className="inline-flex items-center gap-2.5 whitespace-nowrap font-display text-2xl font-semibold tracking-tight">
    <Lion className="size-10 text-terracotta" />Leo Cafe
  </span>
);
