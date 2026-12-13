import React from 'react';

export default function SunlitFieldBackdrop({ authenticated = false }) {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none">
      {/* Warm golden sky gradient */}
      <div
        className="absolute inset-0"
        style={{
          background: authenticated
            ? 'linear-gradient(160deg, #0f172a 0%, #134e4a 45%, #1e293b 100%)'
            : 'linear-gradient(175deg, #fef3c7 0%, #fde68a 26%, #d9f99d 58%, #65a30d 100%)',
        }}
      />

      {/* Slow-panning sunlit crop-field illustration */}
      <div className={`field-pan-layer ${authenticated ? 'opacity-35' : 'opacity-90'}`}>
        <svg
          viewBox="0 0 1600 900"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <radialGradient id="sunGlow" cx="72%" cy="18%" r="42%">
              <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.95" />
              <stop offset="35%" stopColor="#fde047" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="hillBack" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#84cc16" />
              <stop offset="100%" stopColor="#4d7c0f" />
            </linearGradient>
            <linearGradient id="hillMid" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#65a30d" />
              <stop offset="100%" stopColor="#3f6212" />
            </linearGradient>
            <linearGradient id="hillFront" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4d7c0f" />
              <stop offset="100%" stopColor="#1a2e05" />
            </linearGradient>
          </defs>

          {/* Sunburst */}
          <circle cx="1150" cy="160" r="380" fill="url(#sunGlow)" />
          <circle cx="1150" cy="160" r="54" fill="#fef9c3" opacity="0.92" />

          {/* Soft golden sunbeams */}
          <polygon points="1150,160 650,620 820,640" fill="#fef08a" opacity="0.13" />
          <polygon points="1150,160 980,680 1180,690" fill="#fef08a" opacity="0.11" />
          <polygon points="1150,160 1320,660 1520,640" fill="#fef08a" opacity="0.1" />

          {/* Distant sunlit hills */}
          <path
            d="M0,470 Q260,360 540,440 T1120,410 T1600,450 L1600,900 L0,900 Z"
            fill="url(#hillBack)"
            opacity="0.88"
          />

          {/* Mid terraced crop hills */}
          <path
            d="M0,560 Q320,470 680,540 T1320,510 T1600,550 L1600,900 L0,900 Z"
            fill="url(#hillMid)"
          />

          {/* Golden wheat & furrow lines */}
          <path d="M0,620 Q420,555 860,610 T1600,585" stroke="#bef264" strokeWidth="3" fill="none" opacity="0.45" />
          <path d="M0,670 Q420,605 860,660 T1600,635" stroke="#fde047" strokeWidth="2.5" fill="none" opacity="0.38" />
          <path d="M0,720 Q440,655 900,715 T1600,690" stroke="#bef264" strokeWidth="3" fill="none" opacity="0.42" />

          {/* Foreground lush field */}
          <path
            d="M0,710 Q380,640 820,700 T1600,675 L1600,900 L0,900 Z"
            fill="url(#hillFront)"
          />

          {/* Stylized swaying crop stalks */}
          {Array.from({ length: 28 }).map((_, i) => {
            const x = i * 58 + 20;
            const y = 735 + ((i * 19) % 70);
            return (
              <g key={i} className="crop-sway" style={{ animationDelay: `${(i % 6) * 0.45}s` }}>
                <path
                  d={`M${x},${y + 70} Q${x + 6},${y + 32} ${x + 3},${y}`}
                  stroke="#a3e635"
                  strokeWidth="3"
                  fill="none"
                  opacity="0.7"
                />
                <ellipse cx={x + 4} cy={y} rx="5" ry="12" fill="#fde047" opacity="0.75" />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Indigo-Teal-Coral Aurora Veil for authenticated workspace */}
      {authenticated && <div className="aurora-veil absolute inset-0" />}
    </div>
  );
}
