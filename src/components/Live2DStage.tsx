'use client';

import { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';

type CharacterAction = 'NORMAL' | 'SAY_HI' | 'EAT_PIZZA';

const CHARACTERS = [
  {
    id: 'ren',
    firstName: 'Ren',
    gender: 'MALE' as const,
    hairTop: '#1e293b',
    hairBottom: '#0f172a',
    hairHighlight: '#fb923c',
    irisTop: '#ea580c',
    irisBottom: '#f59e0b',
    outfitMain: '#0f172a',
    outfitAccent: '#ea580c',
  },
  {
    id: 'aoi',
    firstName: 'Aoi',
    gender: 'FEMALE' as const,
    hairTop: '#312e81',
    hairBottom: '#1e1b4b',
    hairHighlight: '#fb923c',
    irisTop: '#ea580c',
    irisBottom: '#fbbf24',
    outfitMain: '#ffffff',
    outfitAccent: '#ea580c',
  },
];

export default function Live2DStage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [charIdx, setCharIdx] = useState<number>(0); // 0 = Male (Ren) default, 1 = Female (Aoi)
  const [action, setAction] = useState<CharacterAction>('NORMAL');
  const [look, setLook] = useState<{ x: number; y: number; tilt: number }>({
    x: 0,
    y: 0,
    tilt: 0,
  });

  const char = CHARACTERS[charIdx];

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const normX = Math.max(-1, Math.min(1, (e.clientX - cx) / 360));
      const normY = Math.max(-1, Math.min(1, (e.clientY - cy) / 360));
      setLook({
        x: normX * 6,
        y: normY * 4.5,
        tilt: normX * 4.5,
      });
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, []);

  // 1st click -> Say Hiii | 2nd click -> Eat Pizza | 3rd click -> Normal
  const handleCharacterClick = () => {
    setAction((prev) =>
      prev === 'NORMAL' ? 'SAY_HI' : prev === 'SAY_HI' ? 'EAT_PIZZA' : 'NORMAL'
    );
  };

  return (
    <div ref={stageRef} className="relative flex flex-col items-center">
      {/* Minimal Top Bar: Only First Name & Switch Character Button */}
      <div className="flex w-full max-w-[360px] items-center justify-between px-2 pb-1">
        <span className="text-lg font-black tracking-tight text-slate-900">
          {char.firstName}
        </span>

        <button
          type="button"
          onClick={() => setCharIdx((prev) => (prev + 1) % CHARACTERS.length)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:border-orange-500 hover:text-orange-600 transition-colors"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Switch Character</span>
        </button>
      </div>

      {/* Borderless Interactive Anime Character Canvas */}
      <div
        onClick={handleCharacterClick}
        className="relative flex h-[380px] w-full max-w-[380px] cursor-pointer select-none items-center justify-center"
      >
        {/* "Hiii!" Speech Bubble on 1st Click */}
        {action === 'SAY_HI' && (
          <div className="holo-float absolute top-8 right-2 z-20 rounded-2xl border border-orange-200 bg-white px-4 py-2 text-sm font-black text-slate-900 shadow-md">
            Hiii! 👋
          </div>
        )}

        <svg viewBox="0 0 400 370" className="h-full w-full overflow-visible">
          <defs>
            <linearGradient id={`hairGrad-${char.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={char.hairTop} />
              <stop offset="100%" stopColor={char.hairBottom} />
            </linearGradient>
            <linearGradient id={`irisGrad-${char.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={char.irisTop} />
              <stop offset="100%" stopColor={char.irisBottom} />
            </linearGradient>
            <linearGradient id="skinShade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffedd5" />
              <stop offset="100%" stopColor="#fed7aa" />
            </linearGradient>
          </defs>

          {/* Soft Ground Shadow */}
          <ellipse cx="200" cy="352" rx="105" ry="12" fill="#e2e8f0" opacity="0.7" />

          {/* Back Hair Layer (Female Long Flowing Hair vs Male Spiky Back Hair) */}
          <g
            style={{
              transform: `translate3d(${-look.x * 1.1}px, ${-look.y * 0.6}px, 0)`,
              transition: 'transform 0.12s ease-out',
            }}
          >
            {char.gender === 'FEMALE' ? (
              <path
                d="M112,135 C95,215 102,295 124,335 L276,335 C298,295 305,215 288,135 Z"
                fill={`url(#hairGrad-${char.id})`}
                stroke="#1e293b"
                strokeWidth="2"
              />
            ) : (
              <path
                d="M126,148 L108,124 L132,114 L120,84 L152,92 L172,62 L200,82 L228,62 L248,92 L280,84 L268,114 L292,124 L274,148 Z"
                fill={`url(#hairGrad-${char.id})`}
                stroke="#1e293b"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            )}
          </g>

          {/* Breathing Torso & Outfit */}
          <g className="anime-breathe">
            {char.gender === 'MALE' ? (
              /* Male Campus Hoodie & Orange Collar Trim */
              <g>
                <path
                  d="M118,352 C122,272 150,242 200,242 C250,242 278,272 282,352 Z"
                  fill={char.outfitMain}
                  stroke="#1e293b"
                  strokeWidth="2"
                />
                {/* Inner White Tee & Orange Zipper Line */}
                <path d="M174,244 L200,295 L226,244 Z" fill="#ffffff" />
                <line
                  x1="200"
                  y1="295"
                  x2="200"
                  y2="352"
                  stroke={char.outfitAccent}
                  strokeWidth="3.5"
                />
                {/* Hoodie Collar */}
                <path
                  d="M162,244 Q200,264 238,244"
                  fill="none"
                  stroke={char.outfitAccent}
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </g>
            ) : (
              /* Female Campus Academy Blazer & Ribbon */
              <g>
                <path
                  d="M124,352 C126,272 152,244 200,244 C248,244 274,272 276,352 Z"
                  fill={char.outfitMain}
                  stroke="#1e293b"
                  strokeWidth="2"
                />
                <path
                  d="M158,246 L200,288 L242,246 L226,242 L200,272 L174,242 Z"
                  fill={char.outfitAccent}
                  stroke="#1e293b"
                  strokeWidth="1.8"
                />
                <path
                  d="M184,274 L200,282 L184,292 Z M216,274 L200,282 L216,292 Z"
                  fill={char.outfitAccent}
                  stroke="#1e293b"
                  strokeWidth="1.6"
                />
                <circle
                  cx="200"
                  cy="282"
                  r="5.5"
                  fill="#fbbf24"
                  stroke="#1e293b"
                  strokeWidth="1.6"
                />
              </g>
            )}

            {/* ACTION 1: Waving Hand ("Hiii!") */}
            {action === 'SAY_HI' && (
              <g className="anime-wave">
                <path
                  d="M266,274 L294,228"
                  stroke={char.outfitMain}
                  strokeWidth="22"
                  strokeLinecap="round"
                />
                <path
                  d="M266,274 L294,228"
                  stroke="#1e293b"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle
                  cx="298"
                  cy="220"
                  r="14"
                  fill="url(#skinShade)"
                  stroke="#1e293b"
                  strokeWidth="1.8"
                />
                <path
                  d="M290,211 L286,195 M296,209 L296,192 M302,210 L306,194 M308,214 L314,200"
                  stroke="#1e293b"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* ACTION 2: Holding & Eating a Hot Slice of Pizza */}
            {action === 'EAT_PIZZA' && (
              <g className="anime-munch">
                {/* Rising Hot Pizza Steam */}
                <path
                  d="M222,196 Q216,184 224,174"
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  className="steam-1"
                />
                <path
                  d="M238,194 Q244,182 236,172"
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  className="steam-2"
                />

                {/* Pizza Slice Triangle */}
                <polygon
                  points="204,198 256,214 236,252"
                  fill="#fbbf24"
                  stroke="#1e293b"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                {/* Golden Baked Pizza Crust */}
                <path
                  d="M256,214 L236,252"
                  stroke="#d97706"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                <path
                  d="M256,214 L236,252"
                  stroke="#1e293b"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                {/* Pepperoni / Tomato Toppings */}
                <circle cx="226" cy="214" r="4.5" fill="#ef4444" />
                <circle cx="238" cy="226" r="4.5" fill="#ef4444" />
                <circle cx="222" cy="228" r="3.5" fill="#16a34a" />

                {/* Hand Holding Pizza Crust */}
                <circle
                  cx="250"
                  cy="236"
                  r="13"
                  fill="url(#skinShade)"
                  stroke="#1e293b"
                  strokeWidth="1.8"
                />
              </g>
            )}
          </g>

          {/* Neck */}
          <rect
            x="187"
            y="212"
            width="26"
            height="36"
            rx="10"
            fill="url(#skinShade)"
            stroke="#1e293b"
            strokeWidth="1.8"
          />

          {/* Head Group with Smooth Cursor Tilt & Eye Tracking */}
          <g
            style={{
              transform: `translate3d(${look.x * 0.9}px, ${look.y * 0.7}px, 0) rotate(${look.tilt}deg)`,
              transformOrigin: '200px 175px',
              transition: 'transform 0.1s ease-out',
            }}
          >
            {/* Face Contour (Sharper jawline for Male, softer curve for Female) */}
            {char.gender === 'MALE' ? (
              <path
                d="M138,142 C138,98 164,78 200,78 C236,78 262,98 262,142 L256,184 L200,220 L144,184 Z"
                fill="url(#skinShade)"
                stroke="#1e293b"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            ) : (
              <path
                d="M138,144 C138,98 164,78 200,78 C236,78 262,98 262,144 C262,188 232,216 200,218 C168,216 138,188 138,144 Z"
                fill="url(#skinShade)"
                stroke="#1e293b"
                strokeWidth="2"
              />
            )}

            {/* Eyes (Normal Cursor-Tracking vs Happy Wave vs Eating Pizza) */}
            <g className="anime-blink">
              {action === 'EAT_PIZZA' ? (
                /* Happy Munching Eyes (> <) */
                <g stroke="#1e293b" strokeWidth="3.2" fill="none" strokeLinecap="round">
                  <path d="M156,152 L176,159 L156,166" />
                  <path d="M244,152 L224,159 L244,166" />
                </g>
              ) : action === 'SAY_HI' ? (
                /* Joyful Curved Smiling Eyes (^ ^) */
                <g stroke="#1e293b" strokeWidth="3.2" fill="none" strokeLinecap="round">
                  <path d="M156,160 Q169,145 182,160" />
                  <path d="M218,160 Q231,145 244,160" />
                </g>
              ) : (
                /* Glossy Multi-Layered Cursor-Tracking Anime Eyes */
                <g>
                  {/* Left Eye */}
                  <ellipse
                    cx="169"
                    cy="158"
                    rx="14"
                    ry={char.gender === 'MALE' ? '13.5' : '16'}
                    fill="#ffffff"
                    stroke="#1e293b"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M153,152 Q169,140 185,152"
                    fill="none"
                    stroke="#1e293b"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                  />
                  <ellipse
                    cx={169 + look.x * 0.85}
                    cy={159 + look.y * 0.75}
                    rx="8.5"
                    ry={char.gender === 'MALE' ? '9.5' : '11'}
                    fill={`url(#irisGrad-${char.id})`}
                  />
                  <circle
                    cx={169 + look.x * 0.85}
                    cy={159 + look.y * 0.75}
                    r="4"
                    fill="#0f172a"
                  />
                  <circle
                    cx={165 + look.x * 0.5}
                    cy={154 + look.y * 0.5}
                    r="3"
                    fill="#ffffff"
                  />

                  {/* Right Eye */}
                  <ellipse
                    cx="231"
                    cy="158"
                    rx="14"
                    ry={char.gender === 'MALE' ? '13.5' : '16'}
                    fill="#ffffff"
                    stroke="#1e293b"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M215,152 Q231,140 247,152"
                    fill="none"
                    stroke="#1e293b"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                  />
                  <ellipse
                    cx={231 + look.x * 0.85}
                    cy={159 + look.y * 0.75}
                    rx="8.5"
                    ry={char.gender === 'MALE' ? '9.5' : '11'}
                    fill={`url(#irisGrad-${char.id})`}
                  />
                  <circle
                    cx={231 + look.x * 0.85}
                    cy={159 + look.y * 0.75}
                    r="4"
                    fill="#0f172a"
                  />
                  <circle
                    cx={227 + look.x * 0.5}
                    cy={154 + look.y * 0.5}
                    r="3"
                    fill="#ffffff"
                  />
                </g>
              )}

              {/* Eyebrows */}
              <g stroke="#1e293b" strokeWidth={char.gender === 'MALE' ? '2.6' : '2'} fill="none" strokeLinecap="round">
                <path d="M155,137 Q169,132 183,138" />
                <path d="M217,138 Q231,132 245,137" />
              </g>
            </g>

            {/* Cheek Blush */}
            <ellipse cx="155" cy="176" rx="7.5" ry="3.8" fill="#fb7185" opacity="0.4" />
            <ellipse cx="245" cy="176" rx="7.5" ry="3.8" fill="#fb7185" opacity="0.4" />

            {/* Mouth Expression (Normal Smile vs Say Hiii Open Smile vs Pizza Bite) */}
            {action === 'EAT_PIZZA' ? (
              <ellipse
                cx="202"
                cy="193"
                rx="9"
                ry="8"
                fill="#f43f5e"
                stroke="#1e293b"
                strokeWidth="1.8"
              />
            ) : action === 'SAY_HI' ? (
              <path
                d="M189,188 Q200,204 211,188 Z"
                fill="#f43f5e"
                stroke="#1e293b"
                strokeWidth="1.6"
              />
            ) : (
              <path
                d="M191,190 Q200,196 209,190"
                fill="none"
                stroke="#1e293b"
                strokeWidth="2"
                strokeLinecap="round"
              />
            )}

            {/* Front Anime Hair Layer */}
            <g className="anime-hair-sway">
              {char.gender === 'MALE' ? (
                /* Stylish Layered Anime Boy Bangs */
                <g>
                  <path
                    d="M132,140 C134,90 162,70 200,70 C238,70 266,90 268,140 L254,114 L242,142 L226,108 L208,144 L194,106 L176,142 L160,110 L146,138 Z"
                    fill={`url(#hairGrad-${char.id})`}
                    stroke="#1e293b"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M168,94 Q200,86 232,94"
                    fill="none"
                    stroke={char.hairHighlight}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    opacity="0.8"
                  />
                </g>
              ) : (
                /* Feathered Anime Girl Bangs + Side Framing Locks */
                <g>
                  <path
                    d="M134,142 C136,92 162,72 200,72 C238,72 264,92 266,142 L254,116 L246,144 L232,110 L216,142 L200,108 L184,142 L168,110 L154,144 L146,116 Z"
                    fill={`url(#hairGrad-${char.id})`}
                    stroke="#1e293b"
                    strokeWidth="1.9"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M134,132 C126,175 130,215 142,238 C144,205 144,172 146,142 Z"
                    fill={`url(#hairGrad-${char.id})`}
                    stroke="#1e293b"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M266,132 C274,175 270,215 258,238 C256,205 256,172 254,142 Z"
                    fill={`url(#hairGrad-${char.id})`}
                    stroke="#1e293b"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M162,98 Q200,90 238,98"
                    fill="none"
                    stroke={char.hairHighlight}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    opacity="0.75"
                  />
                </g>
              )}
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}