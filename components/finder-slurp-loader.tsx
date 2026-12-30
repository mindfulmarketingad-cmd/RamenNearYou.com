export default function FinderSlurpLoader({ locating }: { locating: boolean }) {
  return (
    <div id="slurp-loader" className="max-w-md mx-auto px-4 py-8 text-center" role="status" aria-live="polite">
      <svg viewBox="0 0 160 120" className="w-36 h-28 mx-auto" aria-hidden="true">
        <g className="slurp-steam" fill="none" stroke="#B57F50" strokeWidth="2.5" strokeLinecap="round">
          <path d="M58 28c0-8 8-8 8-16" />
          <path d="M78 26c0-9 8-9 8-18" />
          <path d="M98 28c0-8 8-8 8-16" />
        </g>
        <g className="slurp-sticks" fill="none" stroke="#1E2026" strokeWidth="3" strokeLinecap="round">
          <path d="M96 18 L118 62" />
          <path d="M108 14 L124 60" />
        </g>
        <g className="slurp-noodles" fill="none" stroke="#E7C27A" strokeWidth="3" strokeLinecap="round">
          <path d="M62 70c8-10 6-22 16-28" />
          <path d="M72 72c6-12 4-24 14-32" />
          <path d="M82 72c4-10 8-22 16-30" />
        </g>
        <path d="M36 68h88c0 22-18 36-44 36S36 90 36 68z" fill="#F4EFE8" stroke="#1E2026" strokeWidth="3" />
        <path d="M42 68h76" stroke="#B57F50" strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="80" cy="104" rx="28" ry="4" fill="#1E2026" opacity="0.08" />
      </svg>
      <p className="mt-2 text-base font-medium text-ink">
        {locating ? 'Slurping up the closest ramen spots…' : 'Slurping up the closest ramen spots…'}
      </p>
    </div>
  )
}
