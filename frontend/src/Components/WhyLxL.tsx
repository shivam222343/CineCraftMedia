import React, { useState } from 'react';
import { usePublicContent } from '../context/PublicContentContext';
import { getAssetDisplayUrl } from '../admin/api';

interface WhyLxLProps {
  onOpenAboutPage?: () => void;
}

export const WhyLxL: React.FC<WhyLxLProps> = ({ onOpenAboutPage }) => {
  const { content } = usePublicContent();
  const VALUES = content.about.values;
  const [activeTab, setActiveTab] = useState(0);

  return (
    <section
      id="why-lxl"
      className="why-lxl-section"
      style={{
        backgroundColor: 'var(--swatch--dark)',
        padding: '120px 48px',
        position: 'relative',
        borderTop: '1px solid var(--swatch--light-o10)',
      }}
    >
      <span id="about-us" style={{ position: 'absolute', top: '-40px', left: 0 }} aria-hidden="true" />
      <div
        style={{
          maxWidth: '1440px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'minmax(320px, 540px) 1fr',
          gap: '80px',
          alignItems: 'center',
        }}
        className="why-lxl-grid"
      >
        {/* Left Interactive Accordion */}
        <div>
          <div
            className="why-eyebrow"
            style={{
              fontFamily: 'var(--font-script)',
              fontSize: '32px',
              color: 'var(--swatch--brand)',
              marginBottom: '4px',
            }}
          >
            {content.about.eyebrow}
          </div>
          <h2
            className="why-title"
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: 'clamp(34px, 4.5vw, 56px)',
              fontWeight: 700,
              color: 'var(--swatch--light)',
              lineHeight: 1.1,
              letterSpacing: '-1px',
              marginBottom: '20px',
            }}
          >
            {content.about.title}
          </h2>
          <p
            style={{
              fontSize: '16px',
              lineHeight: 1.6,
              color: 'var(--swatch--light-o60)',
              marginBottom: '40px',
              maxWidth: '480px',
            }}
          >
            {content.about.description}
          </p>

          {/* Accordion Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {VALUES.map((val, idx) => {
              const isActive = activeTab === idx;
              return (
                <div
                  key={val.id}
                  onClick={() => setActiveTab(idx)}
                  style={{
                    backgroundColor: isActive ? 'var(--swatch--light-o10)' : 'var(--swatch--card-bg)',
                    border: isActive
                      ? '1px solid var(--swatch--brand)'
                      : '1px solid var(--swatch--dark-border)',
                    borderRadius: '16px',
                    padding: '24px 28px',
                    cursor: 'pointer',
                    transition: 'all 0.25s ease',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <h3
                      style={{
                        fontFamily: 'var(--font-heading)',
                        fontSize: '20px',
                        fontWeight: 700,
                        color: isActive ? 'var(--swatch--brand)' : 'var(--swatch--light)',
                      }}
                    >
                      {val.title}
                    </h3>
                    <span
                      style={{
                        color: isActive ? 'var(--swatch--brand)' : 'var(--swatch--light-o40)',
                        fontSize: '22px',
                        transform: isActive ? 'rotate(45deg)' : 'none',
                        transition: 'transform 0.2s ease',
                      }}
                    >
                      +
                    </span>
                  </div>

                  {isActive && (
                    <div style={{ marginTop: '14px', animation: 'fadeIn 0.2s ease-out' }}>
                      <div
                        style={{
                          fontSize: '13px',
                          fontWeight: 600,
                          color: 'var(--swatch--light)',
                          marginBottom: '6px',
                        }}
                      >
                        {val.subtitle}
                      </div>
                      <p
                        style={{
                          fontSize: '14px',
                          lineHeight: 1.6,
                          color: 'var(--swatch--light-o80)',
                        }}
                      >
                        {val.description}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {onOpenAboutPage && (
            <div style={{ marginTop: '28px' }}>
              <button
                type="button"
                onClick={onOpenAboutPage}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '13px 26px',
                  borderRadius: '9999px',
                  backgroundColor: 'var(--swatch--brand, #ff5121)',
                  color: '#ffffff',
                  border: 'none',
                  fontFamily: 'var(--font-heading)',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 10px 26px rgba(255, 81, 33, 0.35)',
                  transition: 'transform 0.2s ease, opacity 0.2s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
                onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
              >
                <span>Explore Full About Us Page</span>
                <span style={{ fontSize: '15px' }}>→</span>
              </button>
            </div>
          )}
        </div>

        {/* Right Photo Presentation Card */}
        <div style={{ position: 'relative' }}>
          <div
            style={{
              position: 'relative',
              borderRadius: '20px',
              overflow: 'hidden',
              boxShadow: '0 30px 80px rgba(0, 0, 0, 0.7)',
              border: '1px solid rgba(252, 242, 189, 0.1)',
            }}
          >
            <img
              src={getAssetDisplayUrl(content.about.teamImage)}
              alt="Cinecraft Media Team"
              style={{
                width: '100%',
                height: '560px',
                objectFit: 'cover',
                display: 'block',
              }}
            />

            {/* Subtle Overlay Badge */}
            <div
              className="why-team-overlay-card"
              style={{
                position: 'absolute',
                bottom: '24px',
                left: '24px',
                right: '24px',
                padding: '20px',
                backdropFilter: 'blur(16px)',
                borderRadius: '12px',
                boxShadow: '0 12px 30px rgba(0, 0, 0, 0.25)',
                transition: 'background-color 0.3s ease, border-color 0.3s ease, color 0.3s ease',
              }}
            >
              <div
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: '14px',
                  fontWeight: 700,
                  color: 'var(--swatch--brand)',
                  letterSpacing: '0.5px',
                  marginBottom: '4px',
                }}
              >
                {content.about.badgeTitle}
              </div>
              <div
                className="why-team-overlay-desc"
                style={{ fontSize: '13px', lineHeight: 1.5, opacity: 0.95 }}
              >
                {content.about.badgeDescription}
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .why-team-overlay-card,
        [data-theme="dark"] .why-team-overlay-card {
          background-color: rgba(22, 17, 15, 0.88);
          border: 1px solid rgba(252, 242, 189, 0.15);
        }
        .why-team-overlay-desc,
        [data-theme="dark"] .why-team-overlay-desc {
          color: #fcf2bd;
        }

        [data-theme="light"] .why-team-overlay-card {
          background-color: rgba(255, 255, 255, 0.92);
          border: 1px solid rgba(30, 24, 20, 0.12);
          box-shadow: 0 12px 30px rgba(0, 0, 0, 0.08);
        }
        [data-theme="light"] .why-team-overlay-desc {
          color: #1c1815;
        }
        @media (max-width: 900px) {
          .why-lxl-section {
            padding: 64px 16px !important;
          }
          .why-lxl-grid {
            grid-template-columns: 1fr !important;
            gap: 24px !important;
            padding: 0 !important;
            text-align: left !important;
          }
          .why-eyebrow {
            font-size: 26px !important;
          }
          .why-title {
            font-size: 28px !important;
          }
        }
      `}</style>
    </section>
  );
};
