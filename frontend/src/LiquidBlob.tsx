const SHAPE_A =
  "M60,300 C120,220 170,330 240,240 C300,160 330,70 370,90 C410,110 360,200 300,270 C240,340 180,380 110,360 C50,340 30,330 60,300 Z";
const SHAPE_B =
  "M40,250 C110,180 180,300 250,210 C320,120 350,40 385,70 C420,100 370,190 310,260 C250,330 170,380 100,350 C40,320 20,290 40,250 Z";
const SHAPE_C =
  "M70,320 C130,250 200,340 260,250 C320,160 340,60 380,80 C415,100 360,210 300,285 C240,355 160,395 95,365 C45,340 30,350 70,320 Z";

const MORPH = `${SHAPE_A};${SHAPE_B};${SHAPE_C};${SHAPE_A}`;

/**
 * A glossy, morphing 3D-style liquid shape in the retro neon palette.
 * Pure SVG: no extra libraries, and it slowly changes shape.
 */
export default function LiquidBlob({ id, className = "" }: { id: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 400 400"
      className={`liquid-blob ${className}`}
      role="img"
      aria-label="Decorative glossy liquid shape"
    >
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2de2ff" />
          <stop offset="0.45" stopColor="#9d4dff" />
          <stop offset="1" stopColor="#ff2e97" />
        </linearGradient>
        <radialGradient id={`${id}-shine`} cx="0.32" cy="0.26" r="0.5">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="0.3" stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-shade`} cx="0.72" cy="0.82" r="0.6">
          <stop offset="0" stopColor="#07011a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#07011a" stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}-glow`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="12" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <g filter={`url(#${id}-glow)`}>
        <path fill={`url(#${id}-body)`} d={SHAPE_A}>
          <animate attributeName="d" dur="11s" repeatCount="indefinite" values={MORPH} />
        </path>
        <path fill={`url(#${id}-shade)`} d={SHAPE_A}>
          <animate attributeName="d" dur="11s" repeatCount="indefinite" values={MORPH} />
        </path>
        <path fill={`url(#${id}-shine)`} d={SHAPE_A}>
          <animate attributeName="d" dur="11s" repeatCount="indefinite" values={MORPH} />
        </path>
      </g>
    </svg>
  );
}
