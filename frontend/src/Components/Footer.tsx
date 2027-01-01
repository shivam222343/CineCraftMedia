import React, { useState } from 'react';
import { CinecraftMediaLogo, ArrowRightIcon, SocialPlatformIcon } from './Icons';
import { usePublicContent, useIsMobileViewport } from '../context/PublicContentContext';
import { getAssetDisplayUrl } from '../admin/api';

const normalizeSocialHref = (rawUrl: string): string => {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed || trimmed === '#') return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

interface FooterProps {
  onNavigateSection?: (sectionId: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigateSection }) => {
  const { content } = usePublicContent();
  const isMobileViewport = useIsMobileViewport();
  const f = content.footer;
  const activeShowreelUrl =
    isMobileViewport && content.showreel.mobileVideoUrl?.trim()
      ? content.showreel.mobileVideoUrl
      : content.showreel.videoUrl || '/videos/intro.webm';
  const activeShowreelPoster =
    isMobileViewport && content.showreel.mobilePosterUrl?.trim()
      ? content.showreel.mobilePosterUrl
      : f.calloutThumbnail || content.showreel.posterUrl;
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);

  const activeSocials = (f.socialLinks || [])
    .map((soc, idx) => ({
      id: soc.id || `soc-${idx}`,
      platform: (soc.platform || '').trim(),
      href: normalizeSocialHref(soc.url),
    }))
    .filter((soc) => soc.platform && soc.href);

  const renderSocialLinks = () => {
    if (activeSocials.length === 0) return null;
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        {activeSocials.map((soc) => (
          <a
            key={soc.id}
            href={soc.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={soc.platform}
            title={soc.platform}
            className="footer-social-pill"
            style={{
              color: 'var(--swatch--text-sub)',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '38px',
              height: '38px',
              borderRadius: '9999px',
              backgroundColor: 'var(--swatch--light-o10)',
              border: '1px solid var(--swatch--dark-border)',
              fontSize: '12.5px',
              fontWeight: 600,
              transition: 'color 0.2s ease, border-color 0.2s ease, transform 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = 'var(--swatch--brand)';
              e.currentTarget.style.borderColor = 'var(--swatch--brand)';
              e.currentTarget.style.transform = 'translateY(-2px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = 'var(--swatch--text-sub)';
              e.currentTarget.style.borderColor = 'var(--swatch--dark-border)';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            <SocialPlatformIcon platform={soc.platform} size={17} />
          </a>
        ))}
      </div>
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 4000);
      setEmail('');
    }
  };

  return (
    <footer
      id="footer"
      className="main-footer-section"
      style={{
        backgroundColor: 'var(--swatch--dark)',
        padding: '120px 48px 48px',
        borderTop: '1px solid var(--swatch--light-o10)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div style={{ maxWidth: '1440px', margin: '0 auto', position: 'relative', zIndex: 2 }}>
        {/*
          Signature Contact Hero Callout (Matching Images 2 & 3):
          - Crew visual thumbnail with play icon
          - 'GOT A PRODUCTION COMING UP? LET'S DO SOMETHING great TOGETHER.'
          - 'Get in touch ->' pill button
        */}
        <div
          className="footer-callout-wrap"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            marginBottom: '100px',
            paddingBottom: '80px',
            borderBottom: '1px solid var(--swatch--dark-border)',
          }}
        >
          {/* Production Camera Crew Thumbnail with Interactive Play Button */}
          <button
            type="button"
            onClick={() => setShowVideoModal(true)}
            aria-label="Play Cinecraft Media showreel"
            className="footer-callout-thumb"
            style={{
              position: 'relative',
              width: '180px',
              height: '110px',
              borderRadius: '16px',
              overflow: 'hidden',
              marginBottom: '36px',
              padding: 0,
              background: 'none',
              cursor: 'pointer',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.3)',
              border: '1px solid var(--swatch--dark-border)',
              transition: 'transform 0.25s ease, border-color 0.25s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.04)';
              e.currentTarget.style.borderColor = 'var(--swatch--brand)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.borderColor = 'var(--swatch--dark-border)';
            }}
          >
            <img
              src={getAssetDisplayUrl(f.calloutThumbnail)}
              alt="Cinecraft Media Production Crew"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
              }}
            />
            {/* Play Button Indicator */}
            <span
              style={{
                position: 'absolute',
                bottom: '10px',
                right: '10px',
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                backgroundColor: 'var(--swatch--brand)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
              }}
            >
              <span style={{ fontSize: '11px', marginLeft: '2px' }}>▶</span>
            </span>
          </button>

          {/* Big Statement Headline */}
          <h2
            className="footer-callout-title"
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: 'clamp(32px, 5.2vw, 68px)',
              fontWeight: 700,
              color: 'var(--swatch--light)',
              lineHeight: 1.15,
              textTransform: 'uppercase',
              letterSpacing: '-1.5px',
              maxWidth: '920px',
              margin: '0 auto 36px',
            }}
          >
            {f.calloutPrefix}{' '}
            <span
              style={{
                fontFamily: 'var(--font-script)',
                textTransform: 'none',
                color: 'var(--swatch--brand)',
                fontSize: '1.25em',
                fontWeight: 400,
                display: 'inline-block',
                transform: 'rotate(-3deg)',
                margin: '0 8px',
                verticalAlign: 'baseline',
                textShadow: '0 0 35px rgba(255, 81, 33, 0.45)',
              }}
            >
              {f.calloutScript}
            </span>{' '}
            {f.calloutSuffix}
          </h2>

          {/* 'Get in touch ->' Pill Button */}
          <a
            href={`https://wa.me/${f.whatsappNumber || '919370466245'}?text=${encodeURIComponent(
              f.whatsappPrefill ||
                'Hello Cinecraft Media! I would like to get in touch and discuss an upcoming project with you.'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              padding: '14px 28px',
              backgroundColor: 'var(--swatch--brand)',
              color: '#ffffff',
              borderRadius: '9999px',
              fontFamily: 'var(--font-heading)',
              fontSize: '13px',
              fontWeight: 700,
              textDecoration: 'none',
              boxShadow: '0 10px 30px rgba(255, 81, 33, 0.35)',
              transition: 'transform 0.2s ease, background-color 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.05)';
              e.currentTarget.style.backgroundColor = '#ff603a';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.backgroundColor = 'var(--swatch--brand)';
            }}
          >
            <span>{f.calloutBtnText}</span>
          </a>
        </div>

        {/* Agency Info & Nav Columns */}
        <div
          className="footer-info-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '48px',
            marginBottom: '80px',
          }}
        >
          {/* Logo, Narrative & Prominent Social Icons */}
          <div className="footer-brand-col" style={{ gridColumn: 'span 2' }}>
            <CinecraftMediaLogo height={38} style={{ marginBottom: '18px' }} />
            <p
              style={{
                fontSize: '14px',
                color: 'var(--swatch--text-sub)',
                maxWidth: '380px',
                lineHeight: 1.6,
                marginBottom: '20px',
              }}
            >
              {f.tagline}
            </p>
            {/* Elevated Instagram & LinkedIn links so they sit comfortably higher above mobile controls */}
            {renderSocialLinks()}
          </div>

          {/* Quick Links */}
          <div>
            <div
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '13px',
                fontWeight: 700,
                color: 'var(--swatch--light)',
                textTransform: 'uppercase',
                letterSpacing: '0.8px',
                marginBottom: '16px',
              }}
            >
              Explore
            </div>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {f.quickLinks.map((item, i) => (
                <li key={item.id || i}>
                  <a
                    href={item.href}
                    onClick={(e) => {
                      const targetHref = (item.href || '').trim();
                      if (targetHref === '/about' || targetHref === '/about-us') {
                        e.preventDefault();
                        if (onNavigateSection) {
                          onNavigateSection('about-page');
                        } else {
                          window.history.pushState({}, '', '/about');
                          window.dispatchEvent(new PopStateEvent('popstate'));
                        }
                      } else if (targetHref.startsWith('#') && onNavigateSection) {
                        e.preventDefault();
                        onNavigateSection(targetHref.slice(1));
                      }
                    }}
                    style={{ fontSize: '14px', color: 'var(--swatch--text-sub)', textDecoration: 'none', transition: 'color 0.2s ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--swatch--brand)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--swatch--text-sub)')}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Details */}
          <div>
            <div
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '13px',
                fontWeight: 700,
                color: 'var(--swatch--brand)',
                textTransform: 'uppercase',
                letterSpacing: '0.8px',
                marginBottom: '16px',
              }}
            >
              {f.locationTitle}
            </div>
            <div style={{ fontSize: '14px', color: 'var(--swatch--light-o80)', lineHeight: 1.6, marginBottom: '12px' }}>
              {f.address}
            </div>
            <a
              href={`mailto:${f.contactEmail}`}
              style={{ fontSize: '14px', color: 'var(--swatch--text-sub)', textDecoration: 'none' }}
            >
              {f.contactEmail}
            </a>
          </div>

          {/* Newsletter Form */}
          <div>
            <div
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '13px',
                fontWeight: 700,
                color: 'var(--swatch--light)',
                textTransform: 'uppercase',
                letterSpacing: '0.8px',
                marginBottom: '16px',
              }}
            >
              Stay In Touch
            </div>
            {submitted ? (
              <div style={{ color: 'var(--swatch--brand)', fontSize: '13px' }}>Thank you! We’ll be in touch.</div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  required
                  style={{
                    flex: 1,
                    backgroundColor: 'var(--swatch--light-o10)',
                    border: '1px solid var(--swatch--dark-border)',
                    borderRadius: '9999px',
                    padding: '10px 18px',
                    color: 'var(--swatch--light)',
                    fontSize: '13px',
                    outline: 'none',
                  }}
                />
                <button
                  type="submit"
                  style={{
                    backgroundColor: 'var(--swatch--brand)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '9999px',
                    padding: '10px 18px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ArrowRightIcon size={14} />
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Bottom Bar: Copyright & Privacy */}
        <div
          className="footer-bottom-bar"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            paddingTop: '32px',
            borderTop: '1px solid var(--swatch--dark-border)',
            fontSize: '13px',
            color: 'var(--swatch--text-sub)',
          }}
        >
          <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
            <span>&copy; {new Date().getFullYear()}. {f.copyrightText}</span>
            <a href="#footer" style={{ color: 'inherit', textDecoration: 'none' }}>Privacy</a>
          </div>
        </div>
      </div>

      {/* Showreel Video Lightbox Modal */}
      {showVideoModal && (
        <div
          onClick={() => setShowVideoModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            backgroundColor: 'rgba(12, 10, 9, 0.92)',
            backdropFilter: 'blur(14px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '960px',
              backgroundColor: '#120f0d',
              borderRadius: '20px',
              overflow: 'hidden',
              border: '1px solid rgba(255, 81, 33, 0.35)',
              boxShadow: '0 32px 90px rgba(0, 0, 0, 0.8)',
            }}
          >
            <button
              type="button"
              onClick={() => setShowVideoModal(false)}
              aria-label="Close showreel video"
              style={{
                position: 'absolute',
                top: '14px',
                right: '14px',
                zIndex: 10,
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                backgroundColor: 'rgba(0, 0, 0, 0.72)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                color: '#ffffff',
                fontSize: '18px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              &times;
            </button>
            <video
              key={activeShowreelUrl}
              src={getAssetDisplayUrl(activeShowreelUrl)}
              poster={getAssetDisplayUrl(activeShowreelPoster)}
              controls
              autoPlay
              playsInline
              style={{
                width: '100%',
                maxHeight: '80vh',
                display: 'block',
                backgroundColor: '#000000',
              }}
            />
          </div>
        </div>
      )}

      {/*
        Bottom Left Hand-Drawn Squiggle Wave (Matching Images 2 & 3):
        Organic decorative curve anchored at the bottom-left corner
      */}
      <div
        style={{
          position: 'absolute',
          bottom: '-20px',
          left: '-40px',
          width: '380px',
          height: '240px',
          pointerEvents: 'none',
          zIndex: 1,
          opacity: 0.9,
        }}
      >
        <svg
          viewBox="0 0 400 240"
          fill="none"
          style={{ width: '100%', height: '100%', overflow: 'visible' }}
        >
          <path
            d="M -20,220 C 30,190 70,160 85,120 C 100,75 70,30 35,40 C 0,50 5,110 45,150 C 95,200 160,240 220,180 C 270,130 250,50 300,20 C 330,5 370,15 420,50"
            stroke="var(--swatch--brand)"
            strokeWidth="18"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .main-footer-section {
            padding: 64px 16px 104px !important;
          }
          .footer-callout-wrap {
            align-items: flex-start !important;
            text-align: left !important;
            margin-bottom: 52px !important;
            padding-bottom: 44px !important;
          }
          .footer-callout-thumb {
            margin-bottom: 24px !important;
          }
          .footer-callout-title {
            font-size: clamp(22px, 5.8vw, 32px) !important;
            letter-spacing: -0.6px !important;
            margin: 0 0 24px 0 !important;
            max-width: 100% !important;
          }
          .footer-info-grid {
            grid-template-columns: 1fr !important;
            gap: 32px !important;
            margin-bottom: 44px !important;
          }
          .footer-brand-col {
            grid-column: span 1 !important;
          }
          .footer-bottom-bar {
            flex-direction: column !important;
            align-items: flex-start !important;
            padding-top: 24px !important;
          }
        }
      `}</style>
    </footer>
  );
};
