import React, { useEffect, useState } from 'react';
import { CinecraftMediaLogo, ArrowRightIcon } from './Icons';
import { usePublicContent } from '../context/PublicContentContext';
import { getAssetDisplayUrl } from '../admin/api';

interface AboutUsPageProps {
  onBackToHome: () => void;
  onExploreWork: () => void;
  onExploreServices: () => void;
  onGetInTouch: () => void;
}

export const AboutUsPage: React.FC<AboutUsPageProps> = ({
  onBackToHome,
  onExploreWork,
  onExploreServices,
  onGetInTouch,
}) => {
  const { content } = usePublicContent();
  const about = content.about;
  const services = content.services.items || [];
  const projects = content.work.projects || [];
  const [activeValueIdx, setActiveValueIdx] = useState(0);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  return (
    <div
      className="about-page-shell"
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--swatch--dark)',
        color: 'var(--swatch--light)',
        fontFamily: 'var(--font-body)',
        paddingTop: '110px',
      }}
    >
      {/* Hero Section */}
      <section style={{ maxWidth: '1380px', margin: '0 auto', padding: '24px 48px 72px' }} className="about-page-container">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px', marginBottom: '36px' }}>
          <button
            type="button"
            onClick={onBackToHome}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '9px 18px',
              borderRadius: '9999px',
              backgroundColor: 'var(--swatch--light-o10)',
              border: '1px solid var(--swatch--dark-border)',
              color: 'var(--swatch--light)',
              fontFamily: 'var(--font-heading)',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'border-color 0.2s ease, transform 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--swatch--brand)';
              e.currentTarget.style.transform = 'translateX(-2px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--swatch--dark-border)';
              e.currentTarget.style.transform = 'translateX(0)';
            }}
          >
            <span>←</span>
            <span>Back to Home</span>
          </button>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 14px',
              borderRadius: '9999px',
              border: '1px solid rgba(255, 81, 33, 0.35)',
              backgroundColor: 'rgba(255, 81, 33, 0.1)',
              color: 'var(--swatch--brand)',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.6px',
              textTransform: 'uppercase',
            }}
          >
            <span>360° Creative Media &amp; Production</span>
          </div>
        </div>

        <div
          className="about-hero-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: '1.08fr 0.92fr',
            gap: '56px',
            alignItems: 'center',
          }}
        >
          <div>
            <div
              style={{
                fontFamily: 'var(--font-script)',
                fontSize: 'clamp(30px, 4vw, 44px)',
                color: 'var(--swatch--brand)',
                marginBottom: '8px',
                lineHeight: 1.05,
              }}
            >
              {about.eyebrow || 'About Us'}
            </div>
            <h1
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 'clamp(36px, 5vw, 68px)',
                fontWeight: 700,
                lineHeight: 1.06,
                letterSpacing: '-1.5px',
                margin: '0 0 22px',
                color: 'var(--swatch--light)',
              }}
            >
              {about.title}
            </h1>
            <p
              style={{
                fontSize: '17px',
                lineHeight: 1.7,
                color: 'var(--swatch--light-o80)',
                marginBottom: '32px',
                maxWidth: '580px',
              }}
            >
              {about.description}
            </p>

            {/* Quick Agency Metrics */}
            <div
              className="about-stats-row"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: '16px',
                marginBottom: '34px',
              }}
            >
              <div
                style={{
                  padding: '18px 20px',
                  borderRadius: '16px',
                  backgroundColor: 'var(--swatch--card-bg)',
                  border: '1px solid var(--swatch--dark-border)',
                }}
              >
                <div style={{ fontFamily: 'var(--font-heading)', fontSize: '26px', fontWeight: 700, color: 'var(--swatch--brand)' }}>
                  {services.length}+
                </div>
                <div style={{ fontSize: '12px', color: 'var(--swatch--text-sub)', marginTop: '4px' }}>
                  Production Disciplines
                </div>
              </div>
              <div
                style={{
                  padding: '18px 20px',
                  borderRadius: '16px',
                  backgroundColor: 'var(--swatch--card-bg)',
                  border: '1px solid var(--swatch--dark-border)',
                }}
              >
                <div style={{ fontFamily: 'var(--font-heading)', fontSize: '26px', fontWeight: 700, color: 'var(--swatch--brand)' }}>
                  {projects.length}+
                </div>
                <div style={{ fontSize: '12px', color: 'var(--swatch--text-sub)', marginTop: '4px' }}>
                  Flagship Campaigns
                </div>
              </div>
              <div
                style={{
                  padding: '18px 20px',
                  borderRadius: '16px',
                  backgroundColor: 'var(--swatch--card-bg)',
                  border: '1px solid var(--swatch--dark-border)',
                }}
              >
                <div style={{ fontFamily: 'var(--font-heading)', fontSize: '26px', fontWeight: 700, color: '#055dff' }}>
                  360°
                </div>
                <div style={{ fontSize: '12px', color: 'var(--swatch--text-sub)', marginTop: '4px' }}>
                  End-to-End Delivery
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              <button
                type="button"
                onClick={onExploreWork}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '14px 28px',
                  borderRadius: '9999px',
                  backgroundColor: 'var(--swatch--brand)',
                  color: '#ffffff',
                  border: 'none',
                  fontFamily: 'var(--font-heading)',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 10px 28px rgba(255, 81, 33, 0.35)',
                }}
              >
                <span>Explore Our Work</span>
                <ArrowRightIcon size={16} />
              </button>
              <button
                type="button"
                onClick={onExploreServices}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '14px 24px',
                  borderRadius: '9999px',
                  backgroundColor: 'var(--swatch--light-o10)',
                  color: 'var(--swatch--light)',
                  border: '1px solid var(--swatch--dark-border)',
                  fontFamily: 'var(--font-heading)',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <span>Our Services</span>
              </button>
            </div>
          </div>

          {/* Right Team Spotlight Card */}
          <div style={{ position: 'relative' }}>
            <div
              style={{
                borderRadius: '22px',
                overflow: 'hidden',
                border: '1px solid var(--swatch--dark-border)',
                boxShadow: '0 28px 80px rgba(0, 0, 0, 0.5)',
                position: 'relative',
              }}
            >
              <img
                src={getAssetDisplayUrl(about.teamImage)}
                alt="CineCraft Media Creative Crew"
                style={{
                  width: '100%',
                  height: '520px',
                  objectFit: 'cover',
                  display: 'block',
                }}
              />
              <div
                className="about-page-overlay-card"
                style={{
                  position: 'absolute',
                  bottom: '22px',
                  left: '22px',
                  right: '22px',
                  padding: '20px 22px',
                  borderRadius: '14px',
                  backdropFilter: 'blur(16px)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-heading)',
                      fontSize: '14px',
                      fontWeight: 700,
                      color: 'var(--swatch--brand)',
                      letterSpacing: '0.5px',
                    }}
                  >
                    {about.badgeTitle}
                  </span>
                  <CinecraftMediaLogo height={24} />
                </div>
                <p className="about-page-overlay-desc" style={{ margin: 0, fontSize: '13px', lineHeight: 1.55 }}>
                  {about.badgeDescription}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Ethos & Pillars Section */}
      <section
        style={{
          borderTop: '1px solid var(--swatch--light-o10)',
          padding: '80px 48px',
        }}
        className="about-page-container"
      >
        <div style={{ maxWidth: '1380px', margin: '0 auto' }}>
          <div style={{ marginBottom: '42px', maxWidth: '680px' }}>
            <div style={{ fontFamily: 'var(--font-script)', fontSize: '30px', color: 'var(--swatch--brand)', marginBottom: '6px' }}>
              Our Ethos
            </div>
            <h2
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 'clamp(28px, 3.6vw, 44px)',
                fontWeight: 700,
                lineHeight: 1.15,
                margin: 0,
                color: 'var(--swatch--light)',
              }}
            >
              Built for directors, brands, and live spectacles that refuse ordinary.
            </h2>
          </div>

          <div
            className="about-pillars-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '20px',
            }}
          >
            {(about.values || []).map((val, idx) => {
              const isSelected = activeValueIdx === idx;
              return (
                <div
                  key={val.id || idx}
                  onClick={() => setActiveValueIdx(idx)}
                  style={{
                    padding: '28px',
                    borderRadius: '18px',
                    cursor: 'pointer',
                    backgroundColor: isSelected ? 'var(--swatch--light-o10)' : 'var(--swatch--card-bg)',
                    border: isSelected ? '1px solid var(--swatch--brand)' : '1px solid var(--swatch--dark-border)',
                    transition: 'all 0.25s ease',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span
                      style={{
                        fontFamily: 'var(--font-heading)',
                        fontSize: '12px',
                        fontWeight: 700,
                        color: 'var(--swatch--brand)',
                      }}
                    >
                      0{idx + 1}
                    </span>
                    <span style={{ fontSize: '11.5px', color: 'var(--swatch--text-sub)' }}>{val.subtitle}</span>
                  </div>
                  <h3
                    style={{
                      fontFamily: 'var(--font-heading)',
                      fontSize: '21px',
                      fontWeight: 700,
                      margin: 0,
                      color: isSelected ? 'var(--swatch--brand)' : 'var(--swatch--light)',
                    }}
                  >
                    {val.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.65, color: 'var(--swatch--light-o80)' }}>
                    {val.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Craftsmanship & Capabilities Strip */}
      {Array.isArray(about.bulletPoints) && about.bulletPoints.length > 0 && (
        <section
          style={{
            borderTop: '1px solid var(--swatch--light-o10)',
            padding: '72px 48px 96px',
          }}
          className="about-page-container"
        >
          <div style={{ maxWidth: '1380px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '20px', marginBottom: '36px' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-script)', fontSize: '28px', color: '#055dff', marginBottom: '4px' }}>
                  Technical Craft
                </div>
                <h2
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: 'clamp(24px, 3vw, 38px)',
                    fontWeight: 700,
                    margin: 0,
                    color: 'var(--swatch--light)',
                  }}
                >
                  Studio Capabilities &amp; Production Workflow
                </h2>
              </div>
              <button
                type="button"
                onClick={onGetInTouch}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '13px 26px',
                  borderRadius: '9999px',
                  backgroundColor: '#055dff',
                  color: '#ffffff',
                  border: 'none',
                  fontFamily: 'var(--font-heading)',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 8px 24px rgba(5, 93, 255, 0.35)',
                }}
              >
                <span>Start a Project With Us</span>
                <ArrowRightIcon size={16} />
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '20px',
              }}
            >
              {about.bulletPoints.map((bp, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '26px',
                    borderRadius: '18px',
                    backgroundColor: 'var(--swatch--card-bg)',
                    border: '1px solid var(--swatch--dark-border)',
                  }}
                >
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '10px',
                      backgroundColor: idx % 2 === 0 ? 'rgba(255, 81, 33, 0.14)' : 'rgba(5, 93, 255, 0.14)',
                      color: idx % 2 === 0 ? '#ff5121' : '#055dff',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: 'var(--font-heading)',
                      fontWeight: 700,
                      fontSize: '14px',
                      marginBottom: '14px',
                    }}
                  >
                    0{idx + 1}
                  </div>
                  <h3
                    style={{
                      fontFamily: 'var(--font-heading)',
                      fontSize: '18px',
                      fontWeight: 700,
                      margin: '0 0 8px',
                      color: 'var(--swatch--light)',
                    }}
                  >
                    {bp.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.6, color: 'var(--swatch--text-sub)' }}>
                    {bp.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <style>{`
        .about-page-overlay-card,
        [data-theme="dark"] .about-page-overlay-card {
          background-color: rgba(22, 17, 15, 0.88);
          border: 1px solid rgba(252, 242, 189, 0.16);
        }
        .about-page-overlay-desc,
        [data-theme="dark"] .about-page-overlay-desc {
          color: #fcf2bd;
        }
        [data-theme="light"] .about-page-overlay-card {
          background-color: rgba(255, 255, 255, 0.94);
          border: 1px solid rgba(30, 24, 20, 0.12);
          box-shadow: 0 12px 30px rgba(0, 0, 0, 0.08);
        }
        [data-theme="light"] .about-page-overlay-desc {
          color: #1c1815;
        }
        @media (max-width: 900px) {
          .about-page-shell {
            padding-top: 84px !important;
          }
          .about-page-container {
            padding: 20px 16px 48px !important;
          }
          .about-hero-grid {
            grid-template-columns: 1fr !important;
            gap: 28px !important;
          }
          .about-stats-row {
            grid-template-columns: 1fr 1fr !important;
          }
          .about-page-overlay-card {
            left: 12px !important;
            right: 12px !important;
            bottom: 12px !important;
            padding: 14px !important;
          }
        }
      `}</style>
    </div>
  );
};
