import React, { useState } from 'react';
import { CinecraftMediaLogo, ArrowRightIcon } from './Icons';
import { usePublicContent } from '../context/PublicContentContext';
import { getAssetDisplayUrl } from '../admin/api';

export const Footer: React.FC = () => {
  const { content } = usePublicContent();
  const f = content.footer;
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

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
          {/* Production Camera Crew Thumbnail with Play Overlay */}
          <div
            style={{
              position: 'relative',
              width: '180px',
              height: '110px',
              borderRadius: '16px',
              overflow: 'hidden',
              marginBottom: '36px',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.3)',
              border: '1px solid var(--swatch--dark-border)',
            }}
          >
            <img
              src={getAssetDisplayUrl(f.calloutThumbnail)}
              alt="Cinecraft Media Production Crew"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
            {/* Play Button Indicator */}
            <div
              style={{
                position: 'absolute',
                bottom: '10px',
                right: '10px',
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                backgroundColor: 'var(--swatch--brand)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                boxShadow: '0 2px 8px rgba(0,0,0,0.5)',
              }}
            >
              <span style={{ fontSize: '10px', marginLeft: '2px' }}>▶</span>
            </div>
          </div>

          {/* Big Statement Headline */}
          <h2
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
            <span style={{ fontSize: '15px' }}>→</span>
          </a>
        </div>

        {/* Agency Info & Nav Columns */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '48px',
            marginBottom: '80px',
          }}
        >
          {/* Logo & Narrative */}
          <div style={{ gridColumn: 'span 2' }}>
            <CinecraftMediaLogo height={38} style={{ marginBottom: '18px' }} />
            <p
              style={{
                fontSize: '14px',
                color: 'var(--swatch--text-sub)',
                maxWidth: '380px',
                lineHeight: 1.6,
              }}
            >
              {f.tagline}
            </p>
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

        {/* Bottom Bar: Copyright on left, Social Icons on right (Images 2 & 3) */}
        <div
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
            <a href="#" style={{ color: 'inherit', textDecoration: 'none' }}>Privacy</a>
          </div>

          {/* Social Links (Dynamic CMS) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            {f.socialLinks.map((soc, idx) => {
              const plat = (soc.platform || '').toLowerCase();
              return (
                <a
                  key={soc.id || idx}
                  href={soc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={soc.platform}
                  style={{ color: 'var(--swatch--text-sub)', textDecoration: 'none', display: 'flex', alignItems: 'center', fontSize: '12.5px', fontWeight: 600, transition: 'color 0.2s ease' }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--swatch--brand)')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--swatch--text-sub)')}
                >
                  {plat.includes('insta') ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                    </svg>
                  ) : plat.includes('linked') ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path>
                      <rect x="2" y="9" width="4" height="12"></rect>
                      <circle cx="4" cy="4" r="2"></circle>
                    </svg>
                  ) : (
                    <span>{soc.platform}</span>
                  )}
                </a>
              );
            })}
          </div>
        </div>
      </div>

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
            padding: 70px 14px 32px !important; /* 10-15px mobile border side padding */
          }
        }
      `}</style>
    </footer>
  );
};
