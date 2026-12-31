import React from 'react';

/**
 * Colorful multi-tone SVG vector artwork, award laurel medallions,
 * 3D-inspired dashboard widget icons, and animated micro-illustrations
 * styled around CineCraft Media's brand palette (Coral Orange, Royal Blue, Burgundy, Gold & Violet).
 */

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
      opacity: 0.22,
    }}
  >
    <defs>
      <linearGradient id="ccmWaveA" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ff5121" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#670b22" stopOpacity="0.05" />
      </linearGradient>
      <linearGradient id="ccmWaveB" x1="100%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#fcf2bd" stopOpacity="0.3" />
        <stop offset="100%" stopColor="#ff5121" stopOpacity="0.04" />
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
    <circle cx="1050" cy="48" r="118" fill="none" stroke="#fcf2bd" strokeWidth="1" strokeDasharray="6 8" strokeOpacity="0.25" />
  </svg>
);

export const GreetingWaveVector: React.FC<{ size?: number }> = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className="hr-micro-wave" aria-hidden="true">
    <circle cx="16" cy="16" r="15" fill="rgba(255, 81, 33, 0.22)" />
    <path
      d="M16 7V11M16 21V25M7 16H11M21 16H25M9.6 9.6L12.5 12.5M19.5 19.5L22.4 22.4M22.4 9.6L19.5 12.5M12.5 19.5L9.6 22.4"
      stroke="#fcf2bd"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <circle cx="16" cy="16" r="4.5" fill="#ff5121" stroke="#fcf2bd" strokeWidth="1.6" />
  </svg>
);

export const InboxTrayVector: React.FC<{ size?: number }> = ({ size = 40 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="hr-micro-float" aria-hidden="true">
    <rect x="4" y="4" width="40" height="40" rx="12" fill="rgba(124, 58, 237, 0.14)" />
    <path
      d="M12 24L16 14H32L36 24V34C36 35.1 35.1 36 34 36H14C12.9 36 12 35.1 12 34V24Z"
      fill="#8b5cf6"
    />
    <path
      d="M12 24H19C19 26.8 21.2 29 24 29C26.8 29 29 26.8 29 24H36V34C36 35.1 35.1 36 34 36H14C12.9 36 12 35.1 12 34V24Z"
      fill="#6d28d9"
    />
    <path d="M18 18H30L32 23H28C27.4 25.3 25.8 27 24 27C22.2 27 20.6 25.3 20 23H16L18 18Z" fill="#ddd6fe" />
  </svg>
);

export const CelebrationConfettiIcon: React.FC<{ size?: number }> = ({ size = 32 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <rect x="2" y="2" width="32" height="32" rx="10" fill="rgba(255, 81, 33, 0.12)" />
    <path d="M10 26L14 14L22 22L10 26Z" fill="#ff5121" />
    <path d="M14 14L22 22L20 23.5L13 16.5L14 14Z" fill="#fcf2bd" />
    <circle cx="23" cy="11" r="2" fill="#055dff" />
    <circle cx="26" cy="17" r="1.6" fill="#f59e0b" />
    <path d="M18 9C19 10.5 21 10.5 21 12" stroke="#e11d48" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const ReferralMegaphoneIcon: React.FC<{ size?: number }> = ({ size = 32 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <rect x="2" y="2" width="32" height="32" rx="10" fill="rgba(5, 93, 255, 0.12)" />
    <path d="M25 11L13 16H10C8.9 16 8 16.9 8 18V20C8 21.1 8.9 22 10 22H12L14 27H16.5L15 22L25 25V11Z" fill="#055dff" />
    <path d="M25 11L15 15.2V21.8L25 25V11Z" fill="#3b82f6" />
    <circle cx="27.5" cy="18" r="1.5" fill="#ff5121" />
  </svg>
);

export const CalendarRibbonIcon: React.FC<{ size?: number }> = ({ size = 32 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <rect x="2" y="2" width="32" height="32" rx="10" fill="rgba(245, 158, 11, 0.14)" />
    <rect x="9" y="10" width="18" height="16" rx="3" fill="#ffffff" stroke="#f59e0b" strokeWidth="1.8" />
    <path d="M9 14H27V12C27 10.9 26.1 10 25 10H11C9.9 10 9 10.9 9 12V14Z" fill="#ff5121" />
    <rect x="13" y="17" width="4" height="3" rx="1" fill="#055dff" />
    <rect x="19" y="17" width="4" height="3" rx="1" fill="#f59e0b" />
    <rect x="13" y="21.5" width="4" height="2.5" rx="1" fill="#670b22" />
  </svg>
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
      <svg width="70" height="58" viewBox="0 0 84 68" fill="none" aria-hidden="true">
        {/* Left & Right Laurel Leaves */}
        <path
          d="M17 44C12 36 12 24 18 16M15 34C10 31 9 25 12 21M19 42C13 43 10 40 10 35"
          stroke={palette.leaf}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M67 44C72 36 72 24 66 16M69 34C74 31 75 25 72 21M65 42C71 43 74 40 74 35"
          stroke={palette.leaf}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Inner Ring */}
        <circle cx="42" cy="31" r="21" stroke={palette.ring} strokeWidth="1.6" strokeDasharray="3 2.5" opacity="0.55" />
        {/* Bottom Star */}
        <path
          d="M42 50L44.1 54.4L49 55.1L45.5 58.5L46.3 63.3L42 61L37.7 63.3L38.5 58.5L35 55.1L39.9 54.4L42 50Z"
          fill={palette.star}
        />
        {/* Stacked Text inside Badge */}
        {words.map((w, i) => (
          <text
            key={i}
            x="42"
            y={words.length === 1 ? 34 : words.length === 2 ? 28 + i * 10 : 23 + i * 9}
            textAnchor="middle"
            fill={palette.text}
            fontSize="7.5"
            fontWeight="800"
            fontFamily="Inter, sans-serif"
            letterSpacing="0.5"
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
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ff5121" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" fill="rgba(255, 81, 33, 0.16)"></path>
      </svg>
    );
  }
  if (kind === 'badge') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="rgba(245, 158, 11, 0.16)"></polygon>
      </svg>
    );
  }
  if (kind === 'reward') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#055dff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="20 12 20 22 4 22 4 12"></polyline>
        <rect x="2" y="7" width="20" height="5" fill="rgba(5, 93, 255, 0.14)"></rect>
        <line x1="12" y1="22" x2="12" y2="7"></line>
        <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"></path>
        <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"></path>
      </svg>
    );
  }
  if (kind === 'endorse') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" fill="rgba(124, 58, 237, 0.14)"></path>
      </svg>
    );
  }
  if (kind === 'cms') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#e11d48" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="14" rx="2" fill="rgba(225, 29, 72, 0.12)"></rect>
        <line x1="8" y1="21" x2="16" y2="21"></line>
        <line x1="12" y1="17" x2="12" y2="21"></line>
      </svg>
    );
  }
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
      <circle cx="9" cy="7" r="4" fill="rgba(2, 132, 199, 0.14)"></circle>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
    </svg>
  );
};
