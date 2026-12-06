/**
 * An original, stylised neon character for the hero: a person with glowing
 * glasses and a glossy jacket, inside a neon ring. Drawn in SVG, so it needs
 * no images or libraries.
 */
export default function Character() {
  return (
    <svg
      viewBox="0 0 400 400"
      className="character"
      role="img"
      aria-label="Stylised neon character with glowing glasses and a glossy jacket"
    >
      <defs>
        <radialGradient id="ch-bg" cx="50%" cy="35%" r="65%">
          <stop offset="0" stopColor="#4a0f72" />
          <stop offset="1" stopColor="#07011a" />
        </radialGradient>
        <radialGradient id="ch-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ff2e97" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ff2e97" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ch-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2de2ff" />
          <stop offset="1" stopColor="#ff2e97" />
        </linearGradient>
        <linearGradient id="ch-skin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f5cbbb" />
          <stop offset="1" stopColor="#dca191" />
        </linearGradient>
        <linearGradient id="ch-jacket" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5b1d8f" />
          <stop offset="0.5" stopColor="#1b0a3d" />
          <stop offset="1" stopColor="#2de2ff" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id="ch-lens" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2de2ff" />
          <stop offset="0.5" stopColor="#9d4dff" />
          <stop offset="1" stopColor="#ff2e97" />
        </linearGradient>
        <linearGradient id="ch-hair" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a1456" />
          <stop offset="1" stopColor="#12051f" />
        </linearGradient>
        <filter id="ch-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <clipPath id="ch-clip">
          <circle cx="200" cy="200" r="170" />
        </clipPath>
      </defs>

      <circle cx="200" cy="200" r="180" fill="url(#ch-bg)" />
      <circle cx="200" cy="200" r="170" fill="url(#ch-halo)" />

      <g clipPath="url(#ch-clip)">
        {/* Back hair, falling behind the shoulders */}
        <path
          d="M118,200 C104,140 124,92 200,88 C276,92 296,140 282,200 C278,250 262,270 246,276 L154,276 C138,270 122,250 118,200 Z"
          fill="url(#ch-hair)"
        />

        {/* Glossy jacket with shine stripes */}
        <path
          d="M52,400 C62,318 116,284 200,284 C284,284 338,318 348,400 Z"
          fill="url(#ch-jacket)"
          stroke="#2de2ff"
          strokeWidth="2"
          filter="url(#ch-glow)"
        />
        <path d="M118,300 C140,292 160,290 178,290" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="4" strokeLinecap="round" />
        <path d="M260,300 C276,308 288,318 296,332" fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
        <path d="M168,286 L200,334 L232,286" fill="none" stroke="#ff2e97" strokeWidth="3" filter="url(#ch-glow)" />

        {/* Neck (shorter) and face */}
        <rect x="180" y="238" width="40" height="46" rx="16" fill="url(#ch-skin)" />
        <ellipse cx="200" cy="184" rx="60" ry="70" fill="url(#ch-skin)" />
        <ellipse cx="146" cy="196" rx="54" ry="18" fill="url(#ch-skin)" opacity="0" />

        {/* Ears */}
        <ellipse cx="141" cy="190" rx="7" ry="12" fill="#e8b0a0" />
        <ellipse cx="259" cy="190" rx="7" ry="12" fill="#e8b0a0" />

        {/* Cheek blush */}
        <ellipse cx="172" cy="210" rx="11" ry="6" fill="#ff7aa8" opacity="0.35" />
        <ellipse cx="228" cy="210" rx="11" ry="6" fill="#ff7aa8" opacity="0.35" />

        {/* Hair top and bun */}
        <circle cx="232" cy="96" r="24" fill="#2a0f3f" />
        <path
          d="M140,184 C128,110 166,88 200,88 C238,88 272,108 260,184 C256,150 238,124 200,122 C164,124 144,150 140,184 Z"
          fill="url(#ch-hair)"
        />
        <path d="M176,108 C190,100 212,100 226,108" fill="none" stroke="#c77dff" strokeOpacity="0.5" strokeWidth="3" strokeLinecap="round" />

        {/* Glowing glasses: two lenses and a bridge */}
        <rect x="150" y="170" width="44" height="28" rx="12" fill="url(#ch-lens)" fillOpacity="0.35" stroke="url(#ch-lens)" strokeWidth="3" filter="url(#ch-glow)" />
        <rect x="206" y="170" width="44" height="28" rx="12" fill="url(#ch-lens)" fillOpacity="0.35" stroke="url(#ch-lens)" strokeWidth="3" filter="url(#ch-glow)" />
        <path d="M194,180 Q200,176 206,180" fill="none" stroke="#ff2e97" strokeWidth="3" filter="url(#ch-glow)" />
        <path d="M156,178 L166,178" stroke="#ffffff" strokeWidth="2" opacity="0.85" />
        <path d="M212,178 L222,178" stroke="#ffffff" strokeWidth="2" opacity="0.85" />

        {/* Smile */}
        <path d="M186,226 Q200,236 214,226" fill="none" stroke="#b5256f" strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* Glowing ring */}
      <circle cx="200" cy="200" r="178" fill="none" stroke="url(#ch-ring)" strokeWidth="5" filter="url(#ch-glow)" />
    </svg>
  );
}
