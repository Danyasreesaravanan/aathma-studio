import React, { useEffect, useId, useRef } from 'react';

interface MotifProps {
  className?: string;
}

interface HangingStrandSpec {
  x: number;
  startY: number;
  length: number;
  tiltDeg: number;
  swayClass: string;
  delay: string;
  density: number;
}

/**
 * PATTERN 1: Cascading Purple Wisteria Hanging Flower Clusters (Reference Photo 1).
 * Features a natural olive-wood branch, tender feathery spring-green leaves, and multiple
 * tapering hanging racemes packed with two-tone pea blossoms (deep purple keels + pastel lilac banners)
 * ending in trailing unopened buds.
 */
export const CascadingWisteriaCluster: React.FC<MotifProps & { mirror?: boolean }> = ({
  className = 'h-72 w-56',
  mirror = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const gradBanner = `${uid}-wb`;
  const gradKeel = `${uid}-wk`;
  const gradLeaf = `${uid}-wl`;
  const gradBark = `${uid}-wbr`;

  const strands: HangingStrandSpec[] = [
    { x: 42, startY: 30, length: 192, tiltDeg: -3, swayClass: 'vidan-wisteria-sway', delay: '-1.5s', density: 13 },
    { x: 96, startY: 22, length: 242, tiltDeg: 1.5, swayClass: 'vidan-wisteria-sway-alt', delay: '-4.2s', density: 16 },
    { x: 152, startY: 32, length: 210, tiltDeg: 4, swayClass: 'vidan-wisteria-sway', delay: '-6.8s', density: 14 },
    { x: 204, startY: 42, length: 162, tiltDeg: 6, swayClass: 'vidan-wisteria-sway-alt', delay: '-2.9s', density: 11 },
  ];

  return (
    <svg
      viewBox="0 0 245 300"
      className={className}
      style={mirror ? { transform: 'scaleX(-1)' } : undefined}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradBanner} cx="36%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#f5ecff" />
          <stop offset="38%" stopColor="#d8b4fe" />
          <stop offset="100%" stopColor="#9333ea" />
        </radialGradient>
        <radialGradient id={gradKeel} cx="42%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#a855f7" />
          <stop offset="52%" stopColor="#6b21a8" />
          <stop offset="100%" stopColor="#3b0764" />
        </radialGradient>
        <linearGradient id={gradLeaf} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#bef264" stopOpacity="0.82" />
          <stop offset="55%" stopColor="#65a30d" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#3f6212" stopOpacity="0.84" />
        </linearGradient>
        <linearGradient id={gradBark} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#78634a" />
          <stop offset="100%" stopColor="#443525" />
        </linearGradient>
      </defs>

      {/* Woody overhead vine stem + feathery spring foliage */}
      <path
        d="M-8 16 Q66 6 144 20 T250 38"
        fill="none"
        stroke={`url(#${gradBark})`}
        strokeWidth="6.5"
        strokeLinecap="round"
        opacity="0.88"
      />
      <path
        d="M12 18 Q58 30 98 22"
        fill="none"
        stroke={`url(#${gradBark})`}
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity="0.75"
      />

      {/* Feathery golden-green upper foliage spray */}
      {[
        [18, 18, -32],
        [34, 14, -18],
        [68, 12, -8],
        [84, 18, 12],
        [124, 16, -15],
        [142, 24, 18],
        [176, 22, 8],
        [194, 30, 28],
        [218, 34, 35],
      ].map(([lx, ly, rot], idx) => (
        <g key={`wl-${idx}`} transform={`translate(${lx} ${ly}) rotate(${rot})`} opacity="0.9">
          <path d="M0 0 C-7 -12 -14 -24 0 -30 C14 -24 7 -12 0 0 Z" fill={`url(#${gradLeaf})`} />
          <path d="M-2 -4 L-12 -18" stroke="#ecfccb" strokeWidth="0.7" opacity="0.45" />
        </g>
      ))}

      {/* Cascading hanging raceme clusters (independent subtle pendulum sway per strand) */}
      {strands.map((st, sIdx) => {
        const items = Array.from({ length: st.density }, (_, idx) => {
          const progress = idx / Math.max(1, st.density - 1);
          const py = st.startY + 12 + progress * st.length;
          // Taper width cleanly from lush full crown down to narrow trailing buds
          const crownWidth = (1 - progress * 0.72) * 20;
          const xL = st.x - crownWidth * 0.65 + Math.sin(idx * 1.9 + sIdx) * 3;
          const xR = st.x + crownWidth * 0.65 + Math.cos(idx * 1.7 + sIdx) * 3;
          const floretScale = Math.max(0.42, 1.08 - progress * 0.62);
          const isBudTip = progress > 0.78;
          return { py, xL, xR, floretScale, isBudTip, idx };
        });

        return (
          <g
            key={`raceme-${sIdx}`}
            className={st.swayClass}
            style={{ animationDelay: st.delay }}
          >
            {/* Central green raceme pedicel stem */}
            <path
              d={`M${st.x} ${st.startY - 6} Q${st.x + st.tiltDeg} ${st.startY + st.length * 0.5} ${st.x + st.tiltDeg * 0.5} ${st.startY + st.length + 18}`}
              fill="none"
              stroke="#65a30d"
              strokeWidth="1.9"
              strokeLinecap="round"
              opacity="0.76"
            />

            {items.map((f) =>
              f.isBudTip ? (
                <g key={f.idx}>
                  <ellipse
                    cx={f.xL * 0.5 + st.x * 0.5}
                    cy={f.py}
                    rx={4.4 * f.floretScale + 2}
                    ry={6.8 * f.floretScale + 2.5}
                    fill={`url(#${gradKeel})`}
                    opacity="0.92"
                  />
                  <ellipse
                    cx={f.xR * 0.5 + st.x * 0.5}
                    cy={f.py + 5}
                    rx={3.8 * f.floretScale + 1.5}
                    ry={6.0 * f.floretScale + 2}
                    fill={`url(#${gradBanner})`}
                    opacity="0.9"
                  />
                </g>
              ) : (
                <g key={f.idx}>
                  {/* Left pea-shaped wisteria blossom (light lilac upper wing + deep royal lower keel) */}
                  <g transform={`translate(${f.xL}, ${f.py}) scale(${f.floretScale}) rotate(${-14 + (f.idx % 3) * 5})`}>
                    <path
                      d="M0 0 C-11 -6 -13 6 -3 11 C4 14 10 8 7 -1 Z"
                      fill={`url(#${gradBanner})`}
                      stroke="rgba(255,255,255,0.42)"
                      strokeWidth="0.7"
                    />
                    <path
                      d="M-2 3 C-9 8 -6 17 2 16 C8 15 9 8 3 4 Z"
                      fill={`url(#${gradKeel})`}
                    />
                  </g>
                  {/* Right pea-shaped blossom */}
                  <g transform={`translate(${f.xR}, ${f.py + 4}) scale(${f.floretScale * 0.96}) rotate(${16 - (f.idx % 3) * 5})`}>
                    <path
                      d="M0 0 C11 -6 13 6 3 11 C-4 14 -10 8 -7 -1 Z"
                      fill={`url(#${gradBanner})`}
                      stroke="rgba(255,255,255,0.42)"
                      strokeWidth="0.7"
                    />
                    <path
                      d="M2 3 C9 8 6 17 -2 16 C-8 15 -9 8 -3 4 Z"
                      fill={`url(#${gradKeel})`}
                    />
                  </g>
                  {/* Central overlapping full wing blossom for dense volume */}
                  {f.idx % 2 === 0 && (
                    <g transform={`translate(${st.x + (f.idx % 4 === 0 ? -2 : 2)}, ${f.py + 2}) scale(${f.floretScale})`}>
                      <path
                        d="M-8 0 C-9 -9 9 -9 8 0 C10 8 -10 8 -8 0 Z"
                        fill={`url(#${gradBanner})`}
                        opacity="0.96"
                      />
                      <ellipse cx="0" cy="7.5" rx="5.5" ry="6.5" fill={`url(#${gradKeel})`} opacity="0.96" />
                    </g>
                  )}
                </g>
              ),
            )}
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
  rayId: string;
  tipId: string;
  coreId: string;
  tiltScaleY?: number;
  rotation?: number;
}

/**
 * Single dense multi-ringed purple cushion daisy/aster bloom (Reference Photo 2):
 * dozens of crisp narrow silver-frosted violet ray petals around a plum-amber floret disk.
 */
const PurpleAsterHead: React.FC<AsterHeadProps> = ({
  cx,
  cy,
  radius,
  rayId,
  tipId,
  coreId,
  tiltScaleY = 0.94,
  rotation = 0,
}) => {
  const outerCount = 32;
  const midCount = 26;
  const innerCount = 18;

  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rotation}) scale(1 ${tiltScaleY})`}>
      {/* Soft deep botanical foliage shadow halo behind flower */}
      <circle cx="0" cy="3" r={radius * 1.02} fill="#14532d" opacity="0.22" />

      {/* Ring 1: Dense deep violet-indigo outer feathery rays */}
      {Array.from({ length: outerCount }, (_, i) => {
        const deg = (i * 360) / outerCount + ((i % 3) - 1) * 1.6;
        const len = radius * (0.9 + ((i * 7) % 4) * 0.04);
        const w = radius * 0.095;
        return (
          <path
            key={`o-${i}`}
            d={`M0 0 C${-w} ${-len * 0.42} ${-w * 0.62} ${-len * 0.9} 0 ${-len} C${w * 0.62} ${-len * 0.9} ${w} ${-len * 0.42} 0 0 Z`}
            fill={`url(#${rayId})`}
            transform={`rotate(${deg})`}
          />
        );
      })}

      {/* Ring 2: Vibrant periwinkle-lavender mid rays with delicate frosted silver tips */}
      {Array.from({ length: midCount }, (_, i) => {
        const deg = (i * 360) / midCount + 6.5 + ((i % 2) * 2.2);
        const len = radius * (0.74 + ((i * 5) % 4) * 0.04);
        const w = radius * 0.088;
        return (
          <path
            key={`m-${i}`}
            d={`M0 0 C${-w} ${-len * 0.4} ${-w * 0.56} ${-len * 0.88} 0 ${-len} C${w * 0.56} ${-len * 0.88} ${w} ${-len * 0.4} 0 0 Z`}
            fill={`url(#${tipId})`}
            transform={`rotate(${deg})`}
          />
        );
      })}

      {/* Ring 3: Delicate inner lavender cushion needle petals */}
      {Array.from({ length: innerCount }, (_, i) => {
        const deg = (i * 360) / innerCount + 11;
        const len = radius * (0.44 + (i % 3) * 0.04);
        const w = radius * 0.078;
        return (
          <path
            key={`in-${i}`}
            d={`M0 0 C${-w} ${-len * 0.48} ${-w * 0.45} ${-len * 0.92} 0 ${-len} C${w * 0.45} ${-len * 0.92} ${w} ${-len * 0.48} 0 0 Z`}
            fill="#e9d5ff"
            opacity="0.88"
            transform={`rotate(${deg})`}
          />
        );
      })}

      {/* Tiny warm amber-plum textured aster eye (matches Photo 2 natural scale) */}
      <circle cx="0" cy="0" r={radius * 0.145} fill={`url(#${coreId})`} />
      <g fill="#fde68a" opacity="0.85">
        {[0, 72, 144, 216, 288].map((a) => {
          const r = (a * Math.PI) / 180;
          return <circle key={a} cx={Math.cos(r) * radius * 0.07} cy={Math.sin(r) * radius * 0.07} r={radius * 0.025} />;
        })}
      </g>
      <circle cx="0" cy="0" r={radius * 0.045} fill="#3b0764" />
    </g>
  );
};

/**
 * PATTERN 2: Dense Purple Daisy / Aster Flower Cluster (Reference Photo 2).
 * Also exported cleanly as `VioletBlossom` (preserving single-blossom signature on Hero / Welcome cards
 * without any five-petal geometric look!).
 */
export const DensePurpleDaisyCluster: React.FC<MotifProps & { variant?: 'bouquet' | 'compact' }> = ({
  className = 'h-48 w-48',
  variant = 'bouquet',
}) => {
  const uid = useId().replace(/:/g, '');
  const rayId = `${uid}-ar`;
  const tipId = `${uid}-at`;
  const coreId = `${uid}-ac`;
  const leafId = `${uid}-al`;

  return (
    <svg viewBox="0 0 220 220" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={rayId} x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#3b0764" />
          <stop offset="48%" stopColor="#6d28d9" />
          <stop offset="86%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#e9d5ff" />
        </linearGradient>
        <linearGradient id={tipId} x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#4c1d95" />
          <stop offset="50%" stopColor="#7c3aed" />
          <stop offset="84%" stopColor="#c4b5fd" />
          <stop offset="100%" stopColor="#faf5ff" />
        </linearGradient>
        <radialGradient id={coreId} cx="45%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#f59e0b" />
          <stop offset="45%" stopColor="#7e22ce" />
          <stop offset="100%" stopColor="#2e1065" />
        </radialGradient>
        <linearGradient id={leafId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4d7c0f" />
          <stop offset="55%" stopColor="#15803d" />
          <stop offset="100%" stopColor="#14532d" />
        </linearGradient>
      </defs>

      {/* Deep botanical pointed aster foliage leaves */}
      <g opacity="0.92">
        {[
          [110, 112, -135, 68],
          [110, 112, -55, 74],
          [110, 112, 22, 70],
          [110, 112, 108, 72],
          [110, 112, 165, 64],
        ].map(([x, y, ang, len], i) => (
          <g key={`fol-${i}`} transform={`translate(${x} ${y}) rotate(${ang})`}>
            <path d={`M0 0 C-14 ${-len * 0.4} -11 ${-len * 0.85} 0 ${-len} C11 ${-len * 0.85} 14 ${-len * 0.4} 0 0 Z`} fill={`url(#${leafId})`} />
            <path d={`M0 -4 L0 ${-len * 0.85}`} stroke="#bbf7d0" strokeWidth="1" opacity="0.4" />
          </g>
        ))}
      </g>

      {variant === 'compact' ? (
        <g>
          <PurpleAsterHead cx={74} cy={72} radius={34} rayId={rayId} tipId={tipId} coreId={coreId} rotation={-18} />
          <PurpleAsterHead cx={144} cy={82} radius={30} rayId={rayId} tipId={tipId} coreId={coreId} rotation={24} />
          <PurpleAsterHead cx={112} cy={126} radius={46} rayId={rayId} tipId={tipId} coreId={coreId} rotation={8} />
        </g>
      ) : (
        <g>
          {/* Rear background cluster blooms */}
          <PurpleAsterHead cx={66} cy={72} radius={36} rayId={rayId} tipId={tipId} coreId={coreId} tiltScaleY={0.86} rotation={-20} />
          <PurpleAsterHead cx={152} cy={66} radius={35} rayId={rayId} tipId={tipId} coreId={coreId} tiltScaleY={0.88} rotation={22} />
          <PurpleAsterHead cx={162} cy={140} radius={34} rayId={rayId} tipId={tipId} coreId={coreId} tiltScaleY={0.9} rotation={38} />
          <PurpleAsterHead cx={64} cy={150} radius={32} rayId={rayId} tipId={tipId} coreId={coreId} tiltScaleY={0.88} rotation={-34} />

          {/* Crisp green calyx star buds tucked between blooms */}
          <g fill="#65a30d" opacity="0.9">
            <circle cx={104} cy={52} r="6.5" />
            <circle cx={42} cy={112} r="5.5" />
            <circle cx={124} cy={168} r="5.5" />
          </g>

          {/* Hero foreground cushion asters catching light */}
          <PurpleAsterHead cx={112} cy={110} radius={48} rayId={rayId} tipId={tipId} coreId={coreId} tiltScaleY={0.96} rotation={5} />
          <PurpleAsterHead cx={142} cy={104} radius={31} rayId={rayId} tipId={tipId} coreId={coreId} tiltScaleY={0.92} rotation={-12} />
          <PurpleAsterHead cx={80} cy={120} radius={29} rayId={rayId} tipId={tipId} coreId={coreId} tiltScaleY={0.92} rotation={18} />
        </g>
      )}
    </svg>
  );
};

export const VioletBlossom: React.FC<MotifProps> = ({ className = 'h-24 w-24' }) => (
  <DensePurpleDaisyCluster className={className} variant="compact" />
);

/**
 * PATTERN 3: English Lavender Flower Spikes (Reference Photo 3).
 * Vertical herbaceous stems, lower separated calyx verticillaster ring, tight pebbled deep-violet
 * bud spike with frosted silver specular highlights, and dainty open 4-lobed lilac florets blooming out.
 */
export const LavenderSprig: React.FC<MotifProps & { tall?: boolean }> = ({
  className = 'h-48 w-24',
  tall = true,
}) => {
  const uid = useId().replace(/:/g, '');
  const calyxId = `${uid}-lc`;
  const openFloretId = `${uid}-lo`;
  const stemId = `${uid}-ls`;

  // Tiered calyx tiers descending from terminal spike down + detached lower whorl matching Photo 3
  const budTiers: Array<{ y: number; offsets: number[]; scale: number }> = [
    { y: 22, offsets: [-3, 3], scale: 0.78 },
    { y: 31, offsets: [-8, 0, 8], scale: 0.92 },
    { y: 42, offsets: [-11, -3, 5, 11], scale: 1.0 },
    { y: 54, offsets: [-12, -4, 4, 12], scale: 1.05 },
    { y: 66, offsets: [-12, -4, 4, 12], scale: 1.05 },
    { y: 78, offsets: [-11, -3, 5, 11], scale: 1.02 },
    { y: 90, offsets: [-10, -2, 6, 10], scale: 0.96 },
    { y: 102, offsets: [-8, 0, 8], scale: 0.9 },
    // Lower detached floral whorl along the stem (characteristic of English lavender Photo 3!)
    { y: 136, offsets: [-11, -4, 4, 11], scale: 0.95 },
  ];

  const openFlowers = [
    { x: 38, y: 32, rot: -28, sc: 0.85 },
    { x: 64, y: 45, rot: 24, sc: 0.95 },
    { x: 46, y: 66, rot: -12, sc: 1.02 },
    { x: 62, y: 86, rot: 30, sc: 0.9 },
    { x: 37, y: 96, rot: -25, sc: 0.88 },
  ];

  return (
    <svg viewBox="0 0 100 220" className={`${className} vidan-sprig-sway`} aria-hidden="true">
      <defs>
        <linearGradient id={stemId} x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#4d7c0f" />
          <stop offset="60%" stopColor="#65a30d" />
          <stop offset="100%" stopColor="#84a98c" />
        </linearGradient>
        <radialGradient id={calyxId} cx="38%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#c4b5fd" />
          <stop offset="40%" stopColor="#5b21b6" />
          <stop offset="100%" stopColor="#2e1065" />
        </radialGradient>
        <radialGradient id={openFloretId} cx="40%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#f5d0fe" />
          <stop offset="50%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#6d28d9" />
        </radialGradient>
      </defs>

      {/* Main vertical herbaceous lavender stem & slim needle leaves */}
      <path
        d={tall ? 'M50 216 Q48 140 50 22' : 'M50 186 Q49 124 50 22'}
        fill="none"
        stroke={`url(#${stemId})`}
        strokeWidth="2.8"
        strokeLinecap="round"
        opacity="0.88"
      />
      <path d="M49 178 C32 162 24 142 30 130 C39 144 45 158 50 176 Z" fill="#4d7c0f" opacity="0.72" />
      <path d="M51 168 C68 152 76 134 70 122 C61 136 55 150 50 166 Z" fill="#65a30d" opacity="0.68" />

      {/* Pebbled ribbed lavender calyces */}
      {budTiers.map((tier, tIdx) =>
        tier.offsets.map((dx, oIdx) => {
          const cx = 50 + dx;
          const tilt = dx * 2.4;
          return (
            <g
              key={`lc-${tIdx}-${oIdx}`}
              transform={`translate(${cx} ${tier.y}) rotate(${tilt}) scale(${tier.scale})`}
            >
              <ellipse
                cx="0"
                cy="0"
                rx="4.6"
                ry="8.4"
                fill={`url(#${calyxId})`}
                stroke="rgba(221, 214, 254, 0.45)"
                strokeWidth="0.6"
              />
              {/* Silver downy texture highlight */}
              <circle cx="-1" cy="-3.5" r="1.1" fill="#ede9fe" opacity="0.65" />
            </g>
          );
        }),
      )}

      {/* Open bright-lilac butterfly florets blooming between calyces (Photo 3 focal signature) */}
      {openFlowers.map((fl, fIdx) => (
        <g key={`of-${fIdx}`} transform={`translate(${fl.x} ${fl.y}) rotate(${fl.rot}) scale(${fl.sc})`}>
          <path d="M0 0 C-7 -8 -10 1 -1 5 Z" fill={`url(#${openFloretId})`} />
          <path d="M0 0 C7 -8 10 1 1 5 Z" fill={`url(#${openFloretId})`} />
          <path d="M0 1 C-6 6 -4 12 0 11 C4 12 6 6 0 1 Z" fill="#c084fc" />
          <circle cx="0" cy="2" r="1.6" fill="#fef08a" opacity="0.88" />
        </g>
      ))}
    </svg>
  );
};

/**
 * Dimensional curled needle-petal & lilac floret accent scattered gracefully across depth.
 */
const BotanicalAccentPetal: React.FC<MotifProps & { tone?: 'aster' | 'wisteria' | 'lavender' }> = ({
  className = 'h-8 w-8',
  tone = 'aster',
}) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `${uid}-bp`;
  const palette =
    tone === 'wisteria'
      ? ['#f5ecff', '#c084fc', '#6b21a8']
      : tone === 'lavender'
        ? ['#e9d5ff', '#7c3aed', '#2e1065']
        : ['#faf5ff', '#8b5cf6', '#4c1d95'];

  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor={palette[0]} />
          <stop offset="52%" stopColor={palette[1]} />
          <stop offset="100%" stopColor={palette[2]} />
        </radialGradient>
      </defs>
      <path
        d="M20 4 C30 12 31 28 20 36 C9 28 10 12 20 4 Z"
        fill={`url(#${gradId})`}
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="0.8"
      />
      <path d="M20 8 Q23 20 20 32" stroke="#faf5ff" strokeWidth="1" fill="none" opacity="0.5" />
    </svg>
  );
};

interface VioletFloralBackdropProps {
  subtle?: boolean;
}

/**
 * Premium Three-Pattern Purple Botanical Garden Backdrop for Vidan Studio:
 * Combines (1) Cascading Wisteria Hanging Clusters, (2) Dense Purple Aster/Daisy Blooms,
 * and (3) Vertical English Lavender Flower Spikes across 3 depth layers with passive GPU pointer parallax.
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
      {/* Multi-layered luminous royal violet & botanical emerald ambiance */}
      <div className="absolute -left-28 -top-24 h-[30rem] w-[30rem] rounded-full bg-violet-600/20 blur-3xl" />
      <div className="animate-shimmer-pulse absolute -right-24 top-[14%] h-[32rem] w-[32rem] rounded-full bg-purple-500/20 blur-3xl" />
      <div className="animate-shimmer-pulse absolute left-[18%] top-[48%] h-[24rem] w-[24rem] rounded-full bg-fuchsia-400/14 blur-3xl" />
      <div className="absolute -bottom-28 left-1/3 h-[28rem] w-[28rem] rounded-full bg-indigo-500/18 blur-3xl" />

      {/* Subtle translucent floral filigree rings behind studio */}
      <div className="absolute left-1/2 top-24 h-[36rem] w-[36rem] -translate-x-1/2 rounded-full border border-violet-400/15" />
      <div className="hidden absolute left-1/2 top-16 h-[44rem] w-[44rem] -translate-x-1/2 rounded-full border border-fuchsia-300/15 sm:block" />

      {/* DEPTH LAYER 1 (BACKGROUND): Vertical Lavender Flower Spikes + Soft-Focus Aster Depth (Pattern 3 + 2) */}
      <div
        className="vidan-parallax-layer absolute inset-0"
        style={{ transform: 'translate3d(calc(var(--vx, 0) * -8px), calc(var(--vy, 0) * -8px), 0)' }}
      >
        {/* Left-edge lavender spike meadow silhouettes */}
        <div className="hidden absolute left-4 top-[32%] -rotate-6 opacity-75 blur-[0.4px] sm:block">
          <LavenderSprig className="h-56 w-28" tall />
        </div>
        <div className="hidden absolute left-16 top-[56%] rotate-6 opacity-65 sm:block lg:left-14">
          <LavenderSprig className="h-52 w-24" />
        </div>

        {/* Right-edge lavender spike meadow silhouettes */}
        <div className="hidden absolute right-4 top-[28%] rotate-8 opacity-75 blur-[0.4px] sm:block">
          <LavenderSprig className="h-56 w-28" tall />
        </div>
        <div className="hidden absolute right-14 top-[58%] -rotate-8 opacity-65 sm:block">
          <LavenderSprig className="h-52 w-24" />
        </div>

        {/* Mobile crisp corner lavender spikes */}
        <div className="absolute -left-5 top-[48%] -rotate-12 opacity-48 sm:hidden">
          <LavenderSprig className="h-36 w-18" />
        </div>
        <div className="absolute -right-5 top-[50%] rotate-12 opacity-48 sm:hidden">
          <LavenderSprig className="h-36 w-18" />
        </div>

        {/* Soft-focus rear purple daisy depth halos */}
        <div className="hidden absolute left-10 top-[25%] opacity-40 blur-[1.2px] sm:block">
          <DensePurpleDaisyCluster className="h-36 w-36" variant="compact" />
        </div>
        <div className="hidden absolute right-10 top-[76%] opacity-42 blur-[1px] sm:block">
          <DensePurpleDaisyCluster className="h-40 w-40" variant="compact" />
        </div>
      </div>

      {/* DEPTH LAYER 2 (MIDGROUND): Layered Lavender Spikes + Secondary Cascades + Curled Petals + Light Motes */}
      <div
        className="vidan-parallax-layer absolute inset-0"
        style={{ transform: 'translate3d(calc(var(--vx, 0) * -16px), calc(var(--vy, 0) * -16px), 0)' }}
      >
        {/* Lavender spikes rising cleanly behind & beside corner daisy clusters */}
        <div className="hidden absolute left-24 bottom-[16%] -rotate-10 opacity-85 sm:block" style={{ animationDelay: '-2.1s' }}>
          <LavenderSprig className="h-48 w-24 drop-shadow" />
        </div>
        <div className="hidden absolute right-24 bottom-[14%] rotate-10 opacity-85 sm:block" style={{ animationDelay: '-4.6s' }}>
          <LavenderSprig className="h-48 w-24 drop-shadow" />
        </div>

        {/* Secondary mid-edge Wisteria cascade accents (wide desktop only) */}
        <div className="hidden absolute -left-8 top-[22%] opacity-60 xl:block">
          <CascadingWisteriaCluster className="h-56 w-44" />
        </div>
        <div className="hidden absolute -right-8 top-[24%] opacity-60 xl:block">
          <CascadingWisteriaCluster className="h-56 w-44" mirror />
        </div>

        {/* Drifting botanical petals */}
        <div className="vidan-flower-drift-c absolute left-[13%] top-[24%] rotate-45 opacity-55 sm:opacity-75" style={{ animationDelay: '-2s' }}>
          <BotanicalAccentPetal className="h-7 w-7 sm:h-9 sm:w-9 drop-shadow-sm" tone="wisteria" />
        </div>
        <div className="vidan-flower-drift-b absolute right-[14%] top-[30%] -rotate-25 opacity-55 sm:opacity-75" style={{ animationDelay: '-5s' }}>
          <BotanicalAccentPetal className="h-7 w-7 sm:h-9 sm:w-9 drop-shadow-sm" tone="aster" />
        </div>
        <div className="vidan-flower-drift-a absolute left-[8%] bottom-[24%] rotate-12 opacity-45 sm:opacity-65" style={{ animationDelay: '-3s' }}>
          <BotanicalAccentPetal className="h-6 w-6 sm:h-8 sm:w-8 drop-shadow-sm" tone="lavender" />
        </div>
        <div className="vidan-flower-drift-c absolute right-[10%] bottom-[25%] rotate-[58deg] opacity-45 sm:opacity-65" style={{ animationDelay: '-7s' }}>
          <BotanicalAccentPetal className="h-7 w-7 sm:h-8 sm:w-8 drop-shadow-sm" tone="aster" />
        </div>

        {/* Delicate floating violet firefly motes near edge flora */}
        <div className="hidden sm:block">
          <span
            className="vidan-light-mote absolute left-[7%] top-[21%] h-2.5 w-2.5 rounded-full bg-fuchsia-300 shadow-[0_0_12px_3px_rgba(232,121,249,0.75)]"
            style={{ animationDelay: '-1s' }}
          />
          <span
            className="vidan-light-mote absolute right-[8%] top-[25%] h-2 w-2 rounded-full bg-violet-300 shadow-[0_0_10px_3px_rgba(167,139,250,0.8)]"
            style={{ animationDelay: '-3.5s' }}
          />
          <span
            className="vidan-light-mote absolute left-[5%] top-[59%] h-2 w-2 rounded-full bg-pink-200 shadow-[0_0_10px_3px_rgba(244,114,182,0.7)]"
            style={{ animationDelay: '-2.2s' }}
          />
          <span
            className="vidan-light-mote absolute right-[6%] bottom-[22%] h-2.5 w-2.5 rounded-full bg-purple-300 shadow-[0_0_12px_4px_rgba(192,132,252,0.75)]"
            style={{ animationDelay: '-4.8s' }}
          />
        </div>
      </div>

      {/* DEPTH LAYER 3 (FOREGROUND HERO COMPOSITE): Cascading Wisteria Upper Clusters + Vibrant Aster Daisy Clusters */}
      <div
        className="vidan-parallax-layer absolute inset-0"
        style={{ transform: 'translate3d(calc(var(--vx, 0) * -24px), calc(var(--vy, 0) * -24px), 0)' }}
      >
        {/* PATTERN 1: Top-Left Cascading Wisteria */}
        <div className="absolute -left-6 top-40 opacity-75 sm:-left-3 sm:top-14 sm:opacity-95 lg:left-0">
          <CascadingWisteriaCluster className="h-44 w-36 drop-shadow-[0_14px_24px_rgba(59,7,100,0.28)] sm:h-72 sm:w-56 lg:h-80 lg:w-64" />
        </div>

        {/* PATTERN 1: Top-Right Cascading Wisteria */}
        <div className="absolute -right-6 top-40 opacity-75 sm:-right-3 sm:top-14 sm:opacity-95 lg:right-0">
          <CascadingWisteriaCluster className="h-44 w-36 drop-shadow-[0_14px_24px_rgba(59,7,100,0.28)] sm:h-72 sm:w-56 lg:h-80 lg:w-64" mirror />
        </div>

        {/* PATTERN 2: Mid-Left Dense Purple Daisy/Aster Bouquet */}
        <div
          className="vidan-flower-drift-a absolute -left-10 top-[44%] opacity-55 sm:-left-5 sm:opacity-92 lg:-left-2"
          style={{ animationDelay: '-1.8s' }}
        >
          <DensePurpleDaisyCluster className="h-32 w-32 drop-shadow-[0_12px_22px_rgba(76,29,149,0.28)] sm:h-48 sm:w-48 lg:h-56 lg:w-56" />
        </div>

        {/* PATTERN 2: Mid-Right Dense Purple Daisy/Aster Bouquet */}
        <div
          className="vidan-flower-drift-b absolute -right-10 top-[47%] opacity-55 sm:-right-5 sm:opacity-92 lg:-right-2"
          style={{ animationDelay: '-5.2s' }}
        >
          <DensePurpleDaisyCluster className="h-32 w-32 drop-shadow-[0_12px_22px_rgba(76,29,149,0.28)] sm:h-48 sm:w-48 lg:h-56 lg:w-56" />
        </div>

        {/* PATTERN 2 + 3 HARMONIOUS CORNERS: Bottom-Left & Bottom-Right Dense Purple Daisy Clusters */}
        <div
          className="vidan-flower-drift-b absolute -bottom-10 -left-8 opacity-60 sm:-bottom-6 sm:-left-2 sm:opacity-92 lg:left-2"
          style={{ animationDelay: '-3.1s' }}
        >
          <DensePurpleDaisyCluster className="h-36 w-36 drop-shadow-[0_14px_26px_rgba(59,7,100,0.3)] sm:h-52 sm:w-52 lg:h-56 lg:w-56" />
        </div>

        <div
          className="vidan-flower-drift-c absolute -bottom-10 -right-8 opacity-60 sm:-bottom-6 sm:-right-2 sm:opacity-92 lg:right-2"
          style={{ animationDelay: '-6.4s' }}
        >
          <DensePurpleDaisyCluster className="h-36 w-36 drop-shadow-[0_14px_26px_rgba(59,7,100,0.3)] sm:h-52 sm:w-52 lg:h-56 lg:w-56" />
        </div>
      </div>
    </div>
  );
};
