export const Mark = ({ className = 'size-9', light = false }: { className?: string; light?: boolean }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
    <path d="M7.5 24.5a12 12 0 1 1 17 0" stroke={light ? '#fff' : '#0b1f44'} />
    <path d="M11.4 20.6a6.5 6.5 0 1 1 9.2 0" stroke={light ? '#2cc4b5' : '#0b7f78'} />
    <circle cx="16" cy="16" r="1.7" fill={light ? '#fff' : '#0b1f44'} />
  </svg>
)
export const Logo = ({ light = false }: { light?: boolean }) => (
  <span className={`flex items-center gap-2.5 ${light ? 'text-white' : 'text-navy'}`}>
    <Mark light={light} />
    <span className="leading-none">
      <span className="title block text-[1.35rem] leading-none">Aura</span>
      <span className="mt-1 block text-[0.7rem] leading-none font-medium opacity-75">Medical &amp; Wellness</span>
    </span>
  </span>
)
