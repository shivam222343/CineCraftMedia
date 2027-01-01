import React, { useState, useEffect } from 'react';
import { usePublicContent } from '../context/PublicContentContext';
import { getAssetDisplayUrl } from '../admin/api';

export const HeroSection: React.FC = () => {
  const { content } = usePublicContent();
  const slides = content.hero.slides;
  const [currentIdx, setCurrentIdx] = useState(0);

  // Clamp index if admin removes slides
  const safeIdx = slides.length > 0 ? currentIdx % slides.length : 0;

  // Auto cross-fade every 4.5 seconds
  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIdx((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [slides.length]);

  return (
    <section
      id="hero"
      style={{
        position: 'relative',
        width: '100%',
        height: '100vh',
        minHeight: '680px',
        maxHeight: '1080px',
        backgroundColor: 'var(--swatch--dark)',
        overflow: 'hidden',
        display: 'flex',
      }}
    >
      {/* Mobile-Only Ambient Background (hidden on desktop) */}
      <img
        src="/media/homebg.png"
        alt=""
        aria-hidden="true"
        className="hero-mobile-bg"
      />
      <div aria-hidden="true" className="hero-mobile-bg-scrim" />

      {/* 2-Column Split: Left Visual Card (50%), Right Content (50%) */}
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          position: 'relative',
        }}
        className="hero-layout"
      >
        {/* Left Column: Visual Photo Card with rounded corners */}
        <div
          style={{
            width: '48%',
            height: '100%',
            padding: '24px 16px 24px 24px',
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            alignItems: 'center',
          }}
          className="hero-visual-wrap"
        >
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              maxHeight: 'calc(100vh - 48px)',
              borderRadius: '16px',
              overflow: 'hidden',
              backgroundColor: 'var(--swatch--dark-card)',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.45)',
            }}
          >
            {slides.map((img, idx) => (
              <img
                key={img.id || idx}
                src={getAssetDisplayUrl(img.src)}
                alt={img.alt}
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  opacity: safeIdx === idx ? 1 : 0,
                  transform: safeIdx === idx ? 'scale(1)' : 'scale(1.04)',
                  transition: 'opacity 1s cubic-bezier(0.4, 0, 0.2, 1), transform 1.2s cubic-bezier(0.4, 0, 0.2, 1)',
                }}
              />
            ))}

            {/* Slide Indicator Dots at bottom of card */}
            <div
              style={{
                position: 'absolute',
                bottom: '20px',
                left: '50%',
                transform: 'translateX(-50%)',
                display: 'flex',
                gap: '8px',
                zIndex: 3,
                backgroundColor: 'rgba(0,0,0,0.4)',
                backdropFilter: 'blur(8px)',
                padding: '6px 14px',
                borderRadius: '20px',
              }}
            >
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentIdx(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  style={{
                    width: safeIdx === idx ? '20px' : '6px',
                    height: '6px',
                    borderRadius: '3px',
                    backgroundColor: safeIdx === idx ? 'var(--swatch--brand)' : 'rgba(255, 255, 255, 0.4)',
                    transition: 'all 0.3s ease',
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Centered Headlines (Screenshot 1) */}
        <div
          style={{
            width: '52%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '24px 48px 120px 24px',
            position: 'relative',
            zIndex: 2,
          }}
          className="hero-content-wrap"
        >
          <div
            className="hero-headlines"
            style={{
              textAlign: 'center',
              fontFamily: 'var(--font-heading)',
              textTransform: 'uppercase',
              color: 'var(--swatch--light)',
              lineHeight: 1.1,
              letterSpacing: '-1px',
            }}
          >
            <h1 style={{ fontSize: 'clamp(24px, 3.2vw, 44px)', fontWeight: 700, margin: 0 }}>
              {content.hero.line1}
            </h1>
            <div
              className="hero-script-word"
              style={{
                fontFamily: 'var(--font-script)',
                textTransform: 'none',
                color: 'var(--swatch--brand)',
                fontSize: 'clamp(34px, 4.4vw, 62px)',
                fontWeight: 400,
                lineHeight: 0.95,
                margin: '8px 0',
                display: 'inline-block',
                transform: 'rotate(-2deg)',
                textShadow: '0 0 35px rgba(255, 81, 33, 0.35)',
              }}
            >
              {content.hero.scriptWord}
            </div>
            <h1 style={{ fontSize: 'clamp(24px, 3.2vw, 44px)', fontWeight: 700, margin: 0 }}>
              {content.hero.line3}
            </h1>
          </div>
        </div>

        {/* Giant Bottom Brand Text — styled like the original LxL Creative layout */}
        <div
          style={{
            position: 'absolute',
            bottom: '1px',
            left: '30%',
            zIndex: 10,
            pointerEvents: 'none',
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'flex-start',
            whiteSpace: 'nowrap',
            gap: '10px',
          }}
          className="hero-bottom-logo"
        >
          {/* Cursive orange "Cine" — mirrors the hand-drawn orange "lxl" script, overlapping the image */}
          <span
            style={{
              fontFamily: 'var(--font-script)',
              fontSize: 'clamp(120px, 16vw, 240px)',
              fontWeight: 400,
              color: '#ff5121',
              lineHeight: 1,
              letterSpacing: '-2px',
              textShadow: '0 0 60px rgba(255, 81, 33, 0.45)',
              filter: 'drop-shadow(0 15px 35px rgba(0, 0, 0, 0.6))',
              display: 'inline-block',
              transform: 'translateY(8px)',
            }}
          >
            {content.hero.brandPrefix}
          </span>
          {/* Unbold cream "craft" — matched in optical size and on a single baseline */}
          <span
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: 'clamp(90px, 12vw, 185px)',
              fontWeight: 500,
              color: 'var(--swatch--light)',
              lineHeight: 1,
              letterSpacing: '-2px',
              textTransform: 'lowercase',
              filter: 'drop-shadow(0 15px 35px rgba(0, 0, 0, 0.6))',
              display: 'inline-block',
            }}
          >
            {content.hero.brandSuffix}
          </span>
        </div>
      </div>

      <style>{`
        .hero-mobile-bg,
        .hero-mobile-bg-scrim {
          display: none;
        }
        @media (max-width: 900px) {
          .hero-mobile-bg {
            display: block !important;
            position: absolute !important;
            top: 25vh !important;
            left: -12% !important;
            width: 125% !important;
            height: 75vh !important;
            object-fit: cover !important;
            object-position: left bottom !important;
            opacity: 0.78 !important;
            z-index: 0 !important;
            pointer-events: none !important;
          }
          .hero-mobile-bg-scrim {
            display: block !important;
            position: absolute !important;
            top: 41vh !important;
            left: 0 !important;
            width: 100% !important;
            height: 59vh !important;
            z-index: 0 !important;
            pointer-events: none !important;
            background: linear-gradient(
              to bottom,
              rgba(18, 15, 13, 0.92) 0%,
              rgba(18, 15, 13, 0.28) 28%,
              rgba(18, 15, 13, 0.18) 62%,
              rgba(18, 15, 13, 0.86) 100%
            ) !important;
          }
          [data-theme="light"] .hero-mobile-bg {
            opacity: 0.62 !important;
          }
          [data-theme="light"] .hero-mobile-bg-scrim {
            background: linear-gradient(
              to bottom,
              rgba(255, 255, 255, 0.92) 0%,
              rgba(255, 255, 255, 0.25) 28%,
              rgba(255, 255, 255, 0.42) 60%,
              rgba(255, 255, 255, 0.9) 100%
            ) !important;
          }
          [data-theme="light"] .hero-bottom-logo span:first-child {
            text-shadow:
              0 0 18px rgba(255, 255, 255, 0.98),
              0 0 36px rgba(255, 255, 255, 0.95),
              0 2px 10px rgba(255, 255, 255, 0.95) !important;
            filter: drop-shadow(0 0 14px rgba(255, 255, 255, 0.95)) !important;
          }
          [data-theme="light"] .hero-bottom-logo span:last-child {
            text-shadow:
              0 0 16px rgba(255, 255, 255, 0.98),
              0 0 34px rgba(255, 255, 255, 0.95),
              0 2px 8px rgba(255, 255, 255, 0.92) !important;
            filter: drop-shadow(0 0 12px rgba(255, 255, 255, 0.92)) !important;
          }
          :root:not([data-theme="light"]) .hero-bottom-logo span:first-child,
          [data-theme="dark"] .hero-bottom-logo span:first-child {
            text-shadow:
              0 0 22px rgba(10, 8, 7, 0.95),
              0 4px 18px rgba(0, 0, 0, 0.92),
              0 0 42px rgba(0, 0, 0, 0.78) !important;
            filter: drop-shadow(0 6px 18px rgba(0, 0, 0, 0.9)) !important;
          }
          :root:not([data-theme="light"]) .hero-bottom-logo span:last-child,
          [data-theme="dark"] .hero-bottom-logo span:last-child {
            text-shadow:
              0 0 20px rgba(10, 8, 7, 0.95),
              0 4px 16px rgba(0, 0, 0, 0.92),
              0 0 38px rgba(0, 0, 0, 0.78) !important;
            filter: drop-shadow(0 6px 16px rgba(0, 0, 0, 0.9)) !important;
          }
          .hero-layout {
            flex-direction: column !important;
            height: auto !important;
            min-height: 100vh !important;
          }
          .hero-visual-wrap {
            width: 100% !important;
            height: 48vh !important;
            min-height: 310px !important;
            padding: 72px 14px 10px !important; /* 10-15px mobile border side padding */
            z-index: 2 !important;
          }
          .hero-content-wrap {
            width: 100% !important;
            height: auto !important;
            padding: 16px 16px 185px !important;
            align-items: flex-start !important;
            justify-content: flex-start !important;
            z-index: 3 !important;
          }
          .hero-headlines {
            text-align: left !important;
          }
          .hero-headlines h1 {
            font-size: clamp(20px, 5.5vw, 28px) !important;
          }
          .hero-headlines .hero-script-word {
            font-size: clamp(28px, 7.5vw, 38px) !important;
          }
          .hero-bottom-logo {
            left: 0 !important;
            right: auto !important;
            transform: none !important;
            justify-content: flex-start !important;
            width: 100% !important;
            max-width: 100vw !important;
            bottom: 92px !important;
            padding: 0 16px !important;
            box-sizing: border-box !important;
          }
          .hero-bottom-logo span:first-child {
            font-size: clamp(64px, 18vw, 96px) !important;
            transform: translateY(4px) !important;
          }
          .hero-bottom-logo span:last-child {
            font-size: clamp(48px, 13.5vw, 72px) !important;
          }
        }
      `}</style>
    </section>
  );
};
