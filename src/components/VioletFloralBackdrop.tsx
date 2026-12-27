import React, { useEffect, useId, useRef } from 'react';

interface MotifProps {
  className?: string;
}

function seededUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

interface HangingStrandSpec {
  x: number;
  startY: number;
  length: number;
  curveDx: number;
  swayClass: string;
  delay: string;
  count: number;
}

/**
 * PATTERN 1: Natural Hanging Purple Wisteria Racemes (Reference Photo 1).
 * Uses delicate butterfly-shaped pea blossoms (flared lilac standard banner + parted slender
 * lower wings & arched keel) attached via thin green pedicels to slender curved stems,
 * eliminating all grape-like spherical shapes.
 */
export const CascadingWisteriaCluster: React.FC<MotifProps & { mirror?: boolean }> = ({
  className = 'h-60 w-44',
  mirror = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const bannerGrad = `${uid}-wb`;
  const wingGrad = `${uid}-ww`;
  const leafGrad = `${uid}-wl`;
  const vineGrad = `${uid}-wv`;

  const strands: HangingStrandSpec[] = [
    { x: 38, startY: 32, length: 168, curveDx: -5, swayClass: 'vidan-wisteria-sway', delay: '-1.4s', count: 14 },
    { x: 90, startY: 22, length: 214, curveDx: 4, swayClass: 'vidan-wisteria-sway-alt', delay: '-4.3s', count: 17 },
    { x: 144, startY: 30, length: 180, curveDx: 6, swayClass: 'vidan-wisteria-sway', delay: '-7.1s', count: 15 },
  ];

  return (
    <svg
      viewBox="0 0 190 270"
      className={className}
      style={mirror ? { transform: 'scaleX(-1)' } : undefined}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bannerGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#faf5ff" />
          <stop offset="48%" stopColor="#d8b4fe" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
        <linearGradient id={wingGrad} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#9333ea" />
          <stop offset="55%" stopColor="#6b21a8" />
          <stop offset="100%" stopColor="#3b0764" />
        </linearGradient>
        <linearGradient id={leafGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#bef264" stopOpacity="0.88" />
          <stop offset="60%" stopColor="#65a30d" stopOpacity="0.84" />
          <stop offset="100%" stopColor="#3f6212" stopOpacity="0.88" />
        </linearGradient>
        <linearGradient id={vineGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#78634a" />
          <stop offset="100%" stopColor="#443525" />
        </linearGradient>
      </defs>

      {/* Delicate woody overhanging branch */}
      <path
        d="M-6 14 Q52 5 112 18 T194 34"
        fill="none"
        stroke={`url(#${vineGrad})`}
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        d="M16 14 Q56 26 98 20"
        fill="none"
        stroke={`url(#${vineGrad})`}
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Pinnate Wisteria compound leaf twigs along top vine */}
      {[
        { x: 18, y: 14, ang: -24, sc: 0.9 },
        { x: 64, y: 12, ang: 10, sc: 0.85 },
        { x: 118, y: 20, ang: -12, sc: 0.95 },
        { x: 160, y: 28, ang: 28, sc: 0.8 },
      ].map((twig, tIdx) => (
        <g key={`twig-${tIdx}`} transform={`translate(${twig.x} ${twig.y}) rotate(${twig.ang}) scale(${twig.sc})`} opacity="0.9">
          <path d="M0 0 Q14 14 26 28" fill="none" stroke="#65a30d" strokeWidth="1" />
          {[
            [6, 6, -42],
            [12, 12, -38],
            [18, 18, -32],
            [8, 7, 45],
            [15, 14, 40],
            [22, 22, 34],
          ].map(([lx, ly, lr], lIdx) => (
            <path
              key={lIdx}
              d="M0 0 C-2.5 -5 -1.8 -11 0 -13.5 C1.8 -11 2.5 -5 0 0 Z"
              fill={`url(#${leafGrad})`}
              transform={`translate(${lx} ${ly}) rotate(${lr})`}
            />
          ))}
        </g>
      ))}

      {/* Cascading racemes with open spacing & individual butterfly-petal florets */}
      {strands.map((st, sIdx) => {
        const items = Array.from({ length: st.count }, (_, idx) => {
          const p = idx / Math.max(1, st.count - 1);
          const stemY = st.startY + 8 + p * st.length;
          const stemX = st.x + Math.sin(p * Math.PI) * st.curveDx;
          const side = idx % 2 === 0 ? -1 : 1;
          const spread = (1 - p * 0.72) * (9 + seededUnit(idx * 17 + sIdx * 31) * 5);
          const fx = stemX + side * spread;
          const fy = stemY + (seededUnit(idx * 11 + sIdx) - 0.5) * 4;
          const scale = Math.max(0.45, 1.02 - p * 0.58);
          const tilt = side * (16 + seededUnit(idx * 7 + sIdx) * 18);
          return { stemX, stemY, fx, fy, scale, tilt, p, idx };
        });

        return (
          <g key={`raceme-${sIdx}`} className={st.swayClass} style={{ animationDelay: st.delay }}>
            {/* Slender herbaceous central rachis */}
            <path
              d={`M${st.x} ${st.startY - 4} Q${st.x + st.curveDx} ${st.startY + st.length * 0.52} ${st.x} ${st.startY + st.length + 14}`}
              fill="none"
              stroke="#65a30d"
              strokeWidth="1.25"
              strokeLinecap="round"
              opacity="0.72"
            />

            {items.map((it) => (
              <g key={`fl-${it.idx}`}>
                {/* Fine individual green pedicel stalk linking floret cleanly to stem */}
                <path
                  d={`M${it.stemX.toFixed(1)} ${(it.stemY - 2).toFixed(1)} Q${((it.stemX + it.fx) * 0.5).toFixed(1)} ${it.stemY.toFixed(1)} ${it.fx.toFixed(1)} ${it.fy.toFixed(1)}`}
                  fill="none"
                  stroke="#65a30d"
                  strokeWidth="0.9"
                  opacity="0.72"
                />

                {it.p > 0.8 ? (
                  /* Tapered delicate pointed bud at raceme tail */
                  <g transform={`translate(${it.fx.toFixed(1)} ${it.fy.toFixed(1)}) rotate(${it.tilt.toFixed(1)}) scale(${it.scale.toFixed(2)})`}>
                    <path d="M-2.2 0 L2.2 0 L1.2 2.8 L-1.2 2.8 Z" fill="#65a30d" opacity="0.85" />
                    <path
                      d="M0 1 C-4.2 3 -3.5 9.5 0 12.5 C3.5 9.5 4.2 3 0 1 Z"
                      fill={`url(#${wingGrad})`}
                    />
                  </g>
                ) : (
                  /* Recognizable open Wisteria butterfly pea blossom: calyx cup + wide flared pastel banner + parted violet wing/keel petals */
                  <g transform={`translate(${it.fx.toFixed(1)} ${it.fy.toFixed(1)}) rotate(${it.tilt.toFixed(1)}) scale(${it.scale.toFixed(2)})`}>
                    {/* Tiny green-plum calyx bell base */}
                    <path d="M-2.8 -1 L2.8 -1 L2 2.5 L-2 2.5 Z" fill="#6d8f3b" opacity="0.88" />
                    {/* Flared soft pastel lilac upper banner (vexillum) with heart notch */}
                    <path
                      d="M0 1 C-9.5 -3.5 -10.5 6.5 -1.5 7.5 C-0.5 7.8 0.5 7.8 1.5 7.5 C10.5 6.5 9.5 -3.5 0 1 Z"
                      fill={`url(#${bannerGrad})`}
                    />
                    {/* Left open lateral wing petal */}
                    <path
                      d="M-0.8 4.5 C-6 7.5 -6.5 14 -1.8 15.2 C0.4 15.6 1 11.2 -0.8 4.5 Z"
                      fill={`url(#${wingGrad})`}
                      opacity="0.92"
                    />
                    {/* Right open lateral wing petal & keel */}
                    <path
                      d="M0.8 4.5 C6 7.5 6.2 14 1.5 15.2 C-0.5 15.6 -0.8 11.2 0.8 4.5 Z"
                      fill={`url(#${wingGrad})`}
                      opacity="0.96"
                    />
                    {/* Delicate pale inner throat catchlight */}
                    <ellipse cx="0" cy="3.5" rx="2.1" ry="1.3" fill="#fef08a" opacity="0.55" />
                  </g>
                )}
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
};

interface AsterHeadProps {
  cx: number;
  cy: number;
  radius: number;
  rayGradId: string;
  tipGradId: string;
  coreGradId: string;
  tiltY?: number;
  rotation?: number;
  seed: number;
}

/**
 * Single natural purple Aster Daisy head (Reference Photo 2):
 * Slender softly rounded oblanceolate strap petals with organic seeded length & angle jitter,
 * zero harsh borders, surrounding a warm natural plum-amber pollen disc.
 */
const PurpleAsterHead: React.FC<AsterHeadProps> = ({
  cx,
  cy,
  radius,
  rayGradId,
  tipGradId,
  coreGradId,
  tiltY = 0.92,
  rotation = 0,
  seed,
}) => {
  const outerCount = 26;
  const innerCount = 18;

  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rotation}) scale(1 ${tiltY})`}>
      {/* Delicate ambient leaf shadow behind flower */}
      <circle cx="0" cy="2" r={radius * 0.92} fill="#14532d" opacity="0.16" />

      {/* Outer graceful slender rounded strap petals with natural organic curve & spacing */}
      {Array.from({ length: outerCount }, (_, i) => {
        const s = seed * 100 + i;
        const baseDeg = (i * 360) / outerCount + (seededUnit(s) - 0.5) * 6.5;
        const len = radius * (0.86 + seededUnit(s + 13) * 0.22);
        const w = radius * (0.068 + seededUnit(s + 29) * 0.024);
        const bend = (seededUnit(s + 41) - 0.5) * radius * 0.14;
        return (
          <path
            key={`ao-${i}`}
            d={`M0 0 C${(-w * 0.85).toFixed(1)} ${(-len * 0.35).toFixed(1)} ${(bend - w).toFixed(1)} ${(-len * 0.82).toFixed(1)} ${bend.toFixed(1)} ${(-len).toFixed(1)} C${(bend + w * 0.9).toFixed(1)} ${(-len * 0.98).toFixed(1)} ${(bend + w).toFixed(1)} ${(-len * 0.78).toFixed(1)} ${(w * 0.85).toFixed(1)} ${(-len * 0.35).toFixed(1)} Z`}
            fill={`url(#${rayGradId})`}
            opacity="0.92"
            transform={`rotate(${baseDeg.toFixed(1)})`}
          />
        );
      })}

      {/* Overlapping softer lavender-tipped mid-inner strap petals */}
      {Array.from({ length: innerCount }, (_, i) => {
        const s = seed * 150 + i + 500;
        const baseDeg = (i * 360) / innerCount + 8 + (seededUnit(s) - 0.5) * 8;
        const len = radius * (0.58 + seededUnit(s + 19) * 0.18);
        const w = radius * (0.064 + seededUnit(s + 37) * 0.02);
        const bend = (seededUnit(s + 53) - 0.5) * radius * 0.1;
        return (
          <path
            key={`ai-${i}`}
            d={`M0 0 C${(-w * 0.8).toFixed(1)} ${(-len * 0.36).toFixed(1)} ${(bend - w * 0.92).toFixed(1)} ${(-len * 0.84).toFixed(1)} ${bend.toFixed(1)} ${(-len).toFixed(1)} C${(bend + w * 0.82).toFixed(1)} ${(-len * 0.98).toFixed(1)} ${(bend + w * 0.92).toFixed(1)} ${(-len * 0.8).toFixed(1)} ${(w * 0.8).toFixed(1)} ${(-len * 0.36).toFixed(1)} Z`}
            fill={`url(#${tipGradId})`}
            opacity="0.94"
            transform={`rotate(${baseDeg.toFixed(1)})`}
          />
        );
      })}

      {/* Natural golden-ochre & plum aster center with fine pollen stipple */}
      <circle cx="0" cy="0" r={radius * 0.155} fill={`url(#${coreGradId})`} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((j) => {
        const a = (j * 45 + seededUnit(seed + j) * 20) * (Math.PI / 180);
        const dist = radius * (0.055 + seededUnit(seed + j + 9) * 0.065);
        return (
          <circle
            key={`dot-${j}`}
            cx={Math.cos(a) * dist}
            cy={Math.sin(a) * dist}
            r={radius * 0.022}
            fill={j % 2 === 0 ? '#fde68a' : '#d97706'}
            opacity="0.88"
          />
        );
      })}
    </g>
  );
};

/**
 * PATTERN 2: Botanical Purple Daisy / Aster Cluster (Reference Photo 2).
 * Also exported cleanly as `VioletBlossom` so Hero & Welcome cards show delicate realistic asters.
 */
export const DensePurpleDaisyCluster: React.FC<MotifProps & { variant?: 'bouquet' | 'compact' }> = ({
  className = 'h-40 w-40',
  variant = 'bouquet',
}) => {
  const uid = useId().replace(/:/g, '');
  const rayGradId = `${uid}-ar`;
  const tipGradId = `${uid}-at`;
  const coreGradId = `${uid}-ac`;
  const leafGradId = `${uid}-al`;

  return (
    <svg viewBox="0 0 210 210" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={rayGradId} x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#4c1d95" />
          <stop offset="48%" stopColor="#7c3aed" />
          <stop offset="88%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#ede9fe" />
        </linearGradient>
        <linearGradient id={tipGradId} x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#5b21b6" />
          <stop offset="52%" stopColor="#8b5cf6" />
          <stop offset="86%" stopColor="#c4b5fd" />
          <stop offset="100%" stopColor="#faf5ff" />
        </linearGradient>
        <radialGradient id={coreGradId} cx="46%" cy="42%" r="60%">
          <stop offset="0%" stopColor="#f59e0b" />
          <stop offset="52%" stopColor="#92400e" />
          <stop offset="100%" stopColor="#3b0764" />
        </radialGradient>
        <linearGradient id={leafGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#65a30d" />
          <stop offset="60%" stopColor="#15803d" />
          <stop offset="100%" stopColor="#14532d" />
        </linearGradient>
      </defs>

      {/* Natural slender dark green aster stems & pointed lanceolate leaves */}
      <g opacity="0.9">
        <path d="M105 186 Q106 138 104 108" fill="none" stroke="#3f6212" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M105 162 Q82 130 68 78" fill="none" stroke="#3f6212" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M105 152 Q128 124 146 72" fill="none" stroke="#3f6212" strokeWidth="1.6" strokeLinecap="round" />
        {[
          [104, 146, -54, 48],
          [104, 140, 48, 52],
          [82, 118, -76, 44],
          [130, 114, 72, 42],
          [98, 170, -28, 36],
        ].map(([lx, ly, ang, len], i) => (
          <g key={`lf-${i}`} transform={`translate(${lx} ${ly}) rotate(${ang})`}>
            <path d={`M0 0 C-7 ${-len * 0.42} -5.5 ${-len * 0.85} 0 ${-len} C5.5 ${-len * 0.85} 7 ${-len * 0.42} 0 0 Z`} fill={`url(#${leafGradId})`} />
            <path d={`M0 -2 L0 ${-len * 0.82}`} stroke="#bbf7d0" strokeWidth="0.7" opacity="0.4" />
          </g>
        ))}
      </g>

      {variant === 'compact' ? (
        <g>
          <PurpleAsterHead cx={72} cy={76} radius={29} rayGradId={rayGradId} tipGradId={tipGradId} coreGradId={coreGradId} tiltY={0.85} rotation={-18} seed={11} />
          <PurpleAsterHead cx={142} cy={82} radius={26} rayGradId={rayGradId} tipGradId={tipGradId} coreGradId={coreGradId} tiltY={0.88} rotation={22} seed={23} />
          <PurpleAsterHead cx={108} cy={120} radius={38} rayGradId={rayGradId} tipGradId={tipGradId} coreGradId={coreGradId} tiltY={0.95} rotation={6} seed={37} />
        </g>
      ) : (
        <g>
          {/* Side / back varied blooms */}
          <PurpleAsterHead cx={66} cy={72} radius={30} rayGradId={rayGradId} tipGradId={tipGradId} coreGradId={coreGradId} tiltY={0.84} rotation={-22} seed={17} />
          <PurpleAsterHead cx={146} cy={68} radius={30} rayGradId={rayGradId} tipGradId={tipGradId} coreGradId={coreGradId} tiltY={0.86} rotation={25} seed={29} />
          <PurpleAsterHead cx={154} cy={134} radius={28} rayGradId={rayGradId} tipGradId={tipGradId} coreGradId={coreGradId} tiltY={0.9} rotation={36} seed={43} />

          {/* Small green unopened bud */}
          <g transform="translate(52 128) rotate(-32)">
            <ellipse cx="0" cy="0" rx="5.5" ry="7" fill="#4d7c0f" />
            <ellipse cx="0" cy="-3" rx="3.5" ry="4.5" fill="#8b5cf6" />
          </g>

          {/* Hero foreground blooms */}
          <PurpleAsterHead cx={106} cy={106} radius={40} rayGradId={rayGradId} tipGradId={tipGradId} coreGradId={coreGradId} tiltY={0.96} rotation={4} seed={53} />
          <PurpleAsterHead cx={74} cy={126} radius={26} rayGradId={rayGradId} tipGradId={tipGradId} coreGradId={coreGradId} tiltY={0.9} rotation={-12} seed={67} />
        </g>
      )}
    </svg>
  );
};

export const VioletBlossom: React.FC<MotifProps> = ({ className = 'h-24 w-24' }) => (
  <DensePurpleDaisyCluster className={className} variant="compact" />
);

/**
 * PATTERN 3: Slender Botanical English Lavender Spikes (Reference Photo 3).
 * Thin naturally curved sage-green stems, narrow sage foliage near base, slim layered
 * indigo-violet calyx whorls (never thick oval spheres), separated lower whorl, and
 * airy open 2-lipped tiny violet florets.
 */
export const LavenderSprig: React.FC<MotifProps & { tall?: boolean }> = ({
  className = 'h-44 w-20',
  tall = true,
}) => {
  const uid = useId().replace(/:/g, '');
  const calyxGrad = `${uid}-lc`;
  const floretGrad = `${uid}-lo`;
  const stemGrad = `${uid}-ls`;

  // Slender tiered calyx tufts hugging closely around arched vertical stem
  const tiers: Array<{ y: number; dxCenter: number; count: number; sc: number }> = [
    { y: 24, dxCenter: 1.5, count: 2, sc: 0.72 },
    { y: 31, dxCenter: 1.4, count: 3, sc: 0.85 },
    { y: 39, dxCenter: 1.1, count: 3, sc: 0.94 },
    { y: 48, dxCenter: 0.8, count: 4, sc: 0.98 },
    { y: 57, dxCenter: 0.4, count: 4, sc: 1.0 },
    { y: 66, dxCenter: 0.1, count: 4, sc: 0.96 },
    { y: 75, dxCenter: -0.1, count: 3, sc: 0.92 },
    { y: 84, dxCenter: -0.3, count: 3, sc: 0.88 },
    // Characteristic separated mid-stem lavender whorl (Reference Photo 3)
    { y: 112, dxCenter: -0.5, count: 3, sc: 0.86 },
  ];

  const openLipFlorets = [
    { x: 40, y: 34, rot: -32, sc: 0.8 },
    { x: 58, y: 44, rot: 28, sc: 0.88 },
    { x: 45, y: 59, rot: -16, sc: 0.92 },
    { x: 56, y: 73, rot: 30, sc: 0.85 },
    { x: 39, y: 80, rot: -26, sc: 0.8 },
  ];

  return (
    <svg viewBox="0 0 96 205" className={`${className} vidan-sprig-sway`} aria-hidden="true">
      <defs>
        <linearGradient id={stemGrad} x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#4d7c0f" />
          <stop offset="65%" stopColor="#65a30d" />
          <stop offset="100%" stopColor="#84a98c" />
        </linearGradient>
        <linearGradient id={calyxGrad} x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#2e1065" />
          <stop offset="55%" stopColor="#5b21b6" />
          <stop offset="100%" stopColor="#a78bfa" />
        </linearGradient>
        <linearGradient id={floretGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f5d0fe" />
          <stop offset="55%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#6d28d9" />
        </linearGradient>
      </defs>

      {/* Slim naturally arched herbaceous stem & narrow linear sage leaves */}
      <path
        d={tall ? 'M46 200 Q45 128 50 22' : 'M46 174 Q46 112 50 22'}
        fill="none"
        stroke={`url(#${stemGrad})`}
        strokeWidth="1.65"
        strokeLinecap="round"
        opacity="0.88"
      />
      <path d="M46 164 Q34 142 30 120 Q38 140 46 162 Z" fill="#65a30d" opacity="0.72" />
      <path d="M47 156 Q60 136 65 116 Q56 134 47 154 Z" fill="#4d7c0f" opacity="0.68" />

      {/* Pointed narrow organic calyx bracts (zero thick oval balls) */}
      {tiers.map((tier, tIdx) =>
        Array.from({ length: tier.count }, (_, idx) => {
          const frac = tier.count === 1 ? 0 : idx / (tier.count - 1) - 0.5;
          const dx = frac * 11;
          const cx = 48 + tier.dxCenter + dx;
          const tilt = frac * 34 + (seededUnit(tIdx * 13 + idx) - 0.5) * 6;
          return (
            <path
              key={`lb-${tIdx}-${idx}`}
              d="M0 4 C-2.2 1 -2.0 -4.8 0 -7.2 C2.0 -4.8 2.2 1 0 4 Z"
              fill={`url(#${calyxGrad})`}
              transform={`translate(${cx.toFixed(1)} ${tier.y}) rotate(${tilt.toFixed(1)}) scale(${tier.sc})`}
            />
          );
        }),
      )}

      {/* Delicate tiny open 2-lipped butterfly blossoms */}
      {openLipFlorets.map((fl, fIdx) => (
        <g key={`of-${fIdx}`} transform={`translate(${fl.x} ${fl.y}) rotate(${fl.rot}) scale(${fl.sc})`}>
          <path d="M0 1 C-4.5 -5 -6 1 -0.8 3.5 Z" fill={`url(#${floretGrad})`} />
          <path d="M0 1 C4.5 -5 6 1 0.8 3.5 Z" fill={`url(#${floretGrad})`} />
          <path d="M0 2 C-3.5 5 -2.2 8.5 0 8.2 C2.2 8.5 3.5 5 0 2 Z" fill="#c084fc" />
        </g>
      ))}
    </svg>
  );
};

/**
 * Tiny luminous 4-point magical starlight twinkle near selected flowers.
 */
const SparkleGleam: React.FC<{ className?: string; delay?: string; slow?: boolean }> = ({
  className = 'h-4 w-4',
  delay = '0s',
  slow = false,
}) => (
  <svg
    viewBox="0 0 24 24"
    className={`${className} ${slow ? 'vidan-twinkle-slow' : 'vidan-twinkle'}`}
    style={{ animationDelay: delay }}
    aria-hidden="true"
  >
    <path
      d="M12 1 L13.8 10.2 L23 12 L13.8 13.8 L12 23 L10.2 13.8 L1 12 L10.2 10.2 Z"
      fill="#faf5ff"
    />
    <circle cx="12" cy="12" r="2.1" fill="#fde68a" opacity="0.92" />
  </svg>
);

interface VioletFloralBackdropProps {
  subtle?: boolean;
}

/**
 * Refined Three-Pattern Magical Purple Botanical Garden Backdrop:
 * Combines realistic cascading Wisteria, delicate slender-petal Purple Daisies/Asters,
 * and slender English Lavender Spikes in balanced decorative edge framing with subtle
 * starlight sparkles, light motes, and smooth GPU desktop parallax.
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
      {/* Soft ambient violet & lavender glow behind edges (central content stays crisp & clean) */}
      <div className="absolute -left-24 -top-20 h-[26rem] w-[26rem] rounded-full bg-violet-500/18 blur-3xl" />
      <div className="animate-shimmer-pulse absolute -right-24 top-[14%] h-[28rem] w-[28rem] rounded-full bg-purple-500/16 blur-3xl" />
      <div className="animate-shimmer-pulse absolute -left-20 bottom-[10%] h-[22rem] w-[22rem] rounded-full bg-fuchsia-400/14 blur-3xl" />
      <div className="absolute -right-20 bottom-[8%] h-[24rem] w-[24rem] rounded-full bg-indigo-500/16 blur-3xl" />

      {/* Subtle translucent geometric filigree halo */}
      <div className="absolute left-1/2 top-24 h-[36rem] w-[36rem] -translate-x-1/2 rounded-full border border-violet-400/12" />

      {/* DEPTH LAYER 1 (BACKGROUND): Slender Lavender Spikes + Subtle Soft-Focus Botanical Depth */}
      <div
        className="vidan-parallax-layer absolute inset-0"
        style={{ transform: 'translate3d(calc(var(--vx, 0) * -6px), calc(var(--vy, 0) * -6px), 0)' }}
      >
        {/* Left-edge slender lavender meadow spikes */}
        <div className="hidden absolute left-2 top-[34%] -rotate-8 opacity-75 sm:block">
          <LavenderSprig className="h-44 w-20" tall />
        </div>
        <div className="hidden absolute left-10 top-[60%] rotate-6 opacity-65 sm:block">
          <LavenderSprig className="h-40 w-18" />
        </div>

        {/* Right-edge slender lavender meadow spikes */}
        <div className="hidden absolute right-2 top-[31%] rotate-8 opacity-75 sm:block">
          <LavenderSprig className="h-44 w-20" tall />
        </div>
        <div className="hidden absolute right-10 top-[59%] -rotate-6 opacity-65 sm:block">
          <LavenderSprig className="h-40 w-18" />
        </div>

        {/* Mobile crisp corner lavender sprigs */}
        <div className="absolute -left-4 top-[54%] -rotate-12 opacity-48 sm:hidden">
          <LavenderSprig className="h-32 w-14" />
        </div>
        <div className="absolute -right-4 top-[55%] rotate-12 opacity-48 sm:hidden">
          <LavenderSprig className="h-32 w-14" />
        </div>
      </div>

      {/* DEPTH LAYER 2 (MIDGROUND): Rising Corner Lavender Spikes + Occasional Magical Sparkles & Motes */}
      <div
        className="vidan-parallax-layer absolute inset-0"
        style={{ transform: 'translate3d(calc(var(--vx, 0) * -12px), calc(var(--vy, 0) * -12px), 0)' }}
      >
        {/* Lavender spikes rising softly behind lower corner aster clusters */}
        <div className="hidden absolute left-16 bottom-[12%] -rotate-10 opacity-85 sm:block" style={{ animationDelay: '-2.2s' }}>
          <LavenderSprig className="h-40 w-18 drop-shadow-sm" />
        </div>
        <div className="hidden absolute right-16 bottom-[11%] rotate-10 opacity-85 sm:block" style={{ animationDelay: '-4.9s' }}>
          <LavenderSprig className="h-40 w-18 drop-shadow-sm" />
        </div>

        {/* Magical occasional twinkling sparkles & delicate drifting motes near floral edges (desktop/tablet) */}
        <div className="hidden sm:block">
          <SparkleGleam className="absolute left-[6%] top-[24%] h-4 w-4 drop-shadow-[0_0_6px_rgba(250,245,255,0.9)]" delay="-1.5s" />
          <SparkleGleam className="absolute right-[7%] top-[22%] h-5 w-5 drop-shadow-[0_0_8px_rgba(245,208,254,0.9)]" delay="-5.2s" slow />
          <SparkleGleam className="absolute left-[5%] top-[53%] h-3.5 w-3.5 drop-shadow-[0_0_6px_rgba(233,213,255,0.9)]" delay="-7.4s" />
          <SparkleGleam className="absolute right-[6%] top-[56%] h-4 w-4 drop-shadow-[0_0_6px_rgba(250,245,255,0.9)]" delay="-3.1s" slow />
          <SparkleGleam className="absolute left-[8%] bottom-[16%] h-4 w-4 drop-shadow-[0_0_6px_rgba(245,208,254,0.9)]" delay="-6.8s" />
          <SparkleGleam className="absolute right-[8%] bottom-[14%] h-4.5 w-4.5 drop-shadow-[0_0_7px_rgba(250,245,255,0.9)]" delay="-2.4s" />

          {/* Tiny soft luminous floating bokeh motes */}
          <span
            className="vidan-light-mote absolute left-[9%] top-[30%] h-2 w-2 rounded-full bg-fuchsia-200/80 shadow-[0_0_10px_2px_rgba(232,121,249,0.65)]"
            style={{ animationDelay: '-0.8s' }}
          />
          <span
            className="vidan-light-mote absolute right-[10%] top-[35%] h-1.5 w-1.5 rounded-full bg-violet-200/85 shadow-[0_0_9px_2px_rgba(167,139,250,0.7)]"
            style={{ animationDelay: '-3.7s' }}
          />
          <span
            className="vidan-light-mote absolute left-[4%] top-[62%] h-1.5 w-1.5 rounded-full bg-pink-200/80 shadow-[0_0_9px_2px_rgba(244,114,182,0.6)]"
            style={{ animationDelay: '-2.1s' }}
          />
          <span
            className="vidan-light-mote absolute right-[5%] bottom-[24%] h-2 w-2 rounded-full bg-purple-200/80 shadow-[0_0_10px_2px_rgba(192,132,252,0.65)]"
            style={{ animationDelay: '-5.0s' }}
          />
        </div>
      </div>

      {/* DEPTH LAYER 3 (FOREGROUND REFINED EDGE FRAME): Wisteria Cascades + Delicate Aster Daisies */}
      <div
        className="vidan-parallax-layer absolute inset-0"
        style={{ transform: 'translate3d(calc(var(--vx, 0) * -18px), calc(var(--vy, 0) * -18px), 0)' }}
      >
        {/* PATTERN 1: Upper-Left Cascading Wisteria (refined graceful botanical proportion) */}
        <div className="absolute -left-5 top-40 opacity-72 sm:-left-2 sm:top-14 sm:opacity-92 lg:left-0">
          <CascadingWisteriaCluster className="h-36 w-28 drop-shadow-[0_10px_18px_rgba(59,7,100,0.22)] sm:h-60 sm:w-44 lg:h-64 lg:w-48" />
        </div>

        {/* PATTERN 1: Upper-Right Cascading Wisteria */}
        <div className="absolute -right-5 top-40 opacity-72 sm:-right-2 sm:top-14 sm:opacity-92 lg:right-0">
          <CascadingWisteriaCluster className="h-36 w-28 drop-shadow-[0_10px_18px_rgba(59,7,100,0.22)] sm:h-60 sm:w-44 lg:h-64 lg:w-48" mirror />
        </div>

        {/* PATTERN 2: Mid-Left Delicate Purple Aster Cluster */}
        <div
          className="vidan-flower-drift-a absolute -left-8 top-[46%] opacity-52 sm:-left-4 sm:opacity-88 lg:left-0"
          style={{ animationDelay: '-1.8s' }}
        >
          <DensePurpleDaisyCluster className="h-24 w-24 drop-shadow-[0_10px_18px_rgba(76,29,149,0.22)] sm:h-36 sm:w-36 lg:h-40 lg:w-40" />
        </div>

        {/* PATTERN 2: Mid-Right Delicate Purple Aster Cluster */}
        <div
          className="vidan-flower-drift-b absolute -right-8 top-[49%] opacity-52 sm:-right-4 sm:opacity-88 lg:right-0"
          style={{ animationDelay: '-5.2s' }}
        >
          <DensePurpleDaisyCluster className="h-24 w-24 drop-shadow-[0_10px_18px_rgba(76,29,149,0.22)] sm:h-36 sm:w-36 lg:h-40 lg:w-40" />
        </div>

        {/* PATTERN 2: Lower Corner Balanced Purple Aster Clusters */}
        <div
          className="vidan-flower-drift-b absolute -bottom-6 -left-6 opacity-58 sm:-bottom-3 sm:left-0 sm:opacity-90 lg:left-2"
          style={{ animationDelay: '-3.1s' }}
        >
          <DensePurpleDaisyCluster className="h-28 w-28 drop-shadow-[0_10px_20px_rgba(59,7,100,0.24)] sm:h-40 sm:w-40 lg:h-44 lg:w-44" />
        </div>

        <div
          className="vidan-flower-drift-c absolute -bottom-6 -right-6 opacity-58 sm:-bottom-3 sm:right-0 sm:opacity-90 lg:right-2"
          style={{ animationDelay: '-6.4s' }}
        >
          <DensePurpleDaisyCluster className="h-28 w-28 drop-shadow-[0_10px_20px_rgba(59,7,100,0.24)] sm:h-40 sm:w-40 lg:h-44 lg:w-44" />
        </div>
      </div>
    </div>
  );
};
