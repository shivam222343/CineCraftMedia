import React, { useState, useEffect, useRef } from 'react';
import { SquiggleSvg, ArrowRightIcon } from './Icons';
import { usePublicContent, type ServiceCardItem } from '../context/PublicContentContext';
import { getAssetDisplayUrl } from '../admin/api';

export const CardStackSection: React.FC = () => {
  const { content } = usePublicContent();
  const SERVICES_DATA = content.services.items;
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [selectedService, setSelectedService] = useState<ServiceCardItem | null>(null);
  const [pinState, setPinState] = useState<'before' | 'pinned' | 'after'>('before');
  const containerRef = useRef<HTMLDivElement>(null);

  const safeCardIndex = SERVICES_DATA.length > 0 ? Math.min(activeCardIndex, SERVICES_DATA.length - 1) : 0;

  // Track scroll position through the section to advance card index and maintain bulletproof viewport pinning
  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          if (containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const windowHeight = window.innerHeight;
            const totalScrollable = containerRef.current.offsetHeight - windowHeight;

            if (totalScrollable > 0 && SERVICES_DATA.length > 0) {
              const progress = Math.min(Math.max(-rect.top / totalScrollable, 0), 1);
              const newIdx = Math.min(Math.floor(progress * SERVICES_DATA.length), SERVICES_DATA.length - 1);
              setActiveCardIndex(newIdx);

              if (rect.top > 0) {
                setPinState('before');
              } else if (rect.bottom <= windowHeight) {
                setPinState('after');
              } else {
                setPinState('pinned');
              }
            }
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [SERVICES_DATA.length]);

  const handleNextCard = () => {
    if (SERVICES_DATA.length === 0) return;
    setActiveCardIndex((prev) => (prev + 1) % SERVICES_DATA.length);
  };

  return (
    <section
      ref={containerRef}
      id="services-stack"
      style={{
        position: 'relative',
        height: '260vh',
        backgroundColor: 'var(--swatch--dark)',
      }}
    >
      {/*
        Rock-solid Viewport Container:
        - When 'pinned': Fixed 100vw x 100vh (completely immune to iOS/Android sticky bugs).
        - When 'before': Anchored at top of container.
        - When 'after': Anchored at bottom of container, scrolling away naturally to next section.
      */}
      <div
        className="card-stack-inner"
        style={{
          position: pinState === 'pinned' ? 'fixed' : 'absolute',
          top: pinState === 'pinned' ? 0 : pinState === 'after' ? 'auto' : 0,
          bottom: pinState === 'after' ? 0 : 'auto',
          left: 0,
          height: '100vh',
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          padding: '28px 48px 0',
          zIndex: pinState === 'pinned' ? 35 : 2,
          pointerEvents: pinState === 'pinned' ? 'auto' : 'none',
        }}
      >
        {/* Floating Orange Squiggle Path (Matching Screenshot 4) */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            right: '-40px',
            transform: 'translateY(-50%)',
            width: '460px',
            height: 'auto',
            zIndex: 1,
            pointerEvents: 'none',
          }}
        >
          <SquiggleSvg />
        </div>

        {/* 2-Column Grid */}
        <div
          style={{
            maxWidth: '1440px',
            width: '100%',
            display: 'grid',
            gridTemplateColumns: 'minmax(280px, 400px) 1fr',
            gap: '60px',
            alignItems: 'center',
            position: 'relative',
            zIndex: 2,
          }}
          className="card-stack-grid"
        >
          {/* Left Column (Matching Screenshot 4) */}
          <div className="card-stack-left-col">
            <div className="card-stack-header" style={{ marginBottom: '20px' }}>
              <div
                className="card-stack-eyebrow"
                style={{
                  fontFamily: 'var(--font-script)',
                  fontSize: 'clamp(56px, 6.5vw, 84px)',
                  color: 'var(--swatch--brand)',
                  fontWeight: 400,
                  lineHeight: 0.9,
                  transform: 'rotate(-4deg)',
                  display: 'inline-block',
                  textShadow: '0 0 35px rgba(255, 81, 33, 0.4)',
                }}
              >
                {content.services.eyebrow}
              </div>
              <h2
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: 'clamp(38px, 5vw, 64px)',
                  fontWeight: 700,
                  color: 'var(--swatch--light)',
                  lineHeight: 1,
                  letterSpacing: '-1px',
                  textTransform: 'uppercase',
                  margin: '4px 0 0 0',
                }}
              >
                {content.services.title}
              </h2>
            </div>

            <p
              className="card-stack-desc"
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: '16px',
                lineHeight: 1.65,
                color: 'var(--swatch--light-o80)',
                maxWidth: '400px',
                marginBottom: '36px',
              }}
            >
              {content.services.subtitle}
            </p>

            <div className="card-stack-actions" style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
              <button
                onClick={() => SERVICES_DATA[safeCardIndex] && setSelectedService(SERVICES_DATA[safeCardIndex])}
                className="btn-pill"
                data-cursor-label="VIEW"
              >
                <span>{content.services.ctaText}</span>
                <ArrowRightIcon size={18} />
              </button>
            </div>

            {/* Pagination Line Indicators */}
            <div
              className="card-stack-pagination"
              style={{
                display: 'flex',
                gap: '8px',
                marginTop: '40px',
              }}
            >
              {SERVICES_DATA.map((srv, idx) => (
                <button
                  key={srv.id}
                  onClick={() => setActiveCardIndex(idx)}
                  style={{
                    height: '4px',
                    width: safeCardIndex === idx ? '36px' : '16px',
                    borderRadius: '2px',
                    backgroundColor:
                      safeCardIndex === idx ? 'var(--swatch--brand)' : 'rgba(252, 242, 189, 0.25)',
                    transition: 'all 0.3s ease',
                  }}
                  aria-label={`Select ${srv.title}`}
                />
              ))}
            </div>
          </div>

          {/* Right Column: Card Deck Stack (Wide aspect to cover full images) */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '740px',
              height: '460px',
              margin: '0 auto',
            }}
            className="cards-deck-container"
          >
            {SERVICES_DATA.map((service, index) => {
              const isPassed = index < safeCardIndex;
              const isCurrent = index === safeCardIndex;
              const offsetFromActive = index - safeCardIndex;

              // Tilt top card ~3.5deg; clamp downward deck stagger so cards stay clear of the WhatsApp button
              const clampedOffset = Math.min(Math.max(offsetFromActive, 0), 3);
              const baseRotation = (index % 2 === 0 ? 3 : -2) + clampedOffset * 2;
              const translateY = clampedOffset * 12;
              const scale = 1 - Math.max(clampedOffset * 0.05, 0);

              return (
                <div
                  key={service.id}
                  data-cursor-label="DRAG"
                  onClick={handleNextCard}
                  style={{
                    position: 'absolute',
                    top: '16px',
                    left: '16px',
                    right: '16px',
                    bottom: '16px',
                    borderRadius: '18px',
                    overflow: 'hidden',
                    backgroundColor: '#1f1917',
                    boxShadow: isCurrent
                      ? '0 30px 70px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(252, 242, 189, 0.12)'
                      : '0 15px 35px rgba(0, 0, 0, 0.4)',
                    cursor: 'pointer',
                    transform: isCurrent
                      ? `translateY(0px) rotate(${baseRotation}deg) scale(1)`
                      : isPassed
                      ? `translateY(-90px) rotate(${baseRotation - 6}deg) scale(0.92)`
                      : `translateY(${translateY}px) rotate(${baseRotation}deg) scale(${scale})`,
                    opacity: isPassed ? 0 : 1,
                    pointerEvents: isCurrent ? 'auto' : 'none',
                    zIndex: SERVICES_DATA.length - index + (isCurrent ? 10 : 0),
                    transition: 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.35s ease',
                  }}
                  className="service-card-item"
                >
                  <img
                    src={getAssetDisplayUrl(service.image)}
                    alt={service.title}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                      filter: isCurrent ? 'none' : 'brightness(0.75)',
                      transition: 'transform 0.4s ease',
                    }}
                    onMouseEnter={(e) => {
                      if (isCurrent) e.currentTarget.style.transform = 'scale(1.04)';
                    }}
                    onMouseLeave={(e) => {
                      if (isCurrent) e.currentTarget.style.transform = 'scale(1)';
                    }}
                  />

                  {/* Dark bottom gradient */}
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(to top, rgba(20, 16, 14, 0.9) 0%, rgba(20, 16, 14, 0.25) 45%, transparent 100%)',
                      pointerEvents: 'none',
                    }}
                  />

                  {/* Bottom Text and Arrow (Screenshot 4) */}
                  <div
                    className="service-card-footer"
                    style={{
                      position: 'absolute',
                      bottom: '24px',
                      left: '24px',
                      right: '24px',
                      display: 'flex',
                      alignItems: 'flex-end',
                      justifyContent: 'space-between',
                      zIndex: 3,
                    }}
                  >
                    <div>
                      <h3
                        className="service-card-title"
                        style={{
                          fontFamily: 'var(--font-heading)',
                          fontSize: 'clamp(20px, 2.5vw, 28px)',
                          fontWeight: 700,
                          color: '#ffffff',
                          letterSpacing: '0.5px',
                          textTransform: 'uppercase',
                          textShadow: '0 2px 10px rgba(0, 0, 0, 0.8)',
                          margin: 0,
                        }}
                      >
                        {service.title}
                      </h3>
                      <div
                        style={{
                          fontSize: '12px',
                          color: 'var(--swatch--light-o80)',
                          marginTop: '4px',
                          fontFamily: 'var(--font-body)',
                        }}
                      >
                        Click to advance &bull; View details
                      </div>
                    </div>

                    {/* Orange Arrow Icon (Screenshot 4) */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedService(service);
                      }}
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        backgroundColor: 'rgba(255, 81, 33, 0.18)',
                        border: '1px solid rgba(255, 81, 33, 0.5)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--swatch--brand)',
                        cursor: 'pointer',
                        transition: 'transform 0.25s ease, background-color 0.25s ease',
                      }}
                      className="card-arrow-circle"
                      aria-label="View service details"
                    >
                      <ArrowRightIcon size={18} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Service Detail Modal */}
      {selectedService && (
        <div
          onClick={() => setSelectedService(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(20, 16, 14, 0.88)',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '24px',
            animation: 'fadeIn 0.2s ease-out',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'var(--swatch--dark-card)',
              border: '1px solid var(--swatch--light-o20)',
              borderRadius: '24px',
              maxWidth: '680px',
              width: '100%',
              padding: '36px',
              position: 'relative',
              boxShadow: '0 30px 80px rgba(0,0,0,0.6)',
              color: 'var(--swatch--light)',
            }}
          >
            <button
              onClick={() => setSelectedService(null)}
              aria-label="Close modal"
              style={{
                position: 'absolute',
                top: '20px',
                right: '24px',
                fontSize: '26px',
                color: 'var(--swatch--light)',
                cursor: 'pointer',
              }}
            >
              &times;
            </button>

            <div
              style={{
                fontFamily: 'var(--font-script)',
                color: 'var(--swatch--brand)',
                fontSize: '28px',
                marginBottom: '4px',
              }}
            >
              Cinecraft Media Service
            </div>
            <h2
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '32px',
                fontWeight: 700,
                color: 'var(--swatch--light)',
                marginBottom: '16px',
                textTransform: 'uppercase',
              }}
            >
              {selectedService.title}
            </h2>

            <img
              src={getAssetDisplayUrl(selectedService.image)}
              alt={selectedService.title}
              style={{
                width: '100%',
                height: '240px',
                objectFit: 'cover',
                borderRadius: '12px',
                marginBottom: '20px',
              }}
            />

            <p
              style={{
                fontSize: '15px',
                lineHeight: 1.6,
                color: 'var(--swatch--light-o80)',
                marginBottom: '24px',
              }}
            >
              {selectedService.description}
            </p>

            <div style={{ marginBottom: '28px' }}>
              <div
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: '13px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: 'var(--swatch--brand)',
                  letterSpacing: '0.8px',
                  marginBottom: '12px',
                }}
              >
                Key Deliverables:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                {selectedService.deliverables.map((d, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '13px',
                      color: 'var(--swatch--light)',
                      backgroundColor: 'rgba(252, 242, 189, 0.04)',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1px solid rgba(252, 242, 189, 0.08)',
                    }}
                  >
                    <span style={{ color: 'var(--swatch--brand)' }}>&bull;</span>
                    {d}
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button onClick={() => setSelectedService(null)} className="btn-outline">
                Back to overview
              </button>
              <a
                href={`https://wa.me/919370466245?text=${encodeURIComponent(
                  `Hello Cinecraft Media! I would like to start a project regarding ${selectedService.title}. Let's discuss details!`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setSelectedService(null)}
                className="btn-pill"
              >
                <span>Start a project</span>
                <ArrowRightIcon size={16} />
              </a>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 900px) {
          .card-stack-inner {
            padding: 72px 16px 92px !important; /* Keep cards in the lower zone while staying above WhatsApp/ThemeToggle */
            height: 100vh !important;
            height: 100dvh !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: flex-end !important;
            align-items: flex-start !important;
            box-sizing: border-box !important;
          }
          .card-stack-grid {
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            align-items: flex-start !important;
            height: 100% !important;
            max-height: calc(100dvh - 164px) !important;
            gap: 14px !important;
            padding: 0 !important;
            width: 100% !important;
          }
          .card-stack-left-col {
            flex-shrink: 0 !important;
            width: 100% !important;
            text-align: left !important;
            align-items: flex-start !important;
          }
          .card-stack-header {
            margin-bottom: 6px !important;
            text-align: left !important;
          }
          .card-stack-eyebrow {
            font-size: 36px !important;
          }
          .card-stack-header h2 {
            font-size: 23px !important;
          }
          .card-stack-desc {
            display: none !important; /* Hide long paragraph on mobile so cards stay cleanly framed */
          }
          .card-stack-actions {
            gap: 10px !important;
            margin-bottom: 0 !important;
            justify-content: flex-start !important;
          }
          .card-stack-pagination {
            margin-top: 22px !important;
            margin-bottom: 4px !important;
            justify-content: flex-start !important;
          }
          .cards-deck-container {
            flex: 0 0 auto !important;
            height: 48vh !important;
            max-height: 430px !important;
            min-height: 260px !important;
            max-width: 100% !important;
            width: 100% !important;
            margin: auto 0 12px 0 !important;
            position: relative !important;
          }
          .service-card-item {
            top: 0 !important;
            left: 0 !important;
            right: 0 !important;
            bottom: 0 !important;
            border-radius: 18px !important;
          }
          .service-card-footer {
            bottom: 16px !important;
            left: 16px !important;
            right: 16px !important;
          }
          .service-card-title {
            font-size: 18px !important;
            line-height: 1.15 !important;
          }
        }
      `}</style>
    </section>
  );
};
