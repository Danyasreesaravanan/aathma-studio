import React, { useEffect, useId, useRef } from 'react';

interface MotifProps {
  className?: string;
}

/**
 * Rich multi-layered 3D royal-violet & pink-highlighted blossom with veined botanical foliage,
 * pearl lavender buds, cupped depth shadows, specular petal rims, and luminous stamen crown.
 */
export const VioletBlossom: React.FC<MotifProps> = ({ className = 'h-24 w-24' }) => {
  const uid = useId().replace(/:/g, '');
  const backGrad = `${uid}-back`;
  const midGrad = `${uid}-mid`;
  const upperGrad = `${uid}-upper`;
  const crownGrad = `${uid}-crown`;
  const leafGrad = `${uid}-leaf`;
  const coreGlow = `${uid}-core`;

  return (
    <svg viewBox="0 0 180 180" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={backGrad} cx="42%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#9333ea" />
          <stop offset="55%" stopColor="#5b21b6" />
          <stop offset="100%" stopColor="#2e1065" />
        </radialGradient>
        <radialGradient id={midGrad} cx="40%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#f5d0fe" />
          <stop offset="28%" stopColor="#c084fc" />
          <stop offset="68%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#4c1d95" />
        </radialGradient>
        <radialGradient id={upperGrad} cx="44%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#fbcfe8" />
          <stop offset="26%" stopColor="#d8b4fe" />
          <stop offset="66%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#581c87" />
        </radialGradient>
        <radialGradient id={crownGrad} cx="48%" cy="38%" r="62%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="40%" stopColor="#f0abfc" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#6d28d9" stopOpacity="0.95" />
        </radialGradient>
        <linearGradient id={leafGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#a7f3d0" stopOpacity="0.72" />
          <stop offset="42%" stopColor="#5eead4" stopOpacity="0.52" />
          <stop offset="76%" stopColor="#4c6b78" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#312e81" stopOpacity="0.82" />
        </linearGradient>
        <radialGradient id={coreGlow} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
          <stop offset="38%" stopColor="#f0abfc" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft ambient drop halo behind blossom */}
      <circle cx="90" cy="92" r="74" fill={`url(#${coreGlow})`} opacity="0.28" />

      {/* Botanical foliage & sculpted lavender buds behind petals */}
      <g opacity="0.94">
        <path
          d="M84 96 C48 118 28 144 38 160 C60 154 78 134 86 102 Z"
          fill={`url(#${leafGrad})`}
        />
        <path
          d="M96 96 C132 118 152 144 142 160 C120 154 102 134 94 102 Z"
          fill={`url(#${leafGrad})`}
          opacity="0.9"
        />
        <path
          d="M80 78 C52 58 24 62 18 76 C34 92 60 92 82 84 Z"
          fill={`url(#${leafGrad})`}
          opacity="0.78"
        />
        <path
          d="M100 78 C128 58 156 62 162 76 C146 92 120 92 98 84 Z"
          fill={`url(#${leafGrad})`}
          opacity="0.74"
        />
        {/* Leaf central ribs */}
        <g stroke="#d1fae5" strokeWidth="1.1" strokeLinecap="round" opacity="0.45" fill="none">
          <path d="M84 98 Q60 128 43 152" />
          <path d="M96 98 Q120 128 137 152" />
          <path d="M78 81 Q50 72 25 75" />
          <path d="M102 81 Q130 72 155 75" />
        </g>
        {/* Two pearl unopened side buds */}
        <path d="M44 48 Q64 66 84 86" stroke="#7c6f9c" strokeWidth="1.8" fill="none" opacity="0.65" />
        <ellipse cx="42" cy="46" rx="7.5" ry="12" transform="rotate(-36 42 46)" fill={`url(#${upperGrad})`} />
        <path d="M138 50 Q118 68 96 86" stroke="#7c6f9c" strokeWidth="1.8" fill="none" opacity="0.65" />
        <ellipse cx="140" cy="48" rx="7" ry="11" transform="rotate(38 140 48)" fill={`url(#${midGrad})`} />
      </g>

      {/* Layer 1: Deep sculptural back sepal/petal tier creating 3D separation */}
      <g opacity="0.9">
        <path d="M90 88 C68 38 30 30 28 58 C26 82 58 94 90 90 Z" fill={`url(#${backGrad})`} />
        <path d="M90 88 C112 38 150 30 152 58 C154 82 122 94 90 90 Z" fill={`url(#${backGrad})`} />
        <path d="M88 92 C40 78 20 106 34 128 C52 146 80 126 90 96 Z" fill={`url(#${backGrad})`} />
        <path d="M92 92 C140 78 160 106 146 128 C128 146 100 126 90 96 Z" fill={`url(#${backGrad})`} />
        <path d="M90 94 C62 118 60 162 90 166 C120 162 118 118 90 94 Z" fill={`url(#${backGrad})`} />
      </g>

      {/* Layer 2: Mid-velvet layered petals with glossy rim highlights & veins */}
      <g className="vidan-petal-sway">
        <path
          d="M90 87 C64 42 36 42 36 64 C36 84 64 93 90 89 Z"
          fill={`url(#${upperGrad})`}
          stroke="rgba(250, 232, 255, 0.45)"
          strokeWidth="1.2"
        />
        <path
          d="M90 87 C116 42 144 42 144 64 C144 84 116 93 90 89 Z"
          fill={`url(#${upperGrad})`}
          stroke="rgba(250, 232, 255, 0.45)"
          strokeWidth="1.2"
        />
        <path
          d="M88 90 C44 80 32 108 46 124 C62 138 82 120 89 94 Z"
          fill={`url(#${midGrad})`}
          stroke="rgba(243, 232, 255, 0.42)"
          strokeWidth="1.2"
        />
        <path
          d="M92 90 C136 80 148 108 134 124 C118 138 98 120 91 94 Z"
          fill={`url(#${midGrad})`}
          stroke="rgba(243, 232, 255, 0.42)"
          strokeWidth="1.2"
        />
        <path
          d="M90 91 C66 112 66 150 90 154 C114 150 114 112 90 91 Z"
          fill={`url(#${midGrad})`}
          stroke="rgba(250, 232, 255, 0.46)"
          strokeWidth="1.3"
        />

        {/* Delicate plum botanical venation */}
        <g stroke="#3b0764" strokeWidth="1.15" strokeLinecap="round" opacity="0.38" fill="none">
          <path d="M90 88 Q70 68 56 58" />
          <path d="M90 88 Q110 68 124 58" />
          <path d="M89 91 Q66 102 52 114" />
          <path d="M91 91 Q114 102 128 114" />
          <path d="M90 92 Q86 120 90 138" />
        </g>

        {/* Layer 3: Inner cupped crown petals catching top specular light */}
        <g opacity="0.92">
          <path d="M90 89 C76 62 60 66 64 80 C68 90 80 93 90 90 Z" fill={`url(#${crownGrad})`} />
          <path d="M90 89 C104 62 120 66 116 80 C112 90 100 93 90 90 Z" fill={`url(#${crownGrad})`} />
          <path d="M90 91 C74 96 72 118 90 122 C108 118 106 96 90 91 Z" fill={`url(#${crownGrad})`} />
        </g>
      </g>

      {/* Radiant stamen crown & nectar heart */}
      <circle cx="90" cy="90" r="19" fill={`url(#${coreGlow})`} opacity="0.82" />
      <g stroke="#fef08a" strokeWidth="1.35" strokeLinecap="round" opacity="0.9">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x2 = 90 + Math.cos(rad) * 14.5;
          const y2 = 90 + Math.sin(rad) * 14.5;
          return (
            <g key={deg}>
              <line x1="90" y1="90" x2={x2} y2={y2} />
              <circle cx={x2} cy={y2} r="1.9" fill="#fde047" stroke="none" />
            </g>
          );
        })}
      </g>
      <circle cx="90" cy="90" r="8.2" fill="#f3e8ff" opacity="0.96" />
      <circle cx="90" cy="90" r="5" fill="#7c3aed" />
      <circle cx="88.5" cy="88.5" r="2.2" fill="#fef08a" />
    </svg>
  );
};

/**
 * Rich multi-petal 3D Rosette / Peony Bloom variation for layered composition contrast.
 */
export const RoyalPeonyRosette: React.FC<MotifProps> = ({ className = 'h-32 w-32' }) => {
  const uid = useId().replace(/:/g, '');
  const gOuter = `${uid}-po`;
  const gMid = `${uid}-pm`;
  const gInner = `${uid}-pi`;
  const gLeaf = `${uid}-pl`;

  const outerAngles = [0, 60, 120, 180, 240, 300];
  const innerAngles = [30, 90, 150, 210, 270, 330];

  return (
    <svg viewBox="0 0 180 180" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={gOuter} cx="42%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#a855f7" />
          <stop offset="55%" stopColor="#6d28d9" />
          <stop offset="100%" stopColor="#3b0764" />
        </radialGradient>
        <radialGradient id={gMid} cx="45%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#f5d0fe" />
          <stop offset="40%" stopColor="#c084fc" />
          <stop offset="100%" stopColor="#5b21b6" />
        </radialGradient>
        <radialGradient id={gInner} cx="46%" cy="30%" r="62%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
          <stop offset="45%" stopColor="#f0abfc" />
          <stop offset="100%" stopColor="#7e22ce" />
        </radialGradient>
        <linearGradient id={gLeaf} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#a7f3d0" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#4c6b78" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#312e81" stopOpacity="0.82" />
        </linearGradient>
      </defs>

      {/* Lush asymmetrical botanical leaf wings */}
      <path d="M92 92 C48 124 22 146 28 164 C56 156 80 132 94 96 Z" fill={`url(#${gLeaf})`} />
      <path d="M92 92 C136 122 160 144 152 162 C124 154 102 130 90 96 Z" fill={`url(#${gLeaf})`} opacity="0.88" />
      <path d="M90 88 C58 44 26 24 14 38 C28 62 56 80 88 90 Z" fill={`url(#${gLeaf})`} opacity="0.72" />

      {/* Outer ruffled rosette ring */}
      <g>
        {outerAngles.map((deg) => (
          <path
            key={deg}
            d="M90 90 C68 50 74 22 90 22 C106 22 112 50 90 90 Z"
            fill={`url(#${gOuter})`}
            stroke="rgba(233, 213, 255, 0.35)"
            strokeWidth="1.2"
            transform={`rotate(${deg} 90 90)`}
          />
        ))}
      </g>

      {/* Mid sunlit rose-lavender ring */}
      <g className="vidan-petal-sway">
        {innerAngles.map((deg) => (
          <path
            key={deg}
            d="M90 90 C70 58 76 34 90 34 C104 34 110 58 90 90 Z"
            fill={`url(#${gMid})`}
            stroke="rgba(255, 255, 255, 0.45)"
            strokeWidth="1.15"
            transform={`rotate(${deg} 90 90)`}
          />
        ))}

        {/* Inner folded cupped ring */}
        {outerAngles.map((deg) => (
          <path
            key={`in-${deg}`}
            d="M90 90 C78 68 82 52 90 52 C98 52 102 68 90 90 Z"
            fill={`url(#${gInner})`}
            transform={`rotate(${deg + 14} 90 90)`}
            opacity="0.94"
          />
        ))}
      </g>

      {/* Golden amethyst heart */}
      <circle cx="90" cy="90" r="10.5" fill="#fdf4ff" opacity="0.92" />
      <circle cx="90" cy="90" r="6.8" fill="#8b5cf6" />
      <circle cx="88" cy="88" r="3" fill="#fef08a" />
      <circle cx="93" cy="92" r="1.5" fill="#fbcfe8" />
    </svg>
  );
};

/**
 * Dimensional curved lavender spike sprig with two-tone velvet florets, calyx detail, and natural stem sway.
 */
export const LavenderSprig: React.FC<MotifProps> = ({ className = 'h-36 w-20' }) => {
  const uid = useId().replace(/:/g, '');
  const floretA = `${uid}-fa`;
  const floretB = `${uid}-fb`;
  const stemGrad = `${uid}-stem`;

  return (
    <svg viewBox="0 0 96 184" className={`${className} vidan-sprig-sway`} aria-hidden="true">
      <defs>
        <linearGradient id={stemGrad} x1="0%" y1="100%" x2="10%" y2="0%">
          <stop offset="0%" stopColor="#4c6b78" />
          <stop offset="100%" stopColor="#8b7bb0" />
        </linearGradient>
        <radialGradient id={floretA} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#f5d0fe" />
          <stop offset="45%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#4c1d95" />
        </radialGradient>
        <radialGradient id={floretB} cx="38%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#fbcfe8" />
          <stop offset="42%" stopColor="#c084fc" />
          <stop offset="100%" stopColor="#6d28d9" />
        </radialGradient>
      </defs>

      <path
        d="M48 176 Q42 112 52 24"
        fill="none"
        stroke={`url(#${stemGrad})`}
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity="0.78"
      />
      <path d="M46 146 C26 134 18 118 26 108 C36 120 42 132 47 146 Z" fill="#5b8c7d" opacity="0.62" />
      <path d="M48 134 C68 122 76 106 68 96 C58 108 52 120 48 134 Z" fill="#5b8c7d" opacity="0.58" />

      {[
        [52, 22, 6.8, true],
        [43, 35, 6.4, false],
        [57, 39, 6.4, true],
        [41, 52, 6.8, true],
        [58, 56, 6.8, false],
        [40, 70, 7.0, false],
        [57, 73, 7.2, true],
        [40, 88, 6.5, true],
        [56, 91, 6.6, false],
        [41, 105, 5.8, false],
        [54, 107, 5.8, true],
      ].map(([cx, cy, r, useA], idx) => (
        <ellipse
          key={idx}
          cx={cx as number}
          cy={cy as number}
          rx={r as number}
          ry={(r as number) * 1.38}
          transform={`rotate(${idx % 2 === 0 ? -20 : 20} ${cx} ${cy})`}
          fill={`url(#${useA ? floretA : floretB})`}
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="0.7"
        />
      ))}
    </svg>
  );
};

/**
 * Dimensional curled falling violet petal with glossy sheen and central vein.
 */
const VioletPetal: React.FC<MotifProps & { tone?: 'deep' | 'lilac' | 'rose' }> = ({
  className = 'h-8 w-8',
  tone = 'lilac',
}) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `${uid}-pet`;
  const stops =
    tone === 'deep'
      ? ['#d8b4fe', '#7c3aed', '#3b0764']
      : tone === 'rose'
        ? ['#fce7f3', '#e879f9', '#6d28d9']
        : ['#f3e8ff', '#a855f7', '#581c87'];

  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor={stops[0]} />
          <stop offset="52%" stopColor={stops[1]} />
          <stop offset="100%" stopColor={stops[2]} />
        </radialGradient>
      </defs>
      <path
        d="M24 4 C38 12 40 31 24 43 C9 33 10 13 24 4 Z"
        fill={`url(#${gradId})`}
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="0.9"
      />
      <path d="M24 9 Q29 22 24 38" stroke="#fdf4ff" strokeWidth="1.15" fill="none" opacity="0.55" />
    </svg>
  );
};

interface VioletFloralBackdropProps {
  subtle?: boolean;
}

/**
 * Ambient scattered 3D violet blossoms, peony rosettes, lavender sprigs, glowing light motes,
 * and gentle pointer-reactive depth parallax along page edges.
 * Zero React re-renders on pointer move: updates CSS variables directly on GPU compositor layers.
 */
export const VioletFloralBackdrop: React.FC<VioletFloralBackdropProps> = ({ subtle = false }) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof window === 'undefined') return;

    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) {
      el.style.setProperty('--vx', '0');
      el.style.setProperty('--vy', '0');
      return;
    }

    let pendingX = 0;
    let pendingY = 0;

    const commitCoords = () => {
      rafRef.current = null;
      if (!rootRef.current) return;
      rootRef.current.style.setProperty('--vx', pendingX.toFixed(3));
      rootRef.current.style.setProperty('--vy', pendingY.toFixed(3));
    };

    const handlePointerMove = (e: PointerEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      pendingX = ((e.clientX / w) - 0.5) * 2;
      pendingY = ((e.clientY / h) - 0.5) * 2;
      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(commitCoords);
      }
    };

    const handlePointerLeave = () => {
      pendingX = 0;
      pendingY = 0;
      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(commitCoords);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', handlePointerLeave);
    window.addEventListener('blur', handlePointerLeave);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      document.documentElement.removeEventListener('mouseleave', handlePointerLeave);
      window.removeEventListener('blur', handlePointerLeave);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const baseOpacity = subtle ? 'opacity-25' : 'opacity-95';

  return (
    <div
      ref={rootRef}
      style={{ ['--vx' as string]: '0', ['--vy' as string]: '0' }}
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden select-none transition-opacity duration-500 ${baseOpacity}`}
      aria-hidden="true"
    >
      {/* Multi-layered luminous royal violet & plum depth halos */}
      <div className="absolute -left-28 -top-24 h-[30rem] w-[30rem] rounded-full bg-violet-600/22 blur-3xl" />
      <div className="animate-shimmer-pulse absolute -right-24 top-[14%] h-[32rem] w-[32rem] rounded-full bg-fuchsia-500/20 blur-3xl" />
      <div className="animate-shimmer-pulse absolute left-[18%] top-[48%] h-[24rem] w-[24rem] rounded-full bg-purple-400/16 blur-3xl" />
      <div className="absolute -bottom-28 left-1/3 h-[28rem] w-[28rem] rounded-full bg-indigo-500/18 blur-3xl" />

      {/* Subtle translucent floral filigree rings behind studio */}
      <div className="absolute left-1/2 top-24 h-[36rem] w-[36rem] -translate-x-1/2 rounded-full border border-violet-400/15" />
      <div className="hidden absolute left-1/2 top-16 h-[44rem] w-[44rem] -translate-x-1/2 rounded-full border border-fuchsia-300/15 sm:block" />

      {/* BACKGROUND DEPTH LAYER (soft blurred secondary blooms + sprigs) */}
      <div
        className="vidan-parallax-layer absolute inset-0"
        style={{ transform: 'translate3d(calc(var(--vx, 0) * -9px), calc(var(--vy, 0) * -9px), 0)' }}
      >
        <div
          className="vidan-flower-drift-b absolute -left-8 top-[30%] opacity-40 blur-[1px] sm:left-4 sm:opacity-65"
          style={{ animationDelay: '-4s' }}
        >
          <RoyalPeonyRosette className="h-24 w-24 sm:h-40 sm:w-40" />
        </div>
        <div
          className="vidan-flower-drift-a absolute -right-8 top-[38%] opacity-40 blur-[1px] sm:right-4 sm:opacity-65"
          style={{ animationDelay: '-6s' }}
        >
          <RoyalPeonyRosette className="h-24 w-24 sm:h-40 sm:w-40" />
        </div>
        <div className="hidden absolute left-8 top-[64%] opacity-70 lg:block">
          <LavenderSprig className="h-44 w-22" />
        </div>
        <div className="hidden absolute right-10 top-[68%] opacity-70 lg:block">
          <LavenderSprig className="h-44 w-22" />
        </div>
      </div>

      {/* MIDGROUND DEPTH LAYER (accent sprigs, floating petals, luminous light motes) */}
      <div
        className="vidan-parallax-layer absolute inset-0"
        style={{ transform: 'translate3d(calc(var(--vx, 0) * -17px), calc(var(--vy, 0) * -17px), 0)' }}
      >
        <div className="hidden absolute left-28 top-20 rotate-12 opacity-80 sm:block">
          <LavenderSprig className="h-44 w-22 drop-shadow" />
        </div>
        <div className="hidden absolute right-32 top-12 -rotate-[24deg] opacity-80 sm:block">
          <LavenderSprig className="h-44 w-22 drop-shadow" />
        </div>

        {/* Scattered dimensional violet petals */}
        <div className="vidan-flower-drift-c absolute left-[14%] top-[21%] rotate-45 opacity-55 sm:opacity-75" style={{ animationDelay: '-2s' }}>
          <VioletPetal className="h-7 w-7 sm:h-9 sm:w-9 drop-shadow-sm" tone="deep" />
        </div>
        <div className="vidan-flower-drift-b absolute right-[15%] top-[29%] -rotate-25 opacity-55 sm:opacity-75" style={{ animationDelay: '-5s' }}>
          <VioletPetal className="h-8 w-8 sm:h-10 sm:w-10 drop-shadow-sm" tone="rose" />
        </div>
        <div className="vidan-flower-drift-a absolute left-[9%] bottom-[21%] rotate-12 opacity-45 sm:opacity-65" style={{ animationDelay: '-3s' }}>
          <VioletPetal className="h-7 w-7 sm:h-9 sm:w-9 drop-shadow-sm" tone="lilac" />
        </div>
        <div className="vidan-flower-drift-c absolute right-[11%] bottom-[23%] rotate-[58deg] opacity-45 sm:opacity-65" style={{ animationDelay: '-7s' }}>
          <VioletPetal className="h-8 w-8 sm:h-9 sm:w-9 drop-shadow-sm" tone="deep" />
        </div>

        {/* Delicate glowing violet light motes near edge blooms (desktop & tablet only) */}
        <div className="hidden sm:block">
          <span
            className="vidan-light-mote absolute left-[7%] top-[20%] h-2.5 w-2.5 rounded-full bg-fuchsia-300 shadow-[0_0_12px_3px_rgba(232,121,249,0.75)]"
            style={{ animationDelay: '-1s' }}
          />
          <span
            className="vidan-light-mote absolute right-[8%] top-[24%] h-2 w-2 rounded-full bg-violet-300 shadow-[0_0_10px_3px_rgba(167,139,250,0.8)]"
            style={{ animationDelay: '-3.5s' }}
          />
          <span
            className="vidan-light-mote absolute left-[5%] top-[58%] h-2 w-2 rounded-full bg-pink-200 shadow-[0_0_10px_3px_rgba(244,114,182,0.7)]"
            style={{ animationDelay: '-2.2s' }}
          />
          <span
            className="vidan-light-mote absolute right-[6%] bottom-[22%] h-2.5 w-2.5 rounded-full bg-purple-300 shadow-[0_0_12px_4px_rgba(192,132,252,0.75)]"
            style={{ animationDelay: '-4.8s' }}
          />
        </div>
      </div>

      {/* FOREGROUND DEPTH LAYER (grand sculptural blossoms anchored cleanly along viewport edges) */}
      <div
        className="vidan-parallax-layer absolute inset-0"
        style={{ transform: 'translate3d(calc(var(--vx, 0) * -26px), calc(var(--vy, 0) * -26px), 0)' }}
      >
        {/* Top-left grand 3D violet blossom */}
        <div
          className="vidan-flower-drift-a absolute -left-7 top-14 -rotate-12 opacity-65 sm:left-1 sm:top-14 sm:opacity-95 lg:left-3"
          style={{ animationDelay: '-1.2s' }}
        >
          <VioletBlossom className="h-28 w-28 drop-shadow-[0_14px_24px_rgba(76,29,149,0.28)] sm:h-48 sm:w-48 lg:h-56 lg:w-56" />
        </div>

        {/* Top-right grand 3D blossom */}
        <div
          className="vidan-flower-drift-b absolute -right-7 top-14 rotate-[20deg] opacity-65 sm:right-1 sm:top-16 sm:opacity-95 lg:right-3"
          style={{ animationDelay: '-4.5s' }}
        >
          <VioletBlossom className="h-28 w-28 drop-shadow-[0_14px_24px_rgba(76,29,149,0.28)] sm:h-48 sm:w-48 lg:h-56 lg:w-56" />
        </div>

        {/* Mid-left sculptural peony rosette */}
        <div
          className="vidan-flower-drift-c absolute -left-8 top-[46%] rotate-[18deg] opacity-50 sm:-left-3 sm:opacity-88 lg:left-2"
          style={{ animationDelay: '-3.4s' }}
        >
          <VioletBlossom className="h-24 w-24 drop-shadow-[0_12px_20px_rgba(91,33,182,0.24)] sm:h-40 sm:w-40 lg:h-48 lg:w-48" />
        </div>

        {/* Mid-right sculptural peony rosette */}
        <div
          className="vidan-flower-drift-a absolute -right-8 top-[54%] -rotate-[26deg] opacity-50 sm:-right-3 sm:opacity-88 lg:right-2"
          style={{ animationDelay: '-6.2s' }}
        >
          <RoyalPeonyRosette className="h-24 w-24 drop-shadow-[0_12px_20px_rgba(91,33,182,0.24)] sm:h-40 sm:w-40 lg:h-48 lg:w-48" />
        </div>

        {/* Bottom corner grand framing blooms */}
        <div
          className="vidan-flower-drift-b absolute -bottom-8 -left-6 rotate-12 opacity-55 sm:-bottom-4 sm:left-3 sm:opacity-92"
          style={{ animationDelay: '-2.5s' }}
        >
          <RoyalPeonyRosette className="h-32 w-32 drop-shadow-[0_14px_26px_rgba(76,29,149,0.26)] sm:h-48 sm:w-48 lg:h-52 lg:w-52" />
        </div>
        <div
          className="vidan-flower-drift-c absolute -bottom-8 -right-6 -rotate-18 opacity-55 sm:-bottom-4 sm:right-3 sm:opacity-92"
          style={{ animationDelay: '-5.4s' }}
        >
          <VioletBlossom className="h-32 w-32 drop-shadow-[0_14px_26px_rgba(76,29,149,0.26)] sm:h-48 sm:w-48 lg:h-52 lg:w-52" />
        </div>
      </div>
    </div>
  );
};
