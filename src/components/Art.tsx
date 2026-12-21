import type { Article } from '../data/content'

/** Article covers drawn from the dial's arcs, one motif per topic. */
export const Art = ({ kind, className = '' }: { kind: Article['art']; className?: string }) => (
  <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" className={className} fill="none" aria-hidden>
    {kind === 'pulse' && (
      <>
        <rect width="400" height="260" fill="#0b1f44" />
        {[40, 72, 104, 136, 168].map((r, i) => <circle key={r} cx="200" cy="130" r={r} stroke="#2cc4b5" strokeOpacity={0.5 - i * 0.09} strokeWidth="10" />)}
        <path d="M0 130H128l16-34 26 78 24-112 22 92 14-24H400" stroke="#fff" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      </>
    )}
    {kind === 'layers' && (
      <>
        <rect width="400" height="260" fill="#c8e1f6" />
        <circle cx="300" cy="66" r="40" fill="#fff" />
        <circle cx="300" cy="66" r="58" stroke="#fff" strokeWidth="6" strokeOpacity="0.7" />
        {['#9ccbef', '#5fa8dc', '#0b7f78', '#0b1f44'].map((c, i) => <path key={c} d={`M0 ${128 + i * 34}c70 -34 130 26 200 4s130 -30 200 2V260H0Z`} fill={c} />)}
      </>
    )}
    {kind === 'joint' && (
      <>
        <rect width="400" height="260" fill="#d5f3ef" />
        {Array.from({ length: 9 }, (_, i) => <rect key={i} x={186 + Math.sin(i * 0.72) * 34} y={12 + i * 27} width={74 - Math.abs(4 - i) * 3} height="19" rx="9.5" fill={i === 5 ? '#0b7f78' : '#0b1f44'} />)}
        <path d="M150 20c50 70-34 130 20 226" stroke="#0b7f78" strokeWidth="5" strokeLinecap="round" />
      </>
    )}
    {kind === 'list' && (
      <>
        <rect width="400" height="260" fill="#e3f0fb" />
        {[150, 110, 134].map((w, i) => (
          <g key={w} transform={`translate(96 ${54 + i * 58})`}>
            <circle cx="18" cy="18" r="16" stroke="#0b7f78" strokeWidth="5" />
            {i < 2 && <path d="m10 18 6 7 12-14" stroke="#0b1f44" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />}
            <rect x="54" y="9" width={w} height="18" rx="9" fill="#0b1f44" opacity={i < 2 ? 1 : 0.35} />
          </g>
        ))}
      </>
    )}
  </svg>
)
