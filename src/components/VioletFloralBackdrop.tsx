import React from 'react';

interface MotifProps {
  className?: string;
}

/**
 * Reusable 5-petal wild violet blossom emblem with layered royal-violet shading and subtle veins.
 */
export const VioletBlossom: React.FC<MotifProps> = ({ className = 'h-24 w-24' }) => (
  <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="vp-outer" cx="45%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#c084fc" />
        <stop offset="55%" stopColor="#8b5cf6" />
        <stop offset="100%" stopColor="#5b21b6" />
      </radialGradient>
      <radialGradient id="vp-upper" cx="45%" cy="40%" r="65%">
        <stop offset="0%" stopColor="#a855f7" />
        <stop offset="65%" stopColor="#7c3aed" />
        <stop offset="100%" stopColor="#4c1d95" />
      </radialGradient>
      <linearGradient id="vp-leaf" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#86efac" stopOpacity="0.65" />
        <stop offset="45%" stopColor="#6d9f8d" stopOpacity="0.72" />
        <stop offset="100%" stopColor="#4a6f67" stopOpacity="0.78" />
      </linearGradient>
    </defs>

    {/* Botanical leaves tucked behind petals */}
    <path d="M58 62 C34 78 24 98 30 108 C46 104 58 90 60 66 Z" fill="url(#vp-leaf)" />
    <path d="M62 62 C86 76 98 95 92 106 C76 102 64 88 60 66 Z" fill="url(#vp-leaf)" opacity="0.88" />

    {/* Upper pair of velvet violet petals */}
    <path d="M60 58 C44 26 24 22 22 40 C20 56 42 64 60 60 Z" fill="url(#vp-upper)" />
    <path d="M60 58 C76 26 96 22 98 40 C100 56 78 64 60 60 Z" fill="url(#vp-upper)" opacity="0.95" />

    {/* Side petals */}
    <path d="M58 60 C26 52 14 70 24 84 C36 96 54 84 60 64 Z" fill="url(#vp-outer)" />
    <path d="M62 60 C94 52 106 70 96 84 C84 96 66 84 60 64 Z" fill="url(#vp-outer)" />

    {/* Lower full violet petal */}
    <path d="M60 60 C42 74 40 102 60 104 C80 102 78 74 60 60 Z" fill="url(#vp-outer)" />

    {/* Fine dark violet veins & delicate lilac highlight */}
    <g stroke="#3b0764" strokeWidth="1.2" strokeLinecap="round" opacity="0.45">
      <line x1="60" y1="60" x2="42" y2="42" />
      <line x1="60" y1="60" x2="78" y2="42" />
      <line x1="60" y1="60" x2="36" y2="72" />
      <line x1="60" y1="60" x2="84" y2="72" />
      <line x1="60" y1="62" x2="60" y2="84" />
    </g>

    {/* Luminous blossom heart */}
    <circle cx="60" cy="60" r="7.5" fill="#f3e8ff" opacity="0.92" />
    <circle cx="60" cy="60" r="3.8" fill="#a855f7" />
    <circle cx="60" cy="60" r="1.8" fill="#fef08a" />
  </svg>
);

/**
 * Curved lavender spike sprig with clustered lilac buds.
 */
export const LavenderSprig: React.FC<MotifProps> = ({ className = 'h-36 w-20' }) => (
  <svg viewBox="0 0 80 160" className={className} aria-hidden="true">
    <path
      d="M40 152 Q36 98 44 26"
      fill="none"
      stroke="#7c6f9c"
      strokeWidth="2.2"
      strokeLinecap="round"
      opacity="0.7"
    />
    <path d="M38 128 C22 118 18 106 24 98 C30 108 36 118 39 128 Z" fill="#7c9a8d" opacity="0.55" />
    <path d="M40 118 C54 108 60 98 54 90 C48 100 42 108 40 118 Z" fill="#7c9a8d" opacity="0.55" />

    {[
      [44, 24, 6.2, '#a855f7'],
      [37, 36, 5.8, '#8b5cf6'],
      [49, 40, 5.8, '#c084fc'],
      [36, 52, 6.2, '#7c3aed'],
      [49, 55, 6.0, '#a855f7'],
      [35, 68, 6.0, '#c084fc'],
      [48, 71, 6.4, '#8b5cf6'],
      [35, 84, 5.6, '#7c3aed'],
      [47, 86, 5.8, '#a855f7'],
    ].map(([cx, cy, r, fill], idx) => (
      <ellipse
        key={idx}
        cx={cx as number}
        cy={cy as number}
        rx={r as number}
        ry={(r as number) * 1.32}
        transform={`rotate(${idx % 2 === 0 ? -18 : 18} ${cx} ${cy})`}
        fill={fill as string}
        opacity="0.88"
      />
    ))}
  </svg>
);

const VioletPetal: React.FC<MotifProps & { tone?: string }> = ({
  className = 'h-7 w-7',
  tone = '#a855f7',
}) => (
  <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
    <path d="M18 4 C28 10 30 24 18 32 C6 24 8 10 18 4 Z" fill={tone} />
    <path d="M18 8 C22 14 22 22 18 29" stroke="#f3e8ff" strokeWidth="1" fill="none" opacity="0.55" />
  </svg>
);

interface VioletFloralBackdropProps {
  subtle?: boolean;
}

/**
 * Ambient scattered violet blossoms, lavender sprigs, and drifting petals across page edges.
 * Uses `overflow-hidden pointer-events-none` so mobile viewports stay completely zero-overflow.
 */
export const VioletFloralBackdrop: React.FC<VioletFloralBackdropProps> = ({ subtle = false }) => {
  const baseOpacity = subtle ? 'opacity-25' : 'opacity-85';

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden select-none transition-opacity duration-500 ${baseOpacity}`}
      aria-hidden="true"
    >
      {/* Multi-layered luminous royal violet & plum depth halos */}
      <div className="absolute -left-28 -top-24 h-[28rem] w-[28rem] rounded-full bg-violet-500/20 blur-3xl" />
      <div className="animate-shimmer-pulse absolute -right-24 top-1/5 h-[30rem] w-[30rem] rounded-full bg-fuchsia-400/20 blur-3xl" />
      <div className="animate-shimmer-pulse absolute left-[22%] top-[52%] h-[22rem] w-[22rem] rounded-full bg-purple-400/15 blur-3xl" />
      <div className="absolute -bottom-28 left-1/3 h-[26rem] w-[26rem] rounded-full bg-indigo-400/18 blur-3xl" />

      {/* Subtle translucent floral filigree rings behind studio */}
      <div className="absolute left-1/2 top-24 h-[36rem] w-[36rem] -translate-x-1/2 rounded-full border border-violet-400/15" />
      <div className="hidden absolute left-1/2 top-16 h-[44rem] w-[44rem] -translate-x-1/2 rounded-full border border-fuchsia-300/15 sm:block" />

      {/* Top-left blooming violet blossom cluster */}
      <div className="animate-float-slow absolute left-0 top-14 -rotate-12 opacity-70 sm:left-4 sm:top-16 sm:opacity-90">
        <VioletBlossom className="h-24 w-24 drop-shadow-md sm:h-36 sm:w-36" />
      </div>
      <div className="absolute left-12 top-28 rotate-12 opacity-50 sm:left-28 sm:top-24 sm:opacity-75">
        <LavenderSprig className="h-28 w-16 sm:h-40 sm:w-20" />
      </div>

      {/* Top-right cascading lavender sprigs & blossom */}
      <div className="animate-float-slow absolute right-0 top-16 rotate-[22deg] opacity-65 sm:right-5 sm:top-20 sm:opacity-90">
        <VioletBlossom className="h-24 w-24 drop-shadow-md sm:h-40 sm:w-40" />
      </div>
      <div className="absolute right-14 top-12 -rotate-[24deg] opacity-50 sm:right-32 sm:opacity-75">
        <LavenderSprig className="h-28 w-14 sm:h-40 sm:w-20" />
      </div>

      {/* Mid-page scattered flowers & petals */}
      <div className="animate-float-slow absolute -left-4 top-[42%] rotate-45 opacity-50 sm:left-3 sm:opacity-80">
        <VioletBlossom className="h-20 w-20 sm:h-32 sm:w-32" />
      </div>
      <div className="animate-float-slow absolute -right-4 top-[53%] -rotate-[32deg] opacity-50 sm:right-3 sm:opacity-80">
        <VioletBlossom className="h-20 w-20 sm:h-32 sm:w-32" />
      </div>
      <div className="hidden absolute left-8 top-[68%] -rotate-12 opacity-65 lg:block">
        <LavenderSprig className="h-36 w-18" />
      </div>
      <div className="hidden absolute right-10 top-[74%] rotate-15 opacity-65 lg:block">
        <LavenderSprig className="h-36 w-18" />
      </div>

      {/* Bottom corners */}
      <div className="absolute -bottom-4 left-2 rotate-12 opacity-60 sm:bottom-2 sm:left-8 sm:opacity-85">
        <VioletBlossom className="h-28 w-28 sm:h-40 sm:w-40" />
      </div>
      <div className="absolute -bottom-4 right-2 -rotate-18 opacity-60 sm:bottom-3 sm:right-8 sm:opacity-85">
        <VioletBlossom className="h-28 w-28 sm:h-40 sm:w-40" />
      </div>

      {/* Scattered individual floating violet petals */}
      <div className="animate-float-slow absolute left-[17%] top-[22%] rotate-45 opacity-45">
        <VioletPetal className="h-7 w-7" tone="#9333ea" />
      </div>
      <div className="animate-shimmer-pulse absolute right-[19%] top-[32%] -rotate-25 opacity-45">
        <VioletPetal className="h-8 w-8" tone="#a855f7" />
      </div>
      <div className="animate-float-slow absolute left-[11%] bottom-[22%] rotate-12 opacity-40">
        <VioletPetal className="h-7 w-7" tone="#7c3aed" />
      </div>
      <div className="animate-shimmer-pulse absolute right-[14%] bottom-[25%] rotate-[60deg] opacity-40">
        <VioletPetal className="h-8 w-8" tone="#c084fc" />
      </div>
    </div>
  );
};
