import React from 'react';

/**
 * Crisp 2D transparent-background vector illustrations & geometric icons
 * matching HROne's clean ink-outline + pastel-fill aesthetic adapted strictly
 * to CineCraft Media's brand color theme (Coral Orange, Royal Blue, Burgundy,
 * Lavender & Warm Amber — zero green).
 */

export const EmptyResultState: React.FC<{
  title?: string;
  subtitle?: string;
  compact?: boolean;
}> = ({ title = 'No results found', subtitle, compact = false }) => (
  <div className={`hr-empty-result-card ${compact ? 'compact' : ''}`}>
    <img
      src="/media/vectorImages/ResultNotfound.png"
      alt={title}
      className="hr-empty-result-img"
    />
    <div style={{ fontSize: compact ? '12.5px' : '13.5px', fontWeight: 600, color: 'var(--adm-text)' }}>
      {title}
    </div>
    {subtitle && (
      <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)', maxWidth: '300px', lineHeight: 1.4 }}>
        {subtitle}
      </div>
    )}
  </div>
);

export const BannerPatternSvg: React.FC = () => (
  <svg
    viewBox="0 0 1200 220"
    preserveAspectRatio="none"
    aria-hidden="true"
    style={{
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      opacity: 0.2,
    }}
  >
    <defs>
      <linearGradient id="ccmWaveA" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ff5121" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#670b22" stopOpacity="0.04" />
      </linearGradient>
      <linearGradient id="ccmWaveB" x1="100%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#fcf2bd" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#ff5121" stopOpacity="0.03" />
      </linearGradient>
    </defs>
    <path
      d="M-40,180 C180,40 340,220 580,95 C790,-15 980,175 1240,35 L1240,240 L-40,240 Z"
      fill="url(#ccmWaveA)"
    />
    <path
      d="M0,120 C240,220 460,15 720,130 C920,210 1080,60 1240,110 L1240,240 L0,240 Z"
      fill="url(#ccmWaveB)"
    />
    <circle cx="1050" cy="48" r="78" fill="none" stroke="#ff5121" strokeWidth="1.5" strokeOpacity="0.35" />
    <circle cx="1050" cy="48" r="118" fill="none" stroke="#fcf2bd" strokeWidth="1" strokeDasharray="6 8" strokeOpacity="0.22" />
  </svg>
);

export const GreetingWaveVector: React.FC<{ size?: number }> = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className="hr-micro-wave" aria-hidden="true">
    <circle cx="16" cy="16" r="14" fill="rgba(255, 81, 33, 0.22)" />
    <path
      d="M16 7V10.5M16 21.5V25M7 16H10.5M21.5 16H25M9.8 9.8L12.3 12.3M19.7 19.7L22.2 22.2M22.2 9.8L19.7 12.3M12.3 19.7L9.8 22.2"
      stroke="#fcf2bd"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="16" cy="16" r="4.2" fill="#ff5121" stroke="#fcf2bd" strokeWidth="1.5" />
  </svg>
);

/**
 * Editorial 2D character scene matching HROne reference feed card illustration,
 * with 100% transparent SVG canvas and crisp dark/light ink outline + pastel CineCraft fills.
 */
export const CreativeWorkSceneVector: React.FC<{ width?: number | string }> = ({ width = 205 }) => (
  <svg
    viewBox="0 0 240 190"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ width, maxWidth: '100%', height: 'auto', display: 'block', background: 'transparent' }}
    aria-hidden="true"
  >
    {/* Warm Pastel Floor Cushion (Transparent Background Around It) */}
    <ellipse cx="118" cy="164" rx="92" ry="15" fill="#fde68a" fillOpacity="0.65" />

    {/* Hanging Minimalist Studio Lamp */}
    <line x1="184" y1="6" x2="184" y2="48" stroke="#fb923c" strokeWidth="2.2" strokeLinecap="round" />
    <path
      d="M163 68C163 56 172 48 184 48C196 48 205 56 205 68H163Z"
      fill="#fed7aa"
      stroke="var(--adm-vector-ink, #1f2937)"
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <line x1="176" y1="74" x2="172" y2="82" stroke="#f59e0b" strokeWidth="1.8" strokeLinecap="round" />
    <line x1="184" y1="75" x2="184" y2="84" stroke="#ff5121" strokeWidth="1.8" strokeLinecap="round" />
    <line x1="192" y1="74" x2="196" y2="82" stroke="#f59e0b" strokeWidth="1.8" strokeLinecap="round" />

    {/* Cross-Legged Trousers (Lavender-Violet Pastel + Clean Outline) */}
    <path
      d="M66 144C52 144 45 154 53 160C62 167 98 166 124 159C152 166 184 166 190 156C194 149 184 139 166 141L136 129H94L66 144Z"
      fill="#c4b5fd"
      stroke="var(--adm-vector-ink, #1f2937)"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* Waistband */}
    <rect
      x="93"
      y="120"
      width="46"
      height="11"
      rx="3"
      fill="#ff8a65"
      stroke="var(--adm-vector-ink, #1f2937)"
      strokeWidth="2"
    />

    {/* Torso Shirt (Soft Cobalt / Indigo Pastel) */}
    <path
      d="M90 66C90 61 95 58 101 58H131C137 58 142 62 142 68L140 120H92L90 66Z"
      fill="#93c5fd"
      stroke="var(--adm-vector-ink, #1f2937)"
      strokeWidth="2"
      strokeLinejoin="round"
    />

    {/* Back & Front Arms Reaching to Laptop */}
    <path
      d="M91 68L72 104L112 110"
      fill="#ddd6fe"
      stroke="var(--adm-vector-ink, #1f2937)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M140 72L151 112L134 114"
      fill="#ddd6fe"
      stroke="var(--adm-vector-ink, #1f2937)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />

    {/* Neck & Minimalist Portrait Head */}
    <rect
      x="110"
      y="45"
      width="11"
      height="14"
      rx="3"
      fill="#e9d5ff"
      stroke="var(--adm-vector-ink, #1f2937)"
      strokeWidth="1.9"
    />
    <path
      d="M104 24C104 18 110 15 117 15C124 15 129 19 129 26V42C129 45 126 47 122 47H109C106 47 104 44 104 41V24Z"
      fill="#e9d5ff"
      stroke="var(--adm-vector-ink, #1f2937)"
      strokeWidth="2"
    />
    {/* Stylish Hair Wave */}
    <path
      d="M102 25C101 16 109 10 120 12C127 7 137 11 135 20C138 22 136 27 130 27H111C106 27 103 26 102 25Z"
      fill="#a78bfa"
      stroke="var(--adm-vector-ink, #1f2937)"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* Round Glasses */}
    <circle cx="115" cy="31" r="3.2" stroke="var(--adm-vector-ink, #1f2937)" strokeWidth="1.6" fill="none" />
    <circle cx="124" cy="31" r="3.2" stroke="var(--adm-vector-ink, #1f2937)" strokeWidth="1.6" fill="none" />
    <line x1="118.2" y1="31" x2="120.8" y2="31" stroke="var(--adm-vector-ink, #1f2937)" strokeWidth="1.6" />

    {/* Open Laptop with CineCraft Accent */}
    <path
      d="M124 114L174 114L168 150H116L124 114Z"
      fill="#bfdbfe"
      stroke="var(--adm-vector-ink, #1f2937)"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M102 150H168L174 156H108L102 150Z"
      fill="#fed7aa"
      stroke="var(--adm-vector-ink, #1f2937)"
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <circle cx="146" cy="132" r="5" fill="#ff5121" fillOpacity="0.82" />
  </svg>
);

/**
 * Film & Creative Collaboration Transparent Scene Vector
 */
export const StudioCollabVector: React.FC<{ width?: number | string }> = ({ width = 180 }) => (
  <svg
    viewBox="0 0 210 150"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ width, maxWidth: '100%', height: 'auto', display: 'block', background: 'transparent' }}
    aria-hidden="true"
  >
    <ellipse cx="105" cy="132" rx="76" ry="11" fill="#fed7aa" fillOpacity="0.55" />
    {/* Cinema Clapboard Backdrop */}
    <rect
      x="52"
      y="42"
      width="106"
      height="76"
      rx="10"
      fill="#ffffff"
      fillOpacity="0.85"
      stroke="var(--adm-vector-ink, #1f2937)"
      strokeWidth="2"
    />
    <path
      d="M52 58H158V49C158 45.1 154.9 42 151 42H59C55.1 42 52 45.1 52 49V58Z"
      fill="#ff5121"
      fillOpacity="0.85"
      stroke="var(--adm-vector-ink, #1f2937)"
      strokeWidth="2"
    />
    <line x1="72" y1="42" x2="80" y2="58" stroke="var(--adm-vector-ink, #1f2937)" strokeWidth="1.8" />
    <line x1="100" y1="42" x2="108" y2="58" stroke="var(--adm-vector-ink, #1f2937)" strokeWidth="1.8" />
    <line x1="128" y1="42" x2="136" y2="58" stroke="var(--adm-vector-ink, #1f2937)" strokeWidth="1.8" />
    {/* Camera Aperture / Play Emblem */}
    <circle cx="86" cy="88" r="15" fill="#dbeafe" stroke="#055dff" strokeWidth="2" />
    <path d="M82 81L94 88L82 95V81Z" fill="#055dff" />
    {/* Storyboard Lines */}
    <line x1="112" y1="78" x2="144" y2="78" stroke="var(--adm-vector-ink, #1f2937)" strokeWidth="2.2" strokeLinecap="round" />
    <line x1="112" y1="89" x2="138" y2="89" stroke="#7c3aed" strokeWidth="2.2" strokeLinecap="round" />
    <line x1="112" y1="100" x2="130" y2="100" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" />
    {/* Floating Sparkles */}
    <circle cx="32" cy="54" r="5" fill="#a78bfa" />
    <circle cx="176" cy="34" r="4" fill="#fbbf24" />
    <circle cx="182" cy="108" r="3.5" fill="#ff5121" />
  </svg>
);

export const OpenMoji: React.FC<{
  hex: string;
  size?: number;
  alt?: string;
  className?: string;
  style?: React.CSSProperties;
}> = ({ hex, size = 18, alt = '', className, style }) => {
  const code = hex.toUpperCase();
  return (
    <img
      src={`/media/openmoji/${code}.svg`}
      width={size}
      height={size}
      alt={alt}
      className={className}
      aria-hidden={!alt ? true : undefined}
      loading="lazy"
      onError={(e) => {
        const el = e.currentTarget;
        if (!el.dataset.cdnFallback) {
          el.dataset.cdnFallback = '1';
          el.src = `https://cdn.jsdelivr.net/gh/hfg-gmuend/openmoji/color/svg/${code}.svg`;
        }
      }}
      style={{
        display: 'inline-block',
        verticalAlign: 'middle',
        objectFit: 'contain',
        flexShrink: 0,
        ...style,
      }}
    />
  );
};

/**
 * Crisp OpenMoji Gift Box inside warm tint container
 */
export const GiftBoxVector: React.FC<{ size?: number }> = ({ size = 40 }) => (
  <div
    className="hr-micro-float"
    aria-hidden="true"
    style={{
      width: size,
      height: size,
      borderRadius: 10,
      background: 'rgba(245, 158, 11, 0.14)',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }}
  >
    <OpenMoji hex="1F381" size={Math.round(size * 0.78)} />
  </div>
);

export const InboxTrayVector: React.FC<{ size?: number }> = ({ size = 38 }) => (
  <div
    className="hr-micro-float"
    aria-hidden="true"
    style={{
      width: size,
      height: size,
      borderRadius: 10,
      background: 'rgba(124, 58, 237, 0.12)',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }}
  >
    <OpenMoji hex="1F4E5" size={Math.round(size * 0.76)} />
  </div>
);

export const CelebrationConfettiIcon: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <div
    aria-hidden="true"
    style={{
      width: size,
      height: size,
      borderRadius: 9,
      background: 'rgba(255, 81, 33, 0.1)',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }}
  >
    <OpenMoji hex="1F389" size={Math.round(size * 0.76)} />
  </div>
);

export const CoreValuesHandsIcon: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <div
    aria-hidden="true"
    style={{
      width: size,
      height: size,
      borderRadius: 9,
      background: 'rgba(225, 29, 72, 0.1)',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }}
  >
    <OpenMoji hex="1FAF6" size={Math.round(size * 0.76)} />
  </div>
);

export const ReferralMegaphoneIcon: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <div
    aria-hidden="true"
    style={{
      width: size,
      height: size,
      borderRadius: 9,
      background: 'rgba(255, 81, 33, 0.1)',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }}
  >
    <OpenMoji hex="1F4E2" size={Math.round(size * 0.76)} />
  </div>
);

export const CalendarRibbonIcon: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <div
    aria-hidden="true"
    style={{
      width: size,
      height: size,
      borderRadius: 9,
      background: 'rgba(5, 93, 255, 0.1)',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }}
  >
    <OpenMoji hex="1F4C5" size={Math.round(size * 0.76)} />
  </div>
);

export const SprintTrophyVector: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <OpenMoji hex="1F3C6" size={size} />
);

export const PulseThumbsVector: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <OpenMoji hex="1F44D" size={size} />
);

export const AwardLaurelBadge: React.FC<{ label?: string; variant?: 'coral' | 'gold' | 'blue' | 'crimson' }> = ({
  label = 'CINEMA PRO',
  variant = 'gold',
}) => {
  const palette =
    variant === 'coral'
      ? { ring: '#ff5121', text: '#c2410c', leaf: '#fb923c', star: '#ff5121' }
      : variant === 'blue'
      ? { ring: '#055dff', text: '#1d4ed8', leaf: '#60a5fa', star: '#055dff' }
      : variant === 'crimson'
      ? { ring: '#9f1239', text: '#881337', leaf: '#f43f5e', star: '#e11d48' }
      : { ring: '#d97706', text: '#92400e', leaf: '#fbbf24', star: '#f59e0b' };

  const words = (label || 'STAR CREW').split(/\s+/).slice(0, 3);

  return (
    <div className="hr-laurel-badge" title={label}>
      <svg width="68" height="56" viewBox="0 0 84 68" fill="none" aria-hidden="true">
        <path
          d="M17 44C12 36 12 24 18 16M15 34C10 31 9 25 12 21M19 42C13 43 10 40 10 35"
          stroke={palette.leaf}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M67 44C72 36 72 24 66 16M69 34C74 31 75 25 72 21M65 42C71 43 74 40 74 35"
          stroke={palette.leaf}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="42" cy="31" r="21" stroke={palette.ring} strokeWidth="1.5" strokeDasharray="3 2.5" opacity="0.55" />
        <path
          d="M42 50L44.1 54.4L49 55.1L45.5 58.5L46.3 63.3L42 61L37.7 63.3L38.5 58.5L35 55.1L39.9 54.4L42 50Z"
          fill={palette.star}
        />
        {words.map((w, i) => (
          <text
            key={i}
            x="42"
            y={words.length === 1 ? 34 : words.length === 2 ? 28 + i * 10 : 23 + i * 9}
            textAnchor="middle"
            fill={palette.text}
            fontSize="7.5"
            fontWeight="700"
            fontFamily="Inter, sans-serif"
            letterSpacing="0.4"
          >
            {w.toUpperCase().slice(0, 10)}
          </text>
        ))}
      </svg>
    </div>
  );
};

export const DockQuickIcon: React.FC<{ kind: 'post' | 'badge' | 'reward' | 'endorse' | 'cms' | 'team' }> = ({
  kind,
}) => {
  if (kind === 'post') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ff5121" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" fill="rgba(255, 81, 33, 0.16)"></path>
      </svg>
    );
  }
  if (kind === 'badge') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#055dff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="rgba(5, 93, 255, 0.14)"></polygon>
      </svg>
    );
  }
  if (kind === 'reward') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#670b22" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="20 12 20 22 4 22 4 12"></polyline>
        <rect x="2" y="7" width="20" height="5" fill="rgba(103, 11, 34, 0.14)"></rect>
        <line x1="12" y1="22" x2="12" y2="7"></line>
        <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"></path>
        <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"></path>
      </svg>
    );
  }
  if (kind === 'endorse') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" fill="rgba(245, 158, 11, 0.14)"></path>
      </svg>
    );
  }
  if (kind === 'cms') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="14" rx="2" fill="rgba(124, 58, 237, 0.12)"></rect>
        <line x1="8" y1="21" x2="16" y2="21"></line>
        <line x1="12" y1="17" x2="12" y2="21"></line>
      </svg>
    );
  }
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
      <circle cx="9" cy="7" r="4" fill="rgba(2, 132, 199, 0.14)"></circle>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
    </svg>
  );
};
