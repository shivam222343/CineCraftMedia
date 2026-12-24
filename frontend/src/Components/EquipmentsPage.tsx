import React, { useState } from 'react';
import { CinecraftMediaLogo, ArrowRightIcon } from './Icons';
import { usePublicContent } from '../context/PublicContentContext';
import { getAssetDisplayUrl } from '../admin/api';

interface EquipmentsPageProps {
  onBackToHome: () => void;
}

export const EquipmentsPage: React.FC<EquipmentsPageProps> = ({ onBackToHome }) => {
  const { content } = usePublicContent();
  const EQUIPMENTS_DATA = content.equipments.items;
  const CATEGORIES = content.equipments.categories;
  const [activeCategory, setActiveCategory] = useState('All');

  const safeCat = CATEGORIES.includes(activeCategory) ? activeCategory : 'All';
  const filteredEquipments =
    safeCat === 'All'
      ? EQUIPMENTS_DATA
      : EQUIPMENTS_DATA.filter((item) => item.category === safeCat);

  const openWhatsApp = (msg: string) => {
    const phone = content.equipments.whatsappNumber || '919370466245';
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div style={{ backgroundColor: 'var(--swatch--dark)', color: 'var(--swatch--light)', minHeight: '100vh', transition: 'background-color 0.3s ease, color 0.3s ease' }}>
      {/* Top Floating Navigation Header */}
      <header
        className="equipments-header"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          backgroundColor: 'var(--swatch--dark-o80)',
          backdropFilter: 'blur(16px)',
          borderBottom: '1px solid var(--swatch--light-o10)',
          padding: '18px 48px',
        }}
      >
        <div
          style={{
            maxWidth: '1440px',
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          {/* Brand Logo & Name */}
          <div
            onClick={onBackToHome}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '12px',
              cursor: 'pointer',
            }}
          >
            <CinecraftMediaLogo height={32} />
            <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: '2px' }}>
              <span
                style={{
                  fontFamily: 'var(--font-script)',
                  fontSize: '24px',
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
                  fontSize: '17px',
                  fontWeight: 700,
                  color: 'var(--swatch--light)',
                  letterSpacing: '0.3px',
                  textTransform: 'lowercase',
                }}
              >
                craft
              </span>
            </span>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button
              onClick={onBackToHome}
              style={{
                backgroundColor: 'transparent',
                color: 'var(--swatch--light)',
                border: '1px solid var(--swatch--dark-border)',
                borderRadius: '9999px',
                padding: '10px 22px',
                fontFamily: 'var(--font-heading)',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--swatch--light-o10)';
                e.currentTarget.style.borderColor = 'var(--swatch--light)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
                e.currentTarget.style.borderColor = 'var(--swatch--dark-border)';
              }}
            >
              <span>← Back to Home</span>
            </button>

            <button
              onClick={() =>
                openWhatsApp(
                  'Hello Cinecraft Media! I would like to inquire about your production equipment rental and packages.'
                )
              }
              style={{
                backgroundColor: '#0d9488',
                color: '#ffffff',
                border: 'none',
                borderRadius: '9999px',
                padding: '10px 24px',
                fontFamily: 'var(--font-heading)',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 8px 24px rgba(13, 148, 136, 0.35)',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#14b8a6';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#0d9488';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <span>Inquire Gear</span>
              <span style={{ fontSize: '15px' }}>↗</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Hero Banner */}
      <section
        className="equipments-hero"
        style={{
          padding: '80px 48px 40px',
          maxWidth: '1440px',
          margin: '0 auto',
        }}
      >
        <div style={{ maxWidth: '860px' }}>
          <div
            style={{
              fontFamily: 'var(--font-script)',
              fontSize: '34px',
              color: '#0d9488',
              marginBottom: '6px',
              display: 'inline-block',
              transform: 'rotate(-2deg)',
            }}
          >
            {content.equipments.eyebrow}
          </div>
          <h1
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: 'clamp(36px, 5.5vw, 68px)',
              fontWeight: 700,
              color: 'var(--swatch--light)',
              lineHeight: 1.05,
              letterSpacing: '-1.5px',
              textTransform: 'uppercase',
              marginBottom: '20px',
            }}
          >
            {content.equipments.title}
          </h1>
          <p
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: '17px',
              lineHeight: 1.65,
              color: 'var(--swatch--text-sub)',
              maxWidth: '680px',
            }}
          >
            {content.equipments.subtitle}
          </p>
        </div>

        {/* Category Filter Pills */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '10px',
            marginTop: '44px',
            paddingBottom: '20px',
            borderBottom: '1px solid var(--swatch--dark-border)',
          }}
        >
          {CATEGORIES.map((cat) => {
            const isSelected = safeCat === cat;
            return (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                style={{
                  padding: '10px 22px',
                  borderRadius: '9999px',
                  border: isSelected
                    ? '1px solid #0d9488'
                    : '1px solid var(--swatch--dark-border)',
                  backgroundColor: isSelected
                    ? 'rgba(13, 148, 136, 0.18)'
                    : 'var(--swatch--light-o10)',
                  color: isSelected ? '#0d9488' : 'var(--swatch--text-sub)',
                  fontFamily: 'var(--font-heading)',
                  fontSize: '13px',
                  fontWeight: 700,
                  letterSpacing: '0.4px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.backgroundColor = 'rgba(13, 148, 136, 0.12)';
                    e.currentTarget.style.color = '#0d9488';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.backgroundColor = 'var(--swatch--light-o10)';
                    e.currentTarget.style.color = 'var(--swatch--text-sub)';
                  }
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      {/* Equipment Cards Grid */}
      <section
        className="equipments-section"
        style={{
          padding: '20px 48px 100px',
          maxWidth: '1440px',
          margin: '0 auto',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))',
            gap: '32px',
          }}
          className="equipments-grid"
        >
          {filteredEquipments.map((item) => (
            <div
              key={item.id}
              style={{
                backgroundColor: 'var(--swatch--dark-card)',
                border: '1px solid var(--swatch--light-o10)',
                borderRadius: '20px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                transition: 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.3s ease, border-color 0.3s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-6px)';
                e.currentTarget.style.boxShadow =
                  '0 24px 60px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(13, 148, 136, 0.3)';
                e.currentTarget.style.borderColor = 'rgba(13, 148, 136, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
                e.currentTarget.style.borderColor = 'var(--swatch--light-o10)';
              }}
            >
              {/* Image Preview with Badge Overlay */}
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '240px',
                  backgroundColor: '#0f0c0a',
                  overflow: 'hidden',
                }}
              >
                <img
                  src={getAssetDisplayUrl(item.image)}
                  alt={item.title}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: 'block',
                    transition: 'transform 0.4s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.05)')}
                  onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background:
                      'linear-gradient(to top, rgba(29, 23, 21, 0.9) 0%, transparent 60%)',
                    pointerEvents: 'none',
                  }}
                />
                <span
                  style={{
                    position: 'absolute',
                    top: '16px',
                    left: '16px',
                    backgroundColor: 'rgba(13, 148, 136, 0.88)',
                    backdropFilter: 'blur(8px)',
                    color: '#ffffff',
                    fontFamily: 'var(--font-heading)',
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '0.6px',
                    textTransform: 'uppercase',
                    padding: '5px 12px',
                    borderRadius: '9999px',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
                  }}
                >
                  {item.badge}
                </span>
              </div>

              {/* Card Content */}
              <div
                style={{
                  padding: '24px 26px',
                  display: 'flex',
                  flexDirection: 'column',
                  flex: 1,
                }}
              >
                <div
                  style={{
                    fontSize: '12px',
                    fontWeight: 600,
                    color: '#0d9488',
                    textTransform: 'uppercase',
                    letterSpacing: '0.8px',
                    fontFamily: 'var(--font-heading)',
                    marginBottom: '6px',
                  }}
                >
                  {item.categoryLabel}
                </div>

                <h3
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: '19px',
                    fontWeight: 700,
                    color: 'var(--swatch--light)',
                    letterSpacing: '0.3px',
                    textTransform: 'uppercase',
                    lineHeight: 1.25,
                    marginBottom: '12px',
                  }}
                >
                  {item.title}
                </h3>

                <p
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: '13.5px',
                    lineHeight: 1.6,
                    color: 'var(--swatch--text-sub)',
                    marginBottom: '20px',
                    flex: 1,
                  }}
                >
                  {item.description}
                </p>

                {/* Specs Pills List */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '6px',
                    marginBottom: '24px',
                  }}
                >
                  {item.specs.map((sp, idx) => (
                    <span
                      key={idx}
                      style={{
                        fontSize: '11px',
                        backgroundColor: 'var(--swatch--light-o10)',
                        border: '1px solid var(--swatch--dark-border)',
                        color: 'var(--swatch--text-sub)',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontFamily: 'var(--font-body)',
                      }}
                    >
                      {sp}
                    </span>
                  ))}
                </div>

                {/* Inquire on WhatsApp CTA */}
                <button
                  onClick={() => openWhatsApp(item.whatsappMessage)}
                  style={{
                    width: '100%',
                    padding: '13px 20px',
                    backgroundColor: 'rgba(37, 211, 102, 0.14)',
                    color: '#25D366',
                    border: '1px solid rgba(37, 211, 102, 0.4)',
                    borderRadius: '9999px',
                    fontFamily: 'var(--font-heading)',
                    fontSize: '13px',
                    fontWeight: 700,
                    letterSpacing: '0.4px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#25D366';
                    e.currentTarget.style.color = '#ffffff';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(37, 211, 102, 0.14)';
                    e.currentTarget.style.color = '#25D366';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <span>Inquire Gear on WhatsApp</span>
                  <span style={{ fontSize: '15px' }}>↗</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom Production Consultation Banner */}
      <section
        className="equipments-consult-banner"
        style={{
          padding: '80px 48px',
          transition: 'background-color 0.3s ease, border-color 0.3s ease',
        }}
      >
        <div
          style={{
            maxWidth: '1000px',
            margin: '0 auto',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontFamily: 'var(--font-script)',
              fontSize: '32px',
              color: 'var(--swatch--brand)',
              marginBottom: '6px',
            }}
          >
            {content.equipments.bannerEyebrow}
          </div>
          <h2
            className="equipments-consult-title"
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: 'clamp(28px, 4vw, 48px)',
              fontWeight: 700,
              lineHeight: 1.15,
              marginBottom: '18px',
            }}
          >
            {content.equipments.bannerTitle}
          </h2>
          <p
            className="equipments-consult-desc"
            style={{
              fontSize: '15px',
              maxWidth: '600px',
              margin: '0 auto 32px',
              lineHeight: 1.6,
            }}
          >
            {content.equipments.bannerDescription}
          </p>

          <button
            onClick={() =>
              openWhatsApp(
                'Hello Cinecraft Media! We would like to discuss a custom equipment package and crew rental for an upcoming shoot.'
              )
            }
            style={{
              padding: '16px 36px',
              backgroundColor: '#0d9488',
              color: '#ffffff',
              border: 'none',
              borderRadius: '9999px',
              fontFamily: 'var(--font-heading)',
              fontSize: '14px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              boxShadow: '0 10px 30px rgba(13, 148, 136, 0.4)',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#14b8a6';
              e.currentTarget.style.transform = 'scale(1.04)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#0d9488';
              e.currentTarget.style.transform = 'scale(1)';
            }}
          >
            <span>{content.equipments.bannerCtaText}</span>
            <ArrowRightIcon size={16} />
          </button>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer
        className="equipments-footer"
        style={{
          padding: '28px 48px',
          borderTop: '1px solid var(--swatch--dark-border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          maxWidth: '1440px',
          margin: '0 auto',
          fontSize: '13px',
          color: 'var(--swatch--text-sub)',
        }}
      >
        <div>&copy; {new Date().getFullYear()} Cinecraft Media. All rights reserved.</div>
        <div onClick={onBackToHome} style={{ cursor: 'pointer', color: 'var(--swatch--light)', fontWeight: 600 }}>
          ← Return to Cinecraft Home
        </div>
      </footer>

      <style>{`
        .equipments-consult-banner,
        [data-theme="dark"] .equipments-consult-banner {
          background-color: var(--swatch--dark-surface, #2b2320);
          border-top: 1px solid var(--swatch--dark-border, rgba(252, 242, 189, 0.12));
        }
        .equipments-consult-title,
        [data-theme="dark"] .equipments-consult-title {
          color: var(--swatch--light, #fcf2bd) !important;
        }
        .equipments-consult-desc,
        [data-theme="dark"] .equipments-consult-desc {
          color: var(--swatch--text-sub, rgba(252, 242, 189, 0.72)) !important;
        }

        [data-theme="light"] .equipments-consult-banner {
          background-color: #f3efe6 !important;
          border-top: 1px solid rgba(30, 24, 20, 0.12) !important;
        }
        [data-theme="light"] .equipments-consult-title {
          color: #1c1815 !important;
        }
        [data-theme="light"] .equipments-consult-desc {
          color: #38312c !important;
        }

        @media (max-width: 800px) {
          .equipments-header {
            padding: 14px 14px !important; /* 10-15px mobile border side padding */
          }
          .equipments-hero {
            padding: 50px 14px 24px !important; /* 10-15px padding */
          }
          .equipments-section {
            padding: 10px 14px 60px !important; /* 10-15px padding */
          }
          .equipments-footer {
            padding: 20px 14px !important; /* 10-15px padding */
            flex-direction: column !important;
            gap: 12px !important;
          }
          .equipments-grid {
            grid-template-columns: 1fr !important;
            gap: 20px !important;
          }
        }
      `}</style>
    </div>
  );
};

