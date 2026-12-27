import React from 'react';
import { CinecraftMediaLogo, ArrowRightIcon } from './Icons';
import { usePublicContent } from '../context/PublicContentContext';
import { getAssetDisplayUrl } from '../admin/api';

export const StudiosBanner: React.FC = () => {
  const { content } = usePublicContent();
  return (
    <section
      id="studios"
      className="studios-banner-section"
      style={{
        backgroundColor: 'var(--swatch--studios-bg, #171822)',
        padding: '120px 48px',
        position: 'relative',
        overflow: 'hidden',
        borderTop: '1px solid var(--swatch--studios-border, rgba(5, 93, 255, 0.2))',
        transition: 'background-color 0.3s ease, border-color 0.3s ease',
      }}
    >
      {/* Subtle Blue Ambient Glow */}
      <div
        style={{
          position: 'absolute',
          top: '-150px',
          right: '-100px',
          width: '500px',
          height: '500px',
          borderRadius: '50%',
          backgroundColor: 'rgba(5, 93, 255, 0.12)',
          filter: 'blur(100px)',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          maxWidth: '1440px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: '1fr minmax(320px, 520px)',
          gap: '80px',
          alignItems: 'center',
          position: 'relative',
          zIndex: 2,
        }}
        className="studios-grid"
      >
        <div className="studios-banner-content">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
            <CinecraftMediaLogo height={34} />
            <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: '2px' }}>
              <span
                style={{
                  fontFamily: 'var(--font-script)',
                  fontSize: '26px',
                  fontWeight: 400,
                  color: '#ff5121',
                  lineHeight: 1,
                  letterSpacing: '-0.5px',
                }}
              >
                Cine
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: '18px',
                  fontWeight: 700,
                  color: 'var(--swatch--studios-text, #ffffff)',
                  letterSpacing: '0.3px',
                  textTransform: 'lowercase',
                }}
              >
                craft
              </span>
            </span>
          </div>

          <h2
            className="studios-banner-title"
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: 'clamp(30px, 4.5vw, 54px)',
              fontWeight: 700,
              color: 'var(--swatch--studios-text, #ffffff)',
              lineHeight: 1.15,
              marginBottom: '20px',
              letterSpacing: '-1px',
            }}
          >
            {content.studios.title}
          </h2>

          <p
            style={{
              fontSize: '16px',
              lineHeight: 1.6,
              color: 'var(--swatch--studios-sub, rgba(255, 255, 255, 0.75))',
              marginBottom: '32px',
              maxWidth: '520px',
            }}
          >
            {content.studios.subtitle}
          </p>

          <a
            href={content.studios.ctaLink || '#footer'}
            target={content.studios.ctaLink?.startsWith('http') ? '_blank' : undefined}
            rel={content.studios.ctaLink?.startsWith('http') ? 'noopener noreferrer' : undefined}
            onClick={(e) => {
              const targetHref = content.studios.ctaLink || '#footer';
              if (targetHref.startsWith('#')) {
                e.preventDefault();
                document.getElementById(targetHref.slice(1))?.scrollIntoView({ behavior: 'smooth' });
              }
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '12px',
              backgroundColor: '#055dff',
              color: '#ffffff',
              padding: '14px 32px',
              borderRadius: '9999px',
              fontFamily: 'var(--font-heading)',
              fontSize: '14px',
              fontWeight: 700,
              letterSpacing: '0.5px',
              boxShadow: '0 8px 30px rgba(5, 93, 255, 0.4)',
              transition: 'all 0.25s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#2673ff';
              e.currentTarget.style.transform = 'translateY(-2px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#055dff';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            <span>{content.studios.ctaText || 'Get in Touch'}</span>
            <ArrowRightIcon size={18} />
          </a>
        </div>

        {/* Right Photo */}
        <div
          style={{
            borderRadius: '20px',
            overflow: 'hidden',
            boxShadow: '0 30px 70px rgba(0, 0, 0, 0.8)',
            border: '1px solid rgba(5, 93, 255, 0.25)',
          }}
        >
          <img
            className="studios-banner-photo"
            src={getAssetDisplayUrl(content.studios.image)}
            alt="CineCraft Media Commercial Project"
            style={{
              width: '100%',
              height: '460px',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .studios-banner-section {
            padding: 64px 16px !important;
          }
          .studios-grid {
            grid-template-columns: 1fr !important;
            gap: 24px !important;
            padding: 0 !important;
          }
          .studios-banner-content {
            text-align: left !important;
            align-items: flex-start !important;
          }
          .studios-banner-title {
            font-size: 26px !important;
            letter-spacing: -0.5px !important;
          }
          .studios-banner-photo {
            height: 300px !important;
          }
        }
      `}</style>
    </section>
  );
};
