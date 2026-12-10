export default function Logo({ className = '', tone = 'light' }) {
  const text = tone === 'light' ? 'text-white' : 'text-ink'
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
        <rect width="32" height="32" rx="9" fill="#2563EB" />
        <path d="M7 22V11l4.5 6L16 11l4.5 6L25 11v11" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="25" cy="22" r="2" fill="#16A34A" />
      </svg>
      <span className={`font-display text-xl font-extrabold tracking-tight ${text}`}>MyFinance</span>
    </span>
  )
}
