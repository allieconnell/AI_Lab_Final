import React from 'react';

export type QuizSceneId =
  | 'stoop_coffee'
  | 'farmers_market'
  | 'metro_rooftop'
  | 'sunny_deck'
  | 'bike_metro'
  | 'main_street_car'
  | 'craftsman_porch'
  | 'museum_wine'
  | 'indie_bookstore'
  | 'waterfront_trail'
  | 'lake_brewery'
  | 'balcony_plant'
  | 'herb_garden'
  | 'bakery_croissant'
  | 'global_eats'
  | 'food_hall'
  | 'lakeside_pizza';

interface QuizSceneArtProps {
  scene: QuizSceneId;
  alt: string;
  className?: string;
}

const INK = '#342654';

/** Reusable delicate cherry blossom branch for cohesive DC storybook framing */
const BlossomBranch: React.FC<{ x: number; y: number; flip?: boolean }> = ({ x, y, flip }) => (
  <g transform={`translate(${x}, ${y}) ${flip ? 'scale(-1, 1)' : ''}`}>
    <path
      d="M-6 8 Q22 18 54 12 M18 14 Q34 26 48 32"
      fill="none"
      stroke={INK}
      strokeWidth="2"
      strokeLinecap="round"
    />
    {[
      [14, 11, 7, '#F9C9D6'],
      [26, 15, 8, '#F4A6BA'],
      [39, 10, 7, '#FDE1E8'],
      [50, 14, 6.5, '#CE4C6D'],
      [33, 25, 7, '#F9C9D6'],
      [45, 31, 6, '#F4A6BA'],
      [22, 6, 5.5, '#FDE1E8'],
    ].map(([cx, cy, r, fill], idx) => (
      <g key={idx}>
        <circle cx={cx as number} cy={cy as number} r={r as number} fill={fill as string} opacity="0.92" />
        <circle cx={cx as number} cy={cy as number} r={(r as number) * 0.28} fill="#EEBC8E" />
      </g>
    ))}
  </g>
);

/** Reusable 6-pane warm-lit sash window */
const SashWindow: React.FC<{ x: number; y: number; w?: number; h?: number; shutterColor?: string }> = ({
  x,
  y,
  w = 24,
  h = 34,
  shutterColor,
}) => (
  <g>
    {shutterColor && (
      <>
        <rect x={x - 7} y={y} width="6" height={h} rx="1" fill={shutterColor} stroke={INK} strokeWidth="1.2" />
        <rect x={x + w + 1} y={y} width="6" height={h} rx="1" fill={shutterColor} stroke={INK} strokeWidth="1.2" />
      </>
    )}
    <rect x={x - 2} y={y - 3} width={w + 4} height="3.5" rx="1" fill="#F2DEC6" stroke={INK} strokeWidth="1.1" />
    <rect x={x} y={y} width={w} height={h} rx="1.5" fill="#FFF2CE" stroke={INK} strokeWidth="1.5" />
    <rect x={x + 1.5} y={y + 1.5} width={w - 3} height={h * 0.45} fill="#E3F2F6" opacity="0.55" />
    <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} stroke={INK} strokeWidth="1.1" />
    <line x1={x} y1={y + h * 0.5} x2={x + w} y2={y + h * 0.5} stroke={INK} strokeWidth="1.4" />
    <line x1={x} y1={y + h * 0.25} x2={x + w} y2={y + h * 0.25} stroke={INK} strokeWidth="0.9" opacity="0.6" />
    <rect x={x - 2.5} y={y + h} width={w + 5} height="3.5" rx="1" fill="#F2DEC6" stroke={INK} strokeWidth="1.1" />
  </g>
);

/** Reusable subtle staggered brick masonry texture overlay */
const BrickLines: React.FC<{ x: number; y: number; w: number; h: number }> = ({ x, y, w, h }) => {
  const rows = Math.floor(h / 9);
  return (
    <g opacity="0.22" stroke="#6B2B2E" strokeWidth="0.9">
      {Array.from({ length: rows }).map((_, r) => {
        const ry = y + (r + 1) * 9;
        return (
          <g key={r}>
            <line x1={x + 2} y1={ry} x2={x + w - 2} y2={ry} />
            {Array.from({ length: Math.floor(w / 18) }).map((__, c) => {
              const offset = r % 2 === 0 ? 0 : 9;
              const bx = x + c * 18 + offset + 6;
              if (bx >= x + w - 3) return null;
              return <line key={c} x1={bx} y1={ry - 9} x2={bx} y2={ry} />;
            })}
          </g>
        );
      })}
    </g>
  );
};

export const QuizSceneArt: React.FC<QuizSceneArtProps> = ({ scene, alt, className = '' }) => {
  return (
    <div className={`relative w-full aspect-[16/10] overflow-hidden rounded-xl bg-[#FBF6EE] ${className}`}>
      <svg viewBox="0 0 360 225" className="w-full h-full block" role="img" aria-label={alt}>
        <defs>
          {/* Cohesive Storybook Watercolor Skies */}
          <linearGradient id={`sky-day-${scene}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D7ECF2" />
            <stop offset="52%" stopColor="#F4F2EB" />
            <stop offset="100%" stopColor="#FBE5CC" />
          </linearGradient>
          <linearGradient id={`sky-golden-${scene}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FBDDC0" />
            <stop offset="48%" stopColor="#F5C9D4" />
            <stop offset="100%" stopColor="#D4EAF0" />
          </linearGradient>
          <linearGradient id={`sky-twilight-${scene}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2D2157" />
            <stop offset="56%" stopColor="#5C488C" />
            <stop offset="100%" stopColor="#EBB78B" />
          </linearGradient>
          <linearGradient id={`brick-${scene}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D97E6A" />
            <stop offset="100%" stopColor="#C16354" />
          </linearGradient>
          <linearGradient id={`water-${scene}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#56B4C4" />
            <stop offset="100%" stopColor="#237D8D" />
          </linearGradient>
          <radialGradient id={`sun-glow-${scene}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF7DE" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#EEBC8E" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#EEBC8E" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* 1. STOOP COFFEE — Detailed DC Brick Rowhouse with Berry Door, Cherry Blossoms & Floral Mug */}
        {scene === 'stoop_coffee' && (
          <>
            <rect width="360" height="225" fill={`url(#sky-day-${scene})`} />
            <circle cx="290" cy="40" r="48" fill={`url(#sun-glow-${scene})`} />
            {/* Neighboring rowhouse edges */}
            <rect x="0" y="34" width="66" height="154" fill="#ECE4D8" stroke={INK} strokeWidth="1.5" />
            <rect x="294" y="42" width="66" height="146" fill="#DCE9EC" stroke={INK} strokeWidth="1.5" />
            {/* Main DC Brick Rowhouse */}
            <rect x="66" y="26" width="228" height="162" fill={`url(#brick-${scene})`} stroke={INK} strokeWidth="2" />
            <BrickLines x={66} y={26} w={228} h={162} />
            {/* Ornate mansard cornice & roofline */}
            <path d="M58 26 L302 26 L296 14 L64 14 Z" fill="#46386B" stroke={INK} strokeWidth="1.8" />
            <rect x="62" y="26" width="236" height="7" fill="#F2DEC6" stroke={INK} strokeWidth="1.4" />
            {/* Projecting left bay */}
            <rect x="82" y="34" width="90" height="144" fill="#D57360" stroke={INK} strokeWidth="1.8" />
            <BrickLines x={82} y={34} w={90} h={144} />
            <SashWindow x={96} y={48} w={26} h={38} />
            <SashWindow x={132} y={48} w={26} h={38} />
            <SashWindow x={96} y={104} w={26} h={42} />
            <SashWindow x={132} y={104} w={26} h={42} />
            {/* Right upper window */}
            <SashWindow x={208} y={48} w={42} h={38} />
            {/* Porch roof & warm lantern */}
            <path d="M174 106 L292 106 L284 94 L180 94 Z" fill="#3A2B6D" stroke={INK} strokeWidth="1.6" />
            <rect x="176" y="106" width="114" height="5" fill="#FBF6EE" stroke={INK} strokeWidth="1.2" />
            {/* Berry Rose paneled front door with transom & wreath */}
            <rect x="205" y="114" width="48" height="68" fill="#FBF6EE" stroke={INK} strokeWidth="1.5" />
            <rect x="210" y="118" width="38" height="10" fill="#FFF2CE" stroke={INK} strokeWidth="1.1" />
            <rect x="212" y="130" width="34" height="52" fill="#CE4C6D" stroke={INK} strokeWidth="1.6" />
            <rect x="217" y="135" width="10" height="17" fill="#B53D5C" stroke={INK} strokeWidth="1" />
            <rect x="231" y="135" width="10" height="17" fill="#B53D5C" stroke={INK} strokeWidth="1" />
            <rect x="217" y="156" width="24" height="19" fill="#B53D5C" stroke={INK} strokeWidth="1" />
            <circle cx="229" cy="144" r="7" fill="none" stroke="#269789" strokeWidth="3.2" />
            <circle cx="229" cy="144" r="1.8" fill="#EEBC8E" />
            <circle cx="242" cy="158" r="2" fill="#EEBC8E" />
            {/* Warm porch lantern */}
            <circle cx="195" cy="128" r="10" fill="#FFF2CE" opacity="0.55" />
            <rect x="191" y="122" width="8" height="11" rx="2" fill="#FFF4D2" stroke={INK} strokeWidth="1.3" />
            {/* Brick stoop steps & railing */}
            <rect x="0" y="188" width="360" height="37" fill="#E9D6C0" />
            {[0, 1, 2].map((s) => (
              <rect
                key={s}
                x={196 - s * 4}
                y={180 + s * 10}
                width={66 + s * 8}
                height="10"
                rx="1.5"
                fill={s % 2 === 0 ? '#CE715F' : '#BD5F4F'}
                stroke={INK}
                strokeWidth="1.3"
              />
            ))}
            {/* Porch railing & wicker chair left of stoop */}
            <rect x="86" y="158" width="96" height="24" fill="#FBF6EE" opacity="0.25" />
            <line x1="84" y1="158" x2="184" y2="158" stroke={INK} strokeWidth="2.5" />
            {[92, 106, 120, 134, 148, 162, 176].map((rx) => (
              <line key={rx} x1={rx} y1="158" x2={rx} y2="186" stroke={INK} strokeWidth="1.4" />
            ))}
            {/* Cute floral coffee mug on step with steam */}
            <rect x="176" y="171" width="16" height="15" rx="3" fill="#FFFDF9" stroke={INK} strokeWidth="1.5" />
            <path d="M192 175 Q198 175 198 180 Q198 184 192 184" fill="none" stroke={INK} strokeWidth="1.5" />
            <circle cx="182" cy="179" r="2.2" fill="#CE4C6D" />
            <circle cx="187" cy="177" r="1.8" fill="#31A0B3" />
            <path d="M181 168 Q183 161 180 156 M186 168 Q189 162 186 157" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
            {/* Potted hydrangeas & lavender */}
            <path d="M276 184 L296 184 L293 204 L279 204 Z" fill="#C9725B" stroke={INK} strokeWidth="1.4" />
            <ellipse cx="286" cy="178" rx="14" ry="11" fill="#269789" />
            {[280, 286, 292].map((lx) => (
              <ellipse key={lx} cx={lx} cy="168" rx="2.5" ry="7" fill="#6F5AA8" />
            ))}
            <circle cx="104" cy="196" r="15" fill="#269789" opacity="0.85" />
            <circle cx="122" cy="198" r="12" fill="#89B9D9" />
            <circle cx="134" cy="196" r="11" fill="#A5C9E2" />
            {/* Overhanging cherry blossom branches */}
            <BlossomBranch x={4} y={24} />
            <BlossomBranch x={356} y={76} flip />
          </>
        )}

        {/* 2. FARMERS MARKET — Leafy DMV Market Tent, Sourdough, Peaches, Flowers & Happy Pup */}
        {scene === 'farmers_market' && (
          <>
            <rect width="360" height="225" fill={`url(#sky-day-${scene})`} />
            {/* Lush oak tree canopy */}
            <circle cx="44" cy="36" r="56" fill="#269789" opacity="0.28" />
            <circle cx="96" cy="24" r="44" fill="#196F65" opacity="0.22" />
            <circle cx="314" cy="38" r="58" fill="#269789" opacity="0.3" />
            <circle cx="264" cy="22" r="40" fill="#77B58C" opacity="0.28" />
            {/* Distant cozy rowhouses */}
            <rect x="18" y="88" width="54" height="82" fill="#F2DEC6" stroke={INK} strokeWidth="1.2" opacity="0.7" />
            <rect x="292" y="84" width="52" height="86" fill="#FCE4EB" stroke={INK} strokeWidth="1.2" opacity="0.7" />
            {/* Brick plaza ground */}
            <rect x="0" y="166" width="360" height="59" fill="#EBD8C3" />
            <line x1="0" y1="166" x2="360" y2="166" stroke={INK} strokeWidth="1.4" opacity="0.5" />
            {/* Market booth frame */}
            <rect x="78" y="74" width="6" height="98" fill={INK} rx="2" />
            <rect x="276" y="74" width="6" height="98" fill={INK} rx="2" />
            {/* Striped tent roof & scalloped valance */}
            <path d="M62 76 L298 76 L284 44 L76 44 Z" fill="#31A0B3" stroke={INK} strokeWidth="2" />
            {[76, 114, 152, 190, 228, 266].map((x, i) => (
              <polygon
                key={x}
                points={`${x},76 ${x + 38},76 ${x + 34},44 ${x + 4},44`}
                fill={i % 2 === 0 ? '#CE4C6D' : '#FBF8F4'}
                opacity="0.92"
              />
            ))}
            <path d="M62 76 L298 76 L284 44 L76 44 Z" fill="none" stroke={INK} strokeWidth="2" />
            {[64, 93, 122, 151, 180, 209, 238, 267].map((x, i) => (
              <path
                key={x}
                d={`M${x} 76 Q${x + 14.5} 92 ${x + 29} 76 Z`}
                fill={i % 2 === 0 ? '#CE4C6D' : '#FBF8F4'}
                stroke={INK}
                strokeWidth="1.5"
              />
            ))}
            {/* Wooden chalkboard sign */}
            <rect x="138" y="90" width="84" height="22" rx="4" fill="#3A2B6D" stroke="#EEBC8E" strokeWidth="1.5" />
            <line x1="152" y1="101" x2="208" y2="101" stroke="#FBF8F4" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
            {/* Booth counter with gingham cloth */}
            <rect x="72" y="132" width="216" height="40" rx="5" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
            <rect x="72" y="132" width="216" height="10" fill="#EEBC8E" opacity="0.55" />
            {/* Sourdough boules with scoring */}
            <ellipse cx="106" cy="128" rx="19" ry="11" fill="#E7B37E" stroke={INK} strokeWidth="1.6" />
            <path d="M98 124 Q106 121 114 126" fill="none" stroke="#8C532E" strokeWidth="1.4" />
            <ellipse cx="132" cy="130" rx="15" ry="9" fill="#D99B62" stroke={INK} strokeWidth="1.5" />
            {/* Wooden crate of peaches & greens */}
            <rect x="156" y="116" width="44" height="18" rx="2" fill="#C98F5B" stroke={INK} strokeWidth="1.4" />
            {[164, 174, 184, 192].map((px, i) => (
              <circle key={px} cx={px} cy={i % 2 === 0 ? 114 : 112} r="6.5" fill={i % 2 === 0 ? '#EEBC8E' : '#E27A66'} stroke={INK} strokeWidth="1.2" />
            ))}
            {/* Galvanized flower buckets */}
            <path d="M210 112 L234 112 L231 134 L213 134 Z" fill="#9BB5C0" stroke={INK} strokeWidth="1.5" />
            {[
              [214, 106, '#CE4C6D'],
              [222, 99, '#EEBC8E'],
              [230, 105, '#F4A6BA'],
              [219, 109, '#269789'],
              [226, 108, '#31A0B3'],
            ].map(([fx, fy, fc], i) => (
              <circle key={i} cx={fx as number} cy={fy as number} r="6" fill={fc as string} stroke={INK} strokeWidth="1.1" />
            ))}
            {/* Canvas tote bag leaning on counter */}
            <path d="M248 140 Q258 122 268 140" fill="none" stroke={INK} strokeWidth="2" />
            <rect x="242" y="140" width="32" height="32" rx="4" fill="#FBF6EE" stroke={INK} strokeWidth="1.6" />
            <circle cx="258" cy="156" r="6" fill="#269789" opacity="0.8" />
            {/* Cute sitting corgi pup with bandana */}
            <ellipse cx="48" cy="186" rx="18" ry="13" fill="#E39D60" stroke={INK} strokeWidth="1.8" />
            <ellipse cx="52" cy="190" rx="10" ry="8" fill="#FFFDF9" />
            <circle cx="58" cy="168" r="11" fill="#E39D60" stroke={INK} strokeWidth="1.8" />
            <polygon points="50,160 52,147 59,158" fill="#E39D60" stroke={INK} strokeWidth="1.5" />
            <polygon points="60,158 67,147 68,160" fill="#E39D60" stroke={INK} strokeWidth="1.5" />
            <path d="M51 177 L65 177 L58 184 Z" fill="#CE4C6D" stroke={INK} strokeWidth="1.2" />
            <circle cx="62" cy="167" r="1.8" fill={INK} />
            <circle cx="68" cy="170" r="2.2" fill={INK} />
            <path d="M62 173 Q65 175 67 173" fill="none" stroke={INK} strokeWidth="1.2" />
          </>
        )}

        {/* 3. METRO ROOFTOP — Arlington / Navy Yard Loft Balconies, String Lights & Silver/Teal Metro Train */}
        {scene === 'metro_rooftop' && (
          <>
            <rect width="360" height="225" fill={`url(#sky-golden-${scene})`} />
            <circle cx="294" cy="54" r="38" fill={`url(#sun-glow-${scene})`} />
            <circle cx="294" cy="54" r="20" fill="#FFF4D4" />
            {/* Soft distant skyline */}
            <rect x="236" y="76" width="44" height="96" rx="3" fill="#D5CBE3" opacity="0.7" />
            <rect x="286" y="92" width="52" height="80" rx="3" fill="#C9DCE3" opacity="0.7" />
            {/* Left modern brick-and-glass loft */}
            <rect x="18" y="64" width="96" height="120" rx="5" fill="#D47B68" stroke={INK} strokeWidth="2" />
            <BrickLines x={18} y={64} w={96} h={120} />
            {[30, 70].map((bx) =>
              [78, 114, 148].map((by) => (
                <g key={`${bx}-${by}`}>
                  <rect x={bx} y={by} width="32" height="24" rx="2" fill="#E3F4F8" stroke={INK} strokeWidth="1.5" />
                  <line x1={bx + 16} y1={by} x2={bx + 16} y2={by + 24} stroke={INK} strokeWidth="1.1" />
                  <line x1={bx - 3} y1={by + 24} x2={bx + 35} y2={by + 24} stroke={INK} strokeWidth="2" />
                </g>
              ))
            )}
            {/* Center modern glass residence with rooftop patio */}
            <rect x="128" y="42" width="110" height="142" rx="6" fill="#FBF8F4" stroke={INK} strokeWidth="2" />
            {[140, 188].map((bx) =>
              [56, 90, 124].map((by) => (
                <rect key={`${bx}-${by}`} x={bx} y={by} width="38" height="24" rx="2" fill="#31A0B3" opacity="0.34" stroke={INK} strokeWidth="1.4" />
              ))
            )}
            {/* Rooftop pergola & twinkling string lights */}
            <line x1="134" y1="24" x2="134" y2="42" stroke={INK} strokeWidth="2.5" />
            <line x1="232" y1="24" x2="232" y2="42" stroke={INK} strokeWidth="2.5" />
            <line x1="130" y1="24" x2="236" y2="24" stroke={INK} strokeWidth="2.5" />
            <path d="M134 26 Q183 42 232 26" fill="none" stroke={INK} strokeWidth="1.2" />
            {[148, 165, 183, 201, 218].map((lx, i) => (
              <g key={lx}>
                <circle cx={lx} cy={i === 2 ? 34 : i === 1 || i === 3 ? 32 : 29} r="5.5" fill="#FFF3C8" opacity="0.7" />
                <circle cx={lx} cy={i === 2 ? 34 : i === 1 || i === 3 ? 32 : 29} r="2.6" fill="#EEBC8E" stroke="#CE4C6D" strokeWidth="1" />
              </g>
            ))}
            {/* Elevated Metro viaduct with arches */}
            <rect x="0" y="182" width="360" height="43" fill="#46386B" />
            {[28, 118, 208, 298].map((ax) => (
              <path key={ax} d={`M${ax} 225 L${ax} 200 Q${ax + 28} 184 ${ax + 56} 200 L${ax + 56} 225 Z`} fill="#2D2157" />
            ))}
            {/* Detailed modern sleek Metro train */}
            <rect x="158" y="152" width="186" height="32" rx="10" fill="#F4F6F8" stroke={INK} strokeWidth="2" />
            <rect x="158" y="172" width="186" height="7" fill="#269789" />
            <rect x="158" y="178" width="186" height="3.5" fill="#CE4C6D" />
            {[174, 204, 234, 264, 294].map((wx) => (
              <rect key={wx} x={wx} y="158" width="22" height="11" rx="2.5" fill="#31A0B3" stroke={INK} strokeWidth="1.2" />
            ))}
            <rect x="322" y="158" width="16" height="12" rx="3" fill="#FFF2CE" stroke={INK} strokeWidth="1.2" />
          </>
        )}

        {/* 4. SUNNY DECK — Cozy Brick Backyard, Pergola String Lights, Brunch Table & Wooded Pines */}
        {scene === 'sunny_deck' && (
          <>
            <rect width="360" height="225" fill={`url(#sky-day-${scene})`} />
            {/* Layered wooded trees */}
            <circle cx="52" cy="80" r="52" fill="#269789" opacity="0.32" />
            <circle cx="130" cy="64" r="56" fill="#196F65" opacity="0.24" />
            <circle cx="242" cy="68" r="54" fill="#269789" opacity="0.28" />
            <circle cx="316" cy="82" r="50" fill="#196F65" opacity="0.3" />
            {/* Backyard fence & lush lawn */}
            <rect x="0" y="128" width="360" height="97" fill="#8BC4A6" opacity="0.45" />
            {Array.from({ length: 18 }).map((_, i) => (
              <rect key={i} x={i * 20} y="106" width="18" height="34" rx="2" fill="#FBF6EE" stroke={INK} strokeWidth="1.1" opacity="0.85" />
            ))}
            {/* Cedar deck with plank lines */}
            <rect x="38" y="132" width="284" height="74" rx="6" fill="#E7B887" stroke={INK} strokeWidth="2" />
            {[146, 160, 174, 188].map((py) => (
              <line key={py} x1="40" y1={py} x2="320" y2={py} stroke="#9E6A3E" strokeWidth="1.1" opacity="0.55" />
            ))}
            {/* Wooden posts & warm string lights */}
            <rect x="50" y="42" width="7" height="92" fill="#8C5939" stroke={INK} strokeWidth="1.4" />
            <rect x="303" y="42" width="7" height="92" fill="#8C5939" stroke={INK} strokeWidth="1.4" />
            <path d="M56 50 Q180 94 304 50" fill="none" stroke={INK} strokeWidth="1.6" />
            {[86, 122, 160, 198, 236, 272].map((lx, i) => {
              const ly = i === 2 || i === 3 ? 72 : i === 1 || i === 4 ? 66 : 58;
              return (
                <g key={lx}>
                  <circle cx={lx} cy={ly} r="8" fill="#FFF3C8" opacity="0.65" />
                  <circle cx={lx} cy={ly} r="3.5" fill="#FFFDF4" stroke="#CE4C6D" strokeWidth="1.2" />
                </g>
              );
            })}
            {/* Brunch table & Berry Rose cushioned chairs */}
            <rect x="136" y="124" width="88" height="40" rx="7" fill="#FFFDF9" stroke={INK} strokeWidth="2" />
            {/* Teapot, plates & mugs on table */}
            <circle cx="158" cy="142" r="9" fill="#E3F4F8" stroke={INK} strokeWidth="1.2" />
            <circle cx="180" cy="146" r="10" fill="#FCE4EB" stroke={INK} strokeWidth="1.2" />
            <circle cx="204" cy="140" r="8" fill="#EEBC8E" stroke={INK} strokeWidth="1.2" />
            <rect x="92" y="128" width="32" height="36" rx="7" fill="#CE4C6D" stroke={INK} strokeWidth="1.8" />
            <rect x="98" y="134" width="20" height="12" rx="4" fill="#F9C9D6" />
            <rect x="236" y="128" width="32" height="36" rx="7" fill="#CE4C6D" stroke={INK} strokeWidth="1.8" />
            <rect x="242" y="134" width="20" height="12" rx="4" fill="#F9C9D6" />
            {/* Potted blooming shrubs at deck corners */}
            <circle cx="58" cy="196" r="16" fill="#269789" />
            <circle cx="72" cy="198" r="12" fill="#CE4C6D" opacity="0.85" />
            <circle cx="302" cy="196" r="16" fill="#269789" />
            <circle cx="288" cy="198" r="12" fill="#31A0B3" opacity="0.85" />
          </>
        )}

        {/* 5. BIKE & METRO — Iconic DC Metro Pylon, Vaulted Canopy, Cherry Blossoms & Wicker-Basket Bicycle */}
        {scene === 'bike_metro' && (
          <>
            <rect width="360" height="225" fill={`url(#sky-day-${scene})`} />
            {/* Distant coffered Metro canopy arch */}
            <path d="M126 170 Q204 72 282 170 Z" fill="#E6E0EE" stroke={INK} strokeWidth="1.8" />
            <path d="M148 170 Q204 102 260 170 Z" fill="#C9DCE3" stroke={INK} strokeWidth="1.4" />
            {/* Iconic DC Metro Pylon */}
            <rect x="44" y="34" width="44" height="148" rx="6" fill="#3A2B6D" stroke={INK} strokeWidth="2" />
            <text x="66" y="68" textAnchor="middle" fill="#FFFFFF" fontSize="26" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
              M
            </text>
            {[82, 93, 104, 115].map((ly, i) => (
              <rect
                key={ly}
                x="53"
                y={ly}
                width="26"
                height="6"
                rx="3"
                fill={['#CE4C6D', '#EEBC8E', '#31A0B3', '#269789'][i]}
              />
            ))}
            {/* Brick sidewalk & green bike lane */}
            <rect x="0" y="176" width="360" height="49" fill="#EBD8C3" />
            <rect x="0" y="190" width="360" height="22" fill="#269789" opacity="0.28" />
            <line x1="0" y1="190" x2="360" y2="190" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="10 8" />
            {/* Detailed vintage city cruiser bicycle */}
            <g transform="translate(152, 114)">
              {/* Spoked wheels */}
              {[24, 116].map((wx) => (
                <g key={wx}>
                  <circle cx={wx} cy="62" r="24" fill="#FFFFFF" fillOpacity="0.45" stroke={INK} strokeWidth="3.5" />
                  <circle cx={wx} cy="62" r="4" fill={INK} />
                  {[0, 45, 90, 135].map((deg) => (
                    <line
                      key={deg}
                      x1={wx - 20}
                      y1="62"
                      x2={wx + 20}
                      y2="62"
                      stroke={INK}
                      strokeWidth="0.9"
                      opacity="0.45"
                      transform={`rotate(${deg} ${wx} 62)`}
                    />
                  ))}
                </g>
              ))}
              {/* Frame */}
              <path
                d="M24 62 L58 34 L104 34 L116 62 M58 34 L64 62 L24 62 M104 34 L98 20 L112 20"
                fill="none"
                stroke="#CE4C6D"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Leather saddle */}
              <ellipse cx="54" cy="28" rx="11" ry="4" fill="#8C532E" stroke={INK} strokeWidth="1.4" />
              {/* Wicker basket with baguette & blooms */}
              <rect x="104" y="22" width="24" height="19" rx="4" fill="#EEBC8E" stroke={INK} strokeWidth="1.6" />
              <ellipse cx="112" cy="17" rx="4" ry="11" fill="#D99B62" stroke={INK} strokeWidth="1.2" transform="rotate(-18 112 17)" />
              <circle cx="121" cy="18" r="5" fill="#CE4C6D" />
              <circle cx="127" cy="21" r="4.5" fill="#31A0B3" />
            </g>
            <BlossomBranch x={356} y={20} flip />
          </>
        )}

        {/* 6. MAIN STREET CAR — Storybook Old Town / Del Ray Painted Townhomes & Vintage Teal Car */}
        {scene === 'main_street_car' && (
          <>
            <rect width="360" height="225" fill={`url(#sky-day-${scene})`} />
            {/* 3 Storybook Painted Townhomes */}
            {/* Left Buttercream */}
            <polygon points="18,74 66,40 114,74" fill="#46386B" stroke={INK} strokeWidth="1.6" />
            <rect x="22" y="74" width="88" height="100" fill="#FBF2DF" stroke={INK} strokeWidth="1.8" />
            <SashWindow x={34} y={86} w={24} h={30} shutterColor="#269789" />
            <SashWindow x={74} y={86} w={24} h={30} shutterColor="#269789" />
            <rect x="54" y="130" width="24" height="44" rx="2" fill="#CE4C6D" stroke={INK} strokeWidth="1.6" />
            {/* Middle Rose Brick */}
            <rect x="110" y="54" width="106" height="120" fill="#F7DCE3" stroke={INK} strokeWidth="1.8" />
            <rect x="106" y="48" width="114" height="8" fill="#3A2B6D" />
            <SashWindow x={126} y={70} w={28} h={34} shutterColor="#3A2B6D" />
            <SashWindow x={174} y={70} w={28} h={34} shutterColor="#3A2B6D" />
            <rect x="150" y="126" width="28" height="48" rx="2" fill="#269789" stroke={INK} strokeWidth="1.6" />
            {/* Flower boxes */}
            <rect x="124" y="106" width="32" height="7" rx="2" fill="#8C5939" stroke={INK} strokeWidth="1.1" />
            {[130, 140, 150].map((fx) => (
              <circle key={fx} cx={fx} cy="103" r="4" fill="#CE4C6D" />
            ))}
            {/* Right Cerulean Cottage */}
            <polygon points="212,80 272,46 334,80" fill="#269789" stroke={INK} strokeWidth="1.6" />
            <rect x="216" y="80" width="114" height="94" fill="#E3F2F6" stroke={INK} strokeWidth="1.8" />
            <SashWindow x={234} y={96} w={26} h={30} shutterColor="#CE4C6D" />
            <SashWindow x={282} y={96} w={26} h={30} shutterColor="#CE4C6D" />
            {/* Sidewalk & street */}
            <rect x="0" y="174" width="360" height="14" fill="#EBD8C3" stroke={INK} strokeWidth="1.2" />
            <rect x="0" y="188" width="360" height="37" fill="#D7D1E3" />
            {/* Cute streetlamp */}
            <line x1="112" y1="112" x2="112" y2="180" stroke={INK} strokeWidth="2.5" />
            <circle cx="112" cy="108" r="7" fill="#FFF2CE" stroke={INK} strokeWidth="1.5" />
            {/* Detailed cute teal hatchback parked cleanly */}
            <g transform="translate(184, 144)">
              <path d="M18 22 L32 4 L78 4 L96 22 Z" fill="#FBF8F4" stroke={INK} strokeWidth="2" />
              <line x1="56" y1="5" x2="56" y2="22" stroke={INK} strokeWidth="1.6" />
              <rect x="4" y="22" width="106" height="24" rx="10" fill="#31A0B3" stroke={INK} strokeWidth="2" />
              <rect x="8" y="31" width="10" height="6" rx="2" fill="#FFF2CE" />
              <rect x="96" y="31" width="10" height="6" rx="2" fill="#CE4C6D" />
              <circle cx="28" cy="46" r="10" fill={INK} />
              <circle cx="28" cy="46" r="4.5" fill="#FBF8F4" />
              <circle cx="86" cy="46" r="10" fill={INK} />
              <circle cx="86" cy="46" r="4.5" fill="#FBF8F4" />
            </g>
          </>
        )}

        {/* 7. CRAFTSMAN PORCH — Detailed Takoma Park Bungalow, Stone Piers, Porch Swing & Flagstone Walk */}
        {scene === 'craftsman_porch' && (
          <>
            <rect width="360" height="225" fill={`url(#sky-day-${scene})`} />
            <circle cx="48" cy="64" r="56" fill="#269789" opacity="0.34" />
            <circle cx="312" cy="58" r="58" fill="#196F65" opacity="0.3" />
            {/* Craftsman gable roof with dormer */}
            <polygon points="48,104 180,28 312,104" fill="#3A2B6D" stroke={INK} strokeWidth="2" />
            <rect x="150" y="54" width="60" height="28" fill="#FBF6EE" stroke={INK} strokeWidth="1.6" />
            <SashWindow x={162} y={59} w={36} h={18} />
            {/* Shingle body */}
            <rect x="74" y="104" width="212" height="80" fill="#F5EADB" stroke={INK} strokeWidth="2" />
            {/* Lower porch roof */}
            <polygon points="56,120 180,86 304,120" fill="#269789" stroke={INK} strokeWidth="2" />
            {/* Tapered Craftsman columns on stone piers */}
            {[82, 260].map((cx) => (
              <g key={cx}>
                <polygon points={`${cx + 3},120 ${cx + 15},120 ${cx + 18},154 ${cx},154`} fill="#FBF8F4" stroke={INK} strokeWidth="1.6" />
                <rect x={cx - 3} y="154" width="24" height="30" rx="2" fill="#B5A9BE" stroke={INK} strokeWidth="1.6" />
                <line x1={cx - 3} y1="164" x2={cx + 21} y2="164" stroke={INK} strokeWidth="1" opacity="0.5" />
                <line x1={cx - 3} y1="174" x2={cx + 21} y2="174" stroke={INK} strokeWidth="1" opacity="0.5" />
              </g>
            ))}
            {/* Hanging wooden porch swing with cushions */}
            <line x1="112" y1="118" x2="112" y2="146" stroke={INK} strokeWidth="1.4" />
            <line x1="146" y1="118" x2="146" y2="146" stroke={INK} strokeWidth="1.4" />
            <rect x="106" y="144" width="46" height="18" rx="4" fill="#EEBC8E" stroke={INK} strokeWidth="1.6" />
            <rect x="112" y="140" width="14" height="10" rx="3" fill="#CE4C6D" />
            <rect x="130" y="140" width="14" height="10" rx="3" fill="#31A0B3" />
            {/* Warm oak front door + sidelights */}
            <rect x="166" y="128" width="32" height="56" rx="2" fill="#CE4C6D" stroke={INK} strokeWidth="1.8" />
            <rect x="172" y="134" width="20" height="18" fill="#FFF2CE" stroke={INK} strokeWidth="1.2" />
            <SashWindow x={214} y={132} w={30} h={32} />
            {/* Lush lawn & winding flagstone walkway */}
            <rect x="0" y="184" width="360" height="41" fill="#77B58C" opacity="0.55" />
            <ellipse cx="182" cy="194" rx="22" ry="6" fill="#EBD8C3" stroke={INK} strokeWidth="1.2" />
            <ellipse cx="176" cy="207" rx="25" ry="6.5" fill="#EBD8C3" stroke={INK} strokeWidth="1.2" />
            <ellipse cx="186" cy="219" rx="28" ry="6" fill="#EBD8C3" stroke={INK} strokeWidth="1.2" />
            <circle cx="116" cy="192" r="14" fill="#CE4C6D" opacity="0.8" />
            <circle cx="246" cy="194" r="14" fill="#31A0B3" opacity="0.8" />
          </>
        )}

        {/* 8. MUSEUM & WINE — Twilight DC Dome, Glowing Columns, Starry Sky & Candlelit Bistro Table */}
        {scene === 'museum_wine' && (
          <>
            <rect width="360" height="225" fill={`url(#sky-twilight-${scene})`} />
            {/* Crescent moon & twinkling stars */}
            <circle cx="62" cy="42" r="13" fill="#FFF3C8" />
            <circle cx="68" cy="39" r="11" fill="#372965" />
            {[
              [108, 32],
              [142, 22],
              [236, 28],
              [288, 42],
              [318, 26],
              [44, 72],
            ].map(([sx, sy], i) => (
              <circle key={i} cx={sx} cy={sy} r={i % 2 === 0 ? 2.4 : 1.6} fill="#FFF4D2" />
            ))}
            {/* Classical DC Museum facade with glowing dome */}
            <path d="M126 98 Q180 34 234 98 Z" fill="#F2DEC6" stroke={INK} strokeWidth="1.8" />
            <rect x="176" y="46" width="8" height="12" fill="#EEBC8E" />
            <polygon points="84,104 180,74 276,104" fill="#FBF6EE" stroke={INK} strokeWidth="1.8" />
            <rect x="90" y="104" width="180" height="58" fill="#FBF6EE" stroke={INK} strokeWidth="1.8" />
            {[106, 130, 154, 178, 202, 226, 250].map((cx) => (
              <rect key={cx} x={cx} y="104" width="8" height="56" fill="#E6DFEE" stroke={INK} strokeWidth="1.2" />
            ))}
            {/* Foreground cozy bistro balcony */}
            <rect x="0" y="160" width="360" height="65" fill="#F6E8D8" stroke={INK} strokeWidth="1.6" />
            {/* Round marble bistro table with wine glasses & candle */}
            <ellipse cx="268" cy="194" rx="56" ry="22" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
            {/* Candle glow */}
            <circle cx="268" cy="176" r="14" fill="#FFF2CE" opacity="0.7" />
            <rect x="265" y="178" width="6" height="12" rx="1" fill="#FFFDF9" stroke={INK} strokeWidth="1.2" />
            <ellipse cx="268" cy="174" rx="2.5" ry="4.5" fill="#EEBC8E" />
            {/* Two wine glasses */}
            {[244, 290].map((gx) => (
              <g key={gx}>
                <path d={`M${gx - 6} 170 L${gx + 6} 170 Q${gx + 5} 184 ${gx} 184 Q${gx - 5} 184 ${gx - 6} 170 Z`} fill="#CE4C6D" stroke={INK} strokeWidth="1.3" />
                <line x1={gx} y1="184" x2={gx} y2="195" stroke={INK} strokeWidth="1.5" />
                <line x1={gx - 5} y1="195" x2={gx + 5} y2="195" stroke={INK} strokeWidth="1.5" />
              </g>
            ))}
            {/* Cozy chair silhouette left */}
            <path d="M54 220 Q54 174 88 174 Q122 174 122 220" fill="none" stroke={INK} strokeWidth="3" />
          </>
        )}

        {/* 9. INDIE BOOKSTORE — Storybook Bookshop Window, Stacked Books, Hanging Sign & Cozy Cat */}
        {scene === 'indie_bookstore' && (
          <>
            <rect width="360" height="225" fill={`url(#sky-golden-${scene})`} />
            {/* Warm brick bookshop building */}
            <rect x="38" y="26" width="284" height="162" rx="6" fill="#FBF6EE" stroke={INK} strokeWidth="2" />
            {/* Striped berry & cream awning */}
            <path d="M28 66 L332 66 L320 40 L40 40 Z" fill="#CE4C6D" stroke={INK} strokeWidth="2" />
            {[42, 86, 130, 174, 218, 262].map((ax, i) => (
              <polygon
                key={ax}
                points={`${ax},66 ${ax + 44},66 ${ax + 40},40 ${ax + 4},40`}
                fill={i % 2 === 0 ? '#CE4C6D' : '#FBF8F4'}
              />
            ))}
            <path d="M28 66 L332 66 L320 40 L40 40 Z" fill="none" stroke={INK} strokeWidth="2" />
            {/* Glowing bow display window */}
            <rect x="58" y="82" width="156" height="84" rx="6" fill="#FFF4D8" stroke={INK} strokeWidth="2" />
            <line x1="58" y1="126" x2="214" y2="126" stroke={INK} strokeWidth="2" />
            {/* Stacked colorful books on display */}
            <rect x="70" y="114" width="38" height="10" rx="2" fill="#CE4C6D" stroke={INK} strokeWidth="1.2" />
            <rect x="74" y="104" width="32" height="10" rx="2" fill="#31A0B3" stroke={INK} strokeWidth="1.2" />
            <rect x="78" y="94" width="26" height="10" rx="2" fill="#EEBC8E" stroke={INK} strokeWidth="1.2" />
            {/* Upright books */}
            {[122, 134, 146, 158, 170].map((bx, i) => (
              <rect
                key={bx}
                x={bx}
                y={94 + (i % 2) * 5}
                width="10"
                height={32 - (i % 2) * 5}
                rx="1.5"
                fill={['#269789', '#3A2B6D', '#CE4C6D', '#31A0B3', '#EEBC8E'][i]}
                stroke={INK}
                strokeWidth="1.1"
              />
            ))}
            {/* Cozy curled bookstore cat in window */}
            <ellipse cx="146" cy="154" rx="16" ry="10" fill="#E39D60" stroke={INK} strokeWidth="1.4" />
            <circle cx="158" cy="147" r="7" fill="#E39D60" stroke={INK} strokeWidth="1.4" />
            <polygon points="153,142 155,135 159,141" fill="#E39D60" stroke={INK} strokeWidth="1.2" />
            <polygon points="159,141 163,135 164,142" fill="#E39D60" stroke={INK} strokeWidth="1.2" />
            {/* Teal shop door with transom */}
            <rect x="234" y="84" width="64" height="104" rx="3" fill="#269789" stroke={INK} strokeWidth="2" />
            <rect x="244" y="94" width="44" height="44" rx="2" fill="#FFF4D8" stroke={INK} strokeWidth="1.5" />
            <circle cx="288" cy="148" r="3" fill="#EEBC8E" />
            {/* Sidewalk & chalkboard A-frame */}
            <rect x="0" y="188" width="360" height="37" fill="#EBD8C3" />
            <polygon points="16,204 42,162 56,204" fill="#3A2B6D" stroke="#EEBC8E" strokeWidth="1.8" />
          </>
        )}

        {/* 10. WATERFRONT TRAIL — Sunlit Potomac Sailboats, Memorial Bridge & Boardwalk */}
        {scene === 'waterfront_trail' && (
          <>
            <rect width="360" height="225" fill={`url(#sky-day-${scene})`} />
            <circle cx="292" cy="46" r="34" fill={`url(#sun-glow-${scene})`} />
            <circle cx="292" cy="46" r="18" fill="#FFF6DC" />
            {/* Distant green shore & arched bridge */}
            <path d="M0 118 Q90 98 180 114 T360 108 L360 126 L0 126 Z" fill="#269789" opacity="0.35" />
            <line x1="0" y1="118" x2="360" y2="118" stroke={INK} strokeWidth="2" opacity="0.6" />
            {[16, 76, 136, 196, 256, 316].map((bx) => (
              <path key={bx} d={`M${bx} 126 Q${bx + 24} 112 ${bx + 48} 126`} fill="none" stroke={INK} strokeWidth="1.5" opacity="0.55" />
            ))}
            {/* Shimmering Potomac water */}
            <rect x="0" y="124" width="360" height="68" fill={`url(#water-${scene})`} opacity="0.82" />
            {[138, 152, 166].map((wy, i) => (
              <path
                key={wy}
                d={`M${20 + i * 24} ${wy} Q${70 + i * 24} ${wy - 5} ${120 + i * 24} ${wy} T${240 + i * 16} ${wy}`}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.8"
                opacity="0.55"
              />
            ))}
            {/* Main sailboat */}
            <path d="M126 146 L204 146 L190 160 L138 160 Z" fill="#3A2B6D" stroke={INK} strokeWidth="1.6" />
            <line x1="164" y1="74" x2="164" y2="146" stroke={INK} strokeWidth="2.2" />
            <polygon points="166,76 202,138 166,138" fill="#FFFFFF" stroke={INK} strokeWidth="1.6" />
            <polygon points="161,88 134,138 161,138" fill="#CE4C6D" stroke={INK} strokeWidth="1.6" />
            {/* Second tiny sailboat */}
            <polygon points="274,110 292,136 274,136" fill="#EEBC8E" stroke={INK} strokeWidth="1.2" />
            <path d="M264 138 L296 138 L290 144 L268 144 Z" fill={INK} />
            {/* Boardwalk deck & railing */}
            <rect x="0" y="184" width="360" height="41" fill="#E7B887" stroke={INK} strokeWidth="1.8" />
            <line x1="0" y1="166" x2="360" y2="166" stroke={INK} strokeWidth="2.5" />
            {[30, 90, 150, 210, 270, 330].map((px) => (
              <line key={px} x1={px} y1="166" x2={px} y2="186" stroke={INK} strokeWidth="2.2" />
            ))}
          </>
        )}

        {/* 11. LAKE BREWERY — Reston Lake Anne Pavilion, Wooded Hills, Dock & Adirondack Chairs */}
        {scene === 'lake_brewery' && (
          <>
            <rect width="360" height="225" fill={`url(#sky-golden-${scene})`} />
            {/* Layered wooded hills */}
            <path d="M0 124 Q84 64 176 106 T360 88 L360 136 L0 136 Z" fill="#269789" opacity="0.4" />
            <path d="M0 132 Q118 82 226 118 T360 104 L360 142 L0 142 Z" fill="#196F65" opacity="0.52" />
            {/* Cozy lakeside brick pavilion */}
            <rect x="44" y="92" width="96" height="44" rx="3" fill="#D57B68" stroke={INK} strokeWidth="1.6" />
            <rect x="38" y="84" width="108" height="10" rx="2" fill="#3A2B6D" />
            {[58, 84, 110].map((wx) => (
              <rect key={wx} x={wx} y="102" width="16" height="22" rx="2" fill="#FFF2CE" stroke={INK} strokeWidth="1.2" />
            ))}
            {/* Calm turquoise lake */}
            <rect x="0" y="134" width="360" height="91" fill={`url(#water-${scene})`} opacity="0.72" />
            {/* Wooden lakeside pier */}
            <rect x="92" y="162" width="194" height="36" rx="5" fill="#E7B887" stroke={INK} strokeWidth="2" />
            {[116, 152, 188, 224, 260].map((px) => (
              <line key={px} x1={px} y1="162" x2={px} y2="198" stroke="#9E6A3E" strokeWidth="1.1" opacity="0.55" />
            ))}
            {/* Pair of colorful Adirondack chairs + side table with drinks */}
            <path d="M124 166 L134 140 L150 140 L144 166 L160 166 L156 176 L124 176 Z" fill="#CE4C6D" stroke={INK} strokeWidth="1.6" />
            <path d="M236 166 L226 140 L210 140 L216 166 L200 166 L204 176 L236 176 Z" fill="#3A2B6D" stroke={INK} strokeWidth="1.6" />
            <rect x="168" y="156" width="24" height="16" rx="2" fill="#FBF6EE" stroke={INK} strokeWidth="1.5" />
            <rect x="173" y="147" width="5" height="9" rx="1" fill="#EEBC8E" stroke={INK} strokeWidth="1.1" />
            <rect x="182" y="147" width="5" height="9" rx="1" fill="#E39D60" stroke={INK} strokeWidth="1.1" />
          </>
        )}

        {/* 12. BALCONY PLANT — Sunlit Loft Balcony, French Glass Doors, Lush Monstera & Distant DC Skyline */}
        {scene === 'balcony_plant' && (
          <>
            <rect width="360" height="225" fill={`url(#sky-day-${scene})`} />
            {/* Soft distant skyline domes */}
            <path d="M256 138 Q284 106 312 138 Z" fill="#C9DCE3" />
            <rect x="22" y="96" width="44" height="58" fill="#DCD6E8" opacity="0.7" />
            {/* French glass balcony doors */}
            <rect x="74" y="24" width="212" height="148" rx="6" fill="#FFFFFF" stroke={INK} strokeWidth="2.2" />
            <rect x="88" y="38" width="84" height="122" rx="3" fill="#FFF7E2" stroke={INK} strokeWidth="1.8" />
            <rect x="188" y="38" width="84" height="122" rx="3" fill="#E6F4F7" stroke={INK} strokeWidth="1.8" />
            {/* Interior bookshelf & warm lamp silhouette */}
            <rect x="102" y="64" width="54" height="84" fill="#F2DEC6" opacity="0.7" />
            <circle cx="130" cy="58" r="14" fill="#EEBC8E" opacity="0.5" />
            {/* Iron balcony balustrade */}
            <rect x="34" y="144" width="292" height="58" fill="#FBF6EE" opacity="0.4" />
            <rect x="34" y="144" width="292" height="58" rx="4" fill="none" stroke={INK} strokeWidth="3" />
            {Array.from({ length: 13 }).map((_, i) => (
              <line key={i} x1={56 + i * 22} y1="144" x2={56 + i * 22} y2="202" stroke={INK} strokeWidth="1.6" />
            ))}
            {/* Lush potted plants & terracotta pots */}
            <path d="M58 172 L94 172 L88 206 L64 206 Z" fill="#CE4C6D" stroke={INK} strokeWidth="1.8" />
            <ellipse cx="64" cy="156" rx="14" ry="11" fill="#269789" stroke={INK} strokeWidth="1.2" />
            <ellipse cx="86" cy="152" rx="15" ry="12" fill="#196F65" stroke={INK} strokeWidth="1.2" />
            <ellipse cx="75" cy="140" rx="12" ry="10" fill="#77B58C" stroke={INK} strokeWidth="1.2" />
            <path d="M266 176 L296 176 L292 206 L270 206 Z" fill="#E39D60" stroke={INK} strokeWidth="1.8" />
            <circle cx="281" cy="162" r="15" fill="#269789" stroke={INK} strokeWidth="1.2" />
            <circle cx="272" cy="156" r="6" fill="#CE4C6D" />
            <circle cx="288" cy="154" r="5" fill="#EEBC8E" />
          </>
        )}

        {/* 13. HERB GARDEN — Picket Fence, Rose Arbor, Raised Timber Beds & Galvanized Watering Can */}
        {scene === 'herb_garden' && (
          <>
            <rect width="360" height="225" fill={`url(#sky-day-${scene})`} />
            <rect x="0" y="138" width="360" height="87" fill="#77B58C" opacity="0.45" />
            {/* White picket fence */}
            {Array.from({ length: 14 }).map((_, i) => {
              const px = 8 + i * 25;
              return (
                <path
                  key={px}
                  d={`M${px} 148 L${px} 88 L${px + 10} 76 L${px + 20} 88 L${px + 20} 148 Z`}
                  fill="#FFFDF9"
                  stroke={INK}
                  strokeWidth="1.5"
                />
              );
            })}
            {/* Wooden rose arbor arch */}
            <path d="M126 146 L126 66 Q180 20 234 66 L234 146" fill="none" stroke="#8C5939" strokeWidth="6" />
            {[
              [128, 72],
              [148, 46],
              [180, 36],
              [212, 46],
              [232, 72],
            ].map(([rx, ry], i) => (
              <g key={i}>
                <circle cx={rx} cy={ry} r="10" fill="#269789" />
                <circle cx={rx + 3} cy={ry - 2} r="5" fill="#CE4C6D" />
              </g>
            ))}
            {/* Raised cedar garden bed bursting with herbs & cherry tomatoes */}
            <rect x="52" y="144" width="214" height="52" rx="5" fill="#E7B887" stroke={INK} strokeWidth="2" />
            <line x1="54" y1="168" x2="264" y2="168" stroke="#9E6A3E" strokeWidth="1.4" />
            {[84, 126, 168, 212, 242].map((hx, i) => (
              <g key={hx}>
                <circle cx={hx} cy="134" r="17" fill={i % 2 === 0 ? '#269789' : '#196F65'} stroke={INK} strokeWidth="1.2" />
                <circle cx={hx + 6} cy="126" r="4.5" fill={i % 2 === 0 ? '#CE4C6D' : '#EEBC8E'} />
                <circle cx={hx - 5} cy="132" r="4" fill="#CE4C6D" />
              </g>
            ))}
            {/* Cute galvanized watering can */}
            <rect x="284" y="168" width="32" height="28" rx="4" fill="#A5BCC6" stroke={INK} strokeWidth="1.8" />
            <path d="M316 174 Q328 174 328 184 Q328 194 316 194" fill="none" stroke={INK} strokeWidth="2" />
            <line x1="284" y1="184" x2="264" y2="166" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          </>
        )}

        {/* 14. BAKERY CROISSANT — Marble Bistro Table, Flaky Croissant, Heart-Foam Latte & Blossom Bud Vase */}
        {scene === 'bakery_croissant' && (
          <>
            <rect width="360" height="225" fill={`url(#sky-golden-${scene})`} />
            {/* Marble bistro tabletop */}
            <ellipse cx="180" cy="152" rx="142" ry="56" fill="#FFFDF9" stroke="#EEBC8E" strokeWidth="4" />
            <ellipse cx="180" cy="152" rx="142" ry="56" fill="none" stroke={INK} strokeWidth="2" />
            {/* Folded teal linen napkin */}
            <polygon points="56,144 120,126 148,176 74,184" fill="#31A0B3" opacity="0.32" stroke={INK} strokeWidth="1.4" />
            {/* Ceramic plate with golden flaky croissant & berry tart */}
            <ellipse cx="136" cy="146" rx="56" ry="26" fill="#FFFFFF" stroke={INK} strokeWidth="1.8" />
            <path
              d="M94 148 Q116 106 164 134 Q142 162 94 148 Z"
              fill="#E7B37E"
              stroke={INK}
              strokeWidth="2"
            />
            <path d="M112 134 Q122 142 116 154 M130 128 Q140 138 134 150 M146 130 Q152 138 148 146" fill="none" stroke="#9C5F34" strokeWidth="1.8" />
            {/* Latte mug with heart latte art & steam */}
            <ellipse cx="238" cy="144" rx="34" ry="18" fill="#FFFFFF" stroke={INK} strokeWidth="1.6" />
            <rect x="210" y="102" width="56" height="44" rx="14" fill="#CE4C6D" stroke={INK} strokeWidth="2" />
            <ellipse cx="238" cy="106" rx="25" ry="10" fill="#B67C52" stroke={INK} strokeWidth="1.5" />
            {/* Heart foam */}
            <path d="M238 111 C230 105 232 99 238 103 C244 99 246 105 238 111 Z" fill="#FFFDF9" />
            <path d="M266 112 Q282 112 282 124 Q282 136 266 136" fill="none" stroke={INK} strokeWidth="3" />
            <path d="M228 90 Q232 76 226 64 M246 88 Q252 74 246 60" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
            {/* Little glass bud vase with cherry blossoms */}
            <rect x="176" y="72" width="18" height="32" rx="7" fill="#D7ECF2" stroke={INK} strokeWidth="1.5" />
            <line x1="185" y1="72" x2="180" y2="44" stroke="#269789" strokeWidth="2" />
            <line x1="185" y1="72" x2="194" y2="48" stroke="#269789" strokeWidth="2" />
            <circle cx="179" cy="44" r="8" fill="#F9C9D6" stroke={INK} strokeWidth="1.1" />
            <circle cx="195" cy="48" r="7" fill="#CE4C6D" stroke={INK} strokeWidth="1.1" />
          </>
        )}

        {/* 15. GLOBAL EATS — Festive Corridor Dining Table: Pho, Pupusas, Ethiopian Platter & Bunting */}
        {scene === 'global_eats' && (
          <>
            <rect width="360" height="225" fill={`url(#sky-golden-${scene})`} />
            {/* Festive street bunting */}
            <path d="M8 26 Q180 62 352 26" fill="none" stroke={INK} strokeWidth="1.8" />
            {[42, 88, 134, 180, 226, 272, 318].map((bx, i) => (
              <polygon
                key={bx}
                points={`${bx - 12},36 ${bx + 12},36 ${bx},58`}
                fill={['#CE4C6D', '#31A0B3', '#269789', '#3A2B6D'][i % 4]}
                stroke={INK}
                strokeWidth="1.2"
              />
            ))}
            {/* Warm wood tabletop */}
            <rect x="18" y="88" width="324" height="122" rx="14" fill="#E7B887" stroke={INK} strokeWidth="2" />
            {/* Steaming Pho bowl with chopsticks */}
            <circle cx="94" cy="148" r="42" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
            <circle cx="94" cy="148" r="32" fill="#E8B87D" />
            <path d="M74 146 Q94 136 114 148 M76 156 Q94 148 112 158" fill="none" stroke="#FFFDF9" strokeWidth="2.5" />
            <circle cx="84" cy="138" r="6" fill="#269789" />
            <circle cx="106" cy="140" r="6" fill="#CE4C6D" />
            <line x1="60" y1="112" x2="122" y2="124" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
            <line x1="58" y1="118" x2="120" y2="128" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
            {/* Colorful Ethiopian sharing platter */}
            <circle cx="204" cy="146" r="46" fill="#FBF6EE" stroke={INK} strokeWidth="2" />
            <circle cx="204" cy="146" r="38" fill="#DFC3A1" />
            {[
              [190, 134, '#CE4C6D'],
              [216, 134, '#EEBC8E'],
              [192, 158, '#269789'],
              [218, 158, '#C9684B'],
              [204, 146, '#FFFDF9'],
            ].map(([sx, sy, sc], i) => (
              <circle key={i} cx={sx as number} cy={sy as number} r="10" fill={sc as string} stroke={INK} strokeWidth="1" />
            ))}
            {/* Golden pupusas plate & curtido */}
            <circle cx="294" cy="158" r="32" fill="#31A0B3" stroke={INK} strokeWidth="2" />
            <circle cx="288" cy="154" r="14" fill="#EEBC8E" stroke={INK} strokeWidth="1.4" />
            <circle cx="302" cy="164" r="13" fill="#E5A970" stroke={INK} strokeWidth="1.4" />
          </>
        )}

        {/* 16. FOOD HALL — Union Market / Ballston Quarter Brick Arches, Edison Pendants & Tile Counter */}
        {scene === 'food_hall' && (
          <>
            <rect width="360" height="225" fill={`url(#sky-twilight-${scene})`} />
            {/* Interior brick hall frame */}
            <rect x="24" y="24" width="312" height="176" rx="10" fill="#FBF6EE" stroke={INK} strokeWidth="2" />
            {/* 3 Illuminated Brick Arched Vendor Bays */}
            {[46, 142, 238].map((ax, i) => (
              <g key={ax}>
                <path
                  d={`M${ax} 152 L${ax} 82 Q${ax + 38} 44 ${ax + 76} 82 L${ax + 76} 152 Z`}
                  fill={['#FCE4EB', '#E2F3F6', '#E4F4F0'][i]}
                  stroke={INK}
                  strokeWidth="2"
                />
                {/* Hanging Edison pendant */}
                <line x1={ax + 38} y1="62" x2={ax + 38} y2="88" stroke={INK} strokeWidth="1.6" />
                <circle cx={ax + 38} cy="94" r="12" fill="#FFF3C8" opacity="0.7" />
                <circle cx={ax + 38} cy="94" r="5" fill="#EEBC8E" stroke={INK} strokeWidth="1.2" />
                {/* Menu chalkboard */}
                <rect x={ax + 14} y="110" width="48" height="22" rx="3" fill="#3A2B6D" />
                <line x1={ax + 22} y1="118" x2={ax + 54} y2="118" stroke="#EEBC8E" strokeWidth="2" />
                <line x1={ax + 22} y1="125" x2={ax + 46} y2="125" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.75" />
              </g>
            ))}
            {/* Butcher block counter & colorful barstools */}
            <rect x="38" y="152" width="284" height="14" rx="4" fill="#D99B62" stroke={INK} strokeWidth="1.8" />
            {[74, 134, 194, 254, 294].map((sx, i) => (
              <g key={sx}>
                <rect x={sx - 12} y="172" width="24" height="8" rx="4" fill={i % 2 === 0 ? '#CE4C6D' : '#269789'} stroke={INK} strokeWidth="1.4" />
                <line x1={sx - 6} y1="180" x2={sx - 9} y2="198" stroke={INK} strokeWidth="2" />
                <line x1={sx + 6} y1="180" x2={sx + 9} y2="198" stroke={INK} strokeWidth="2" />
              </g>
            ))}
          </>
        )}

        {/* 17. LAKESIDE PIZZA — Checkered Picnic Table, Wood-Fired Margherita Pizza & Maryland Peaches */}
        {scene === 'lakeside_pizza' && (
          <>
            <rect width="360" height="225" fill={`url(#sky-day-${scene})`} />
            {/* Lakeside shimmer background */}
            <rect x="0" y="114" width="360" height="111" fill={`url(#water-${scene})`} opacity="0.35" />
            {/* Rustic wooden picnic table */}
            <rect x="24" y="94" width="312" height="114" rx="12" fill="#E7B887" stroke={INK} strokeWidth="2" />
            {/* Soft berry gingham runner */}
            <rect x="116" y="94" width="128" height="114" fill="#FFFDF9" opacity="0.75" />
            {[116, 148, 180, 212].map((gx) => (
              <rect key={gx} x={gx} y="94" width="16" height="114" fill="#CE4C6D" opacity="0.16" />
            ))}
            {/* Wooden pizza peel & artisan Margherita pizza */}
            <rect x="40" y="142" width="36" height="16" rx="6" fill="#C98F5B" stroke={INK} strokeWidth="1.8" />
            <circle cx="156" cy="150" r="56" fill="#C98F5B" stroke={INK} strokeWidth="2" />
            <circle cx="156" cy="150" r="46" fill="#E7B37E" stroke={INK} strokeWidth="1.6" />
            <circle cx="156" cy="150" r="38" fill="#CE4C6D" opacity="0.88" />
            {/* Melted mozzarella dollops & fresh basil */}
            {[
              [136, 134],
              [166, 130],
              [154, 152],
              [134, 166],
              [174, 162],
            ].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r="9" fill="#FFF9EA" stroke="#E7B37E" strokeWidth="1.2" />
            ))}
            {[
              [148, 128],
              [166, 148],
              [144, 170],
              [178, 142],
            ].map(([cx, cy], i) => (
              <ellipse key={i} cx={cx} cy={cy} rx="7" ry="4" fill="#269789" stroke={INK} strokeWidth="1" transform={`rotate(${i * 35} ${cx} ${cy})`} />
            ))}
            {/* Basket of Maryland peaches & lemonade pitcher */}
            <rect x="242" y="138" width="66" height="40" rx="8" fill="#C98F5B" stroke={INK} strokeWidth="1.8" />
            {[256, 275, 294].map((px, i) => (
              <circle key={px} cx={px} cy={i === 1 ? 132 : 136} r="13" fill={i === 1 ? '#EEBC8E' : '#E78B74'} stroke={INK} strokeWidth="1.5" />
            ))}
            <rect x="256" y="70" width="34" height="44" rx="8" fill="#FFF4C8" stroke={INK} strokeWidth="1.8" />
            <path d="M290 80 Q304 80 304 94 Q304 106 290 106" fill="none" stroke={INK} strokeWidth="2.2" />
          </>
        )}
      </svg>
    </div>
  );
};
