/**
 * An original, stylised neon character for the hero: a person with a futuristic
 * visor, inside a glowing ring. Drawn in SVG, so it needs no images or libraries.
 */
export default function Character() {
  return (
    <svg
      viewBox="0 0 400 400"
      className="character"
      role="img"
      aria-label="Stylised neon character with a futuristic visor"
    >
      <defs>
        <radialGradient id="ch-bg" cx="50%" cy="40%" r="60%">
          <stop offset="0" stopColor="#3b0a5e" />
          <stop offset="1" stopColor="#07011a" />
        </radialGradient>
        <linearGradient id="ch-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2de2ff" />
          <stop offset="1" stopColor="#ff2e97" />
        </linearGradient>
        <linearGradient id="ch-skin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f2c4b5" />
          <stop offset="1" stopColor="#d99a8a" />
        </linearGradient>
        <linearGradient id="ch-visor" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2de2ff" />
          <stop offset="0.5" stopColor="#9d4dff" />
          <stop offset="1" stopColor="#ff2e97" />
        </linearGradient>
        <linearGradient id="ch-jacket" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a0f4a" />
          <stop offset="1" stopColor="#0b0320" />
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

      <g clipPath="url(#ch-clip)">
        {/* Jacket with neon collar */}
        <path
          d="M60,400 C70,310 125,282 200,282 C275,282 330,310 340,400 Z"
          fill="url(#ch-jacket)"
          stroke="#2de2ff"
          strokeWidth="2"
          filter="url(#ch-glow)"
        />
        <path d="M160,284 L200,330 L240,284" fill="none" stroke="#ff2e97" strokeWidth="3" filter="url(#ch-glow)" />

        {/* Neck and face */}
        <rect x="178" y="236" width="44" height="60" rx="18" fill="url(#ch-skin)" />
        <ellipse cx="200" cy="182" rx="62" ry="72" fill="url(#ch-skin)" />

        {/* Hair with a bun */}
        <circle cx="234" cy="96" r="26" fill="#2a0f3f" />
        <path
          d="M136,176 C126,100 168,84 200,84 C240,84 276,104 266,176 C262,142 242,122 200,120 C164,122 142,142 136,176 Z"
          fill="#2a0f3f"
        />

        {/* Futuristic visor */}
        <path
          d="M148,172 L252,172 L246,196 C232,204 216,198 202,192 C188,198 170,204 154,196 Z"
          fill="url(#ch-visor)"
          filter="url(#ch-glow)"
        />
        <path d="M160,180 L200,180" stroke="#ffffff" strokeWidth="2" opacity="0.8" />

        {/* Smile */}
        <path d="M188,228 Q200,234 212,228" fill="none" stroke="#b5256f" strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* Glowing ring */}
      <circle cx="200" cy="200" r="178" fill="none" stroke="url(#ch-ring)" strokeWidth="5" filter="url(#ch-glow)" />
    </svg>
  );
}
