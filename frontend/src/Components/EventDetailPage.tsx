import React, { useState, useEffect, useCallback } from 'react';
import { CinecraftMediaLogo, ArrowRightIcon } from './Icons';
import { usePublicContent, useIsMobileViewport } from '../context/PublicContentContext';
import { getAssetDisplayUrl } from '../admin/api';

interface EventDetailPageProps {
  eventId: string;
  onBackToWork: () => void;
  onBackToHome: () => void;
  onSelectEvent: (eventId: string) => void;
}

const resolveVideoEmbed = (url: string): { kind: 'youtube' | 'vimeo' | 'video'; src: string } => {
  const clean = (url || '').trim();
  if (!clean) return { kind: 'video', src: '' };

  const ytMatch = clean.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch) {
    return { kind: 'youtube', src: `https://www.youtube.com/embed/${ytMatch[1]}` };
  }

  const vimeoMatch = clean.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch) {
    return { kind: 'vimeo', src: `https://player.vimeo.com/video/${vimeoMatch[1]}` };
  }

  return { kind: 'video', src: getAssetDisplayUrl(clean) };
};

export const EventDetailPage: React.FC<EventDetailPageProps> = ({
  eventId,
  onBackToWork,
  onBackToHome,
  onSelectEvent,
}) => {
  const { content } = usePublicContent();
  const isMobileViewport = useIsMobileViewport();
  const projects = content.work.projects || [];
  const project = projects.find((p) => p.id === eventId) || null;

  const [mediaFilter, setMediaFilter] = useState<'all' | 'photos' | 'videos'>('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const photos = project
    ? Array.from(
        new Set(
          [
            ...(Array.isArray(project.galleryImages) ? project.galleryImages : []),
            ...(project.image && (!project.galleryImages || project.galleryImages.length === 0)
              ? [project.image]
              : []),
          ].filter(Boolean)
        )
      )
    : [];

  const videos = project && Array.isArray(project.galleryVideos)
    ? project.galleryVideos.filter((v) => v && v.url)
    : [];

  const highlights = project && Array.isArray(project.highlights)
    ? project.highlights.filter(Boolean)
    : [];

  const closeLightbox = useCallback(() => setLightboxIndex(null), []);

  const showPrevPhoto = useCallback(() => {
    setLightboxIndex((prev) => (prev === null || photos.length === 0 ? null : (prev - 1 + photos.length) % photos.length));
  }, [photos.length]);

  const showNextPhoto = useCallback(() => {
    setLightboxIndex((prev) => (prev === null || photos.length === 0 ? null : (prev + 1) % photos.length));
  }, [photos.length]);

  useEffect(() => {
    setMediaFilter('all');
    setLightboxIndex(null);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [eventId]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') showPrevPhoto();
      if (e.key === 'ArrowRight') showNextPhoto();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxIndex, closeLightbox, showPrevPhoto, showNextPhoto]);

  if (!project) {
    return (
      <div
        style={{
          minHeight: '100vh',
          backgroundColor: 'var(--swatch--dark)',
          color: 'var(--swatch--light)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '32px 20px',
          textAlign: 'center',
        }}
      >
        <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '32px', marginBottom: '12px' }}>
          Event Not Found
        </h1>
        <p style={{ color: 'var(--swatch--light-o60)', marginBottom: '24px', maxWidth: '420px' }}>
          This event showcase may have been moved or updated. Explore all featured events in our portfolio.
        </p>
        <button onClick={onBackToWork} className="btn-pill">
          <span>Back to Work</span>
          <ArrowRightIcon size={16} />
        </button>
      </div>
    );
  }

  const otherEvents = projects.filter((p) => p.id !== project.id).slice(0, 3);
  const whatsappUrl = `https://wa.me/${content.footer.whatsappNumber || '919370466245'}?text=${encodeURIComponent(
    `Hello Cinecraft Media! I viewed the "${project.title}" event showcase and would love to discuss a similar production.`
  )}`;

  const showVideos = (mediaFilter === 'all' || mediaFilter === 'videos') && videos.length > 0;
  const showPhotos = (mediaFilter === 'all' || mediaFilter === 'photos') && photos.length > 0;

  return (
    <div
      className="event-detail-page"
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--swatch--dark)',
        color: 'var(--swatch--light)',
        fontFamily: 'var(--font-body)',
        paddingBottom: '110px',
      }}
    >
      {/* Top Sticky Bar */}
      <header
        className="event-detail-topbar"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 80,
          backgroundColor: 'var(--swatch--panel-bg, rgba(24, 19, 17, 0.9))',
          backdropFilter: 'blur(16px)',
          borderBottom: '1px solid var(--swatch--dark-border)',
          padding: '14px 36px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button
            type="button"
            onClick={onBackToHome}
            aria-label="Go to CineCraft Home"
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <CinecraftMediaLogo height={28} />
          </button>

          <button
            type="button"
            onClick={onBackToWork}
            style={{
              background: 'var(--swatch--light-o10)',
              border: '1px solid var(--swatch--dark-border)',
              color: 'var(--swatch--light)',
              borderRadius: '9999px',
              padding: '8px 16px',
              fontFamily: 'var(--font-heading)',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'border-color 0.2s ease',
            }}
          >
            <span>All Events</span>
          </button>
        </div>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="event-topbar-cta"
          style={{
            backgroundColor: 'var(--swatch--brand)',
            color: '#ffffff',
            textDecoration: 'none',
            borderRadius: '9999px',
            padding: '9px 18px',
            fontFamily: 'var(--font-heading)',
            fontSize: '12.5px',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 6px 20px rgba(255, 81, 33, 0.35)',
          }}
        >
          <span>Inquire About Similar Shoot</span>
          <ArrowRightIcon size={14} />
        </a>
      </header>

      {/* Main Content Container */}
      <div style={{ maxWidth: '1320px', margin: '0 auto', padding: '32px 36px 0' }} className="event-detail-container">
        {/* Hero Banner */}
        <div
          className="event-hero-banner"
          style={{
            position: 'relative',
            borderRadius: '24px',
            overflow: 'hidden',
            height: '520px',
            marginBottom: '48px',
            border: '1px solid var(--swatch--light-o10)',
            boxShadow: '0 30px 80px rgba(0, 0, 0, 0.45)',
          }}
        >
          <img
            src={getAssetDisplayUrl(project.image)}
            alt={project.title}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(to top, rgba(16, 13, 11, 0.96) 0%, rgba(16, 13, 11, 0.45) 55%, rgba(16, 13, 11, 0.15) 100%)',
            }}
          />
          <div
            className="event-hero-overlay"
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              padding: '44px 48px',
            }}
          >
            <div
              className="event-hero-stencil"
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 'clamp(42px, 7.5vw, 96px)',
                fontWeight: 700,
                color: '#f5b82e',
                letterSpacing: '-2px',
                lineHeight: 0.9,
                textTransform: 'uppercase',
                textShadow: '0 6px 35px rgba(0, 0, 0, 0.85)',
              }}
            >
              {project.stencilTitle}
            </div>
            <h1
              className="event-hero-title"
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 'clamp(22px, 3vw, 38px)',
                fontWeight: 700,
                color: '#ffffff',
                margin: '14px 0 8px',
                textTransform: 'uppercase',
                lineHeight: 1.15,
              }}
            >
              {project.title}
            </h1>
            <p
              style={{
                fontSize: '15.5px',
                color: 'rgba(255, 255, 255, 0.84)',
                margin: 0,
                maxWidth: '720px',
                lineHeight: 1.5,
              }}
            >
              {project.category}
            </p>
          </div>
        </div>

        {/* Complete Event Information & Metadata Grid */}
        <div
          className="event-info-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: '1.35fr 0.95fr',
            gap: '40px',
            marginBottom: '64px',
            alignItems: 'start',
          }}
        >
          {/* Narrative & Highlights */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
            <div>
              <div
                style={{
                  fontFamily: 'var(--font-script)',
                  fontSize: '28px',
                  color: 'var(--swatch--brand)',
                  marginBottom: '4px',
                }}
              >
                Event Story
              </div>
              <h2
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: '24px',
                  fontWeight: 700,
                  margin: '0 0 14px',
                  color: 'var(--swatch--light)',
                }}
              >
                Production Overview
              </h2>
              <p
                style={{
                  fontSize: '16px',
                  lineHeight: 1.7,
                  color: 'var(--swatch--light-o80)',
                  margin: 0,
                }}
              >
                {project.description}
              </p>
            </div>

            {highlights.length > 0 && (
              <div
                style={{
                  backgroundColor: 'var(--swatch--card-bg, var(--swatch--dark-card))',
                  border: '1px solid var(--swatch--dark-border)',
                  borderRadius: '18px',
                  padding: '24px 28px',
                }}
              >
                <h3
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: '15px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.8px',
                    color: 'var(--swatch--brand)',
                    margin: '0 0 16px',
                  }}
                >
                  Production Highlights &amp; Execution
                </h3>
                <ul
                  style={{
                    listStyle: 'none',
                    padding: 0,
                    margin: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  {highlights.map((item, idx) => (
                    <li
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '12px',
                        fontSize: '14.5px',
                        lineHeight: 1.55,
                        color: 'var(--swatch--light)',
                      }}
                    >
                      <span style={{ color: 'var(--swatch--brand)', fontWeight: 700, flexShrink: 0 }}>●</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Complete Event Metadata Card */}
          <aside
            style={{
              backgroundColor: 'var(--swatch--card-bg, var(--swatch--dark-card))',
              border: '1px solid var(--swatch--dark-border)',
              borderRadius: '20px',
              padding: '28px',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--swatch--dark-border)', paddingBottom: '14px' }}>
              <span
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: '13px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.8px',
                  color: 'var(--swatch--light)',
                }}
              >
                Event Specifications
              </span>
              <span
                style={{
                  fontSize: '11.5px',
                  fontWeight: 700,
                  padding: '4px 10px',
                  borderRadius: '9999px',
                  backgroundColor: 'rgba(255, 81, 33, 0.14)',
                  color: 'var(--swatch--brand)',
                }}
              >
                {photos.length} Photos &bull; {videos.length} Videos
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <div style={{ fontSize: '11.5px', textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--swatch--text-sub)', marginBottom: '4px' }}>
                  Client / Organizer
                </div>
                <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--swatch--light)' }}>
                  {project.client}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '11.5px', textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--swatch--text-sub)', marginBottom: '4px' }}>
                  Location
                </div>
                <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--swatch--light)' }}>
                  {project.location || 'India & Worldwide'}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '11.5px', textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--swatch--text-sub)', marginBottom: '4px' }}>
                  Edition / Date
                </div>
                <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--swatch--light)' }}>
                  {project.eventDate || 'Featured Production'}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '11.5px', textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--swatch--text-sub)', marginBottom: '8px' }}>
                  Services Delivered
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {(project.services || []).map((srv, idx) => (
                    <span
                      key={idx}
                      style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        padding: '5px 12px',
                        borderRadius: '9999px',
                        backgroundColor: 'var(--swatch--light-o10)',
                        color: 'var(--swatch--light)',
                        border: '1px solid var(--swatch--dark-border)',
                      }}
                    >
                      {srv}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-pill"
              style={{ justifyContent: 'center', marginTop: '6px' }}
            >
              <span>Book Coverage for Your Event</span>
              <ArrowRightIcon size={16} />
            </a>
          </aside>
        </div>

        {/* Media Gallery Header & Filter Pills */}
        {(photos.length > 0 || videos.length > 0) && (
          <section style={{ marginBottom: '72px' }}>
            <div
              className="event-gallery-header"
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '16px',
                marginBottom: '28px',
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-script)',
                    fontSize: '28px',
                    color: 'var(--swatch--brand)',
                    lineHeight: 1,
                  }}
                >
                  Visual Archive
                </div>
                <h2
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: 'clamp(24px, 3vw, 34px)',
                    fontWeight: 700,
                    margin: '6px 0 0',
                    textTransform: 'uppercase',
                  }}
                >
                  Photo &amp; Video Gallery
                </h2>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {[
                  { key: 'all', label: `All Media (${photos.length + videos.length})` },
                  ...(videos.length > 0 ? [{ key: 'videos', label: `Videos (${videos.length})` }] : []),
                  ...(photos.length > 0 ? [{ key: 'photos', label: `Photos (${photos.length})` }] : []),
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setMediaFilter(tab.key as any)}
                    style={{
                      padding: '8px 18px',
                      borderRadius: '9999px',
                      border:
                        mediaFilter === tab.key
                          ? '1px solid var(--swatch--brand)'
                          : '1px solid var(--swatch--dark-border)',
                      backgroundColor:
                        mediaFilter === tab.key ? 'var(--swatch--brand)' : 'var(--swatch--light-o10)',
                      color: mediaFilter === tab.key ? '#ffffff' : 'var(--swatch--light)',
                      fontFamily: 'var(--font-heading)',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Video Gallery */}
            {showVideos && (
              <div style={{ marginBottom: showPhotos ? '44px' : '0' }}>
                <h3
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: '14px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.8px',
                    color: 'var(--swatch--text-sub)',
                    marginBottom: '16px',
                  }}
                >
                  Featured Films &amp; Event Reels
                </h3>
                <div
                  className="event-video-grid"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: videos.length === 1 ? '1fr' : 'repeat(auto-fit, minmax(320px, 1fr))',
                    gap: '24px',
                  }}
                >
                  {videos.map((vid, idx) => {
                    const useMobileVid = isMobileViewport && Boolean(vid.mobileUrl?.trim());
                    const resolved = resolveVideoEmbed(useMobileVid ? vid.mobileUrl! : vid.url);
                    return (
                      <div
                        key={vid.id || idx}
                        style={{
                          backgroundColor: 'var(--swatch--card-bg, var(--swatch--dark-card))',
                          borderRadius: '18px',
                          overflow: 'hidden',
                          border: '1px solid var(--swatch--dark-border)',
                          boxShadow: '0 18px 45px rgba(0, 0, 0, 0.3)',
                        }}
                      >
                        <div
                          style={{
                            position: 'relative',
                            width: '100%',
                            aspectRatio: useMobileVid ? '9 / 16' : '16 / 9',
                            maxHeight: useMobileVid ? '72vh' : undefined,
                            backgroundColor: '#000',
                          }}
                        >
                          {resolved.kind === 'video' ? (
                            <video
                              key={resolved.src}
                              src={resolved.src}
                              poster={vid.poster ? getAssetDisplayUrl(vid.poster) : getAssetDisplayUrl(project.image)}
                              controls
                              playsInline
                              preload="metadata"
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: isMobileViewport && !useMobileVid ? 'contain' : 'cover',
                                display: 'block',
                              }}
                            />
                          ) : (
                            <iframe
                              src={resolved.src}
                              title={vid.title || `${project.title} Video ${idx + 1}`}
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                              style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
                            />
                          )}
                        </div>
                        <div style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ fontFamily: 'var(--font-heading)', fontSize: '14px', fontWeight: 700, color: 'var(--swatch--light)' }}>
                            {vid.title || `${project.title} Film #${idx + 1}`}
                          </span>
                          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--swatch--brand)', textTransform: 'uppercase' }}>
                            Video
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Image Gallery */}
            {showPhotos && (
              <div>
                <h3
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: '14px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.8px',
                    color: 'var(--swatch--text-sub)',
                    marginBottom: '16px',
                  }}
                >
                  Production Photography &amp; Stills
                </h3>
                <div
                  className="event-photo-grid"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                    gap: '18px',
                  }}
                >
                  {photos.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      aria-label={`View photo ${idx + 1} of ${project.title}`}
                      style={{
                        position: 'relative',
                        borderRadius: '16px',
                        overflow: 'hidden',
                        aspectRatio: '16 / 10',
                        padding: 0,
                        background: '#120f0d',
                        border: '1px solid var(--swatch--dark-border)',
                        cursor: 'pointer',
                        display: 'block',
                      }}
                    >
                      <img
                        src={getAssetDisplayUrl(imgUrl)}
                        alt={`${project.title} — Frame ${idx + 1}`}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                          transition: 'transform 0.4s ease',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.04)')}
                        onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* More Events Strip */}
        {otherEvents.length > 0 && (
          <section style={{ borderTop: '1px solid var(--swatch--dark-border)', paddingTop: '48px' }}>
            <h2
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '20px',
                fontWeight: 700,
                textTransform: 'uppercase',
                marginBottom: '24px',
              }}
            >
              More Featured Events
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '20px',
              }}
            >
              {otherEvents.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onSelectEvent(ev.id)}
                  style={{
                    textAlign: 'left',
                    padding: 0,
                    borderRadius: '16px',
                    overflow: 'hidden',
                    backgroundColor: 'var(--swatch--card-bg, var(--swatch--dark-card))',
                    border: '1px solid var(--swatch--dark-border)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ height: '160px', width: '100%', overflow: 'hidden' }}>
                    <img
                      src={getAssetDisplayUrl(ev.image)}
                      alt={ev.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  </div>
                  <div style={{ padding: '16px' }}>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--swatch--brand)', textTransform: 'uppercase', marginBottom: '4px' }}>
                      {ev.stencilTitle}
                    </div>
                    <div style={{ fontFamily: 'var(--font-heading)', fontSize: '15px', fontWeight: 700, color: 'var(--swatch--light)' }}>
                      {ev.title}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Interactive Photo Lightbox Modal */}
      {lightboxIndex !== null && photos[lightboxIndex] && (
        <div
          onClick={closeLightbox}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            backgroundColor: 'rgba(10, 8, 7, 0.94)',
            backdropFilter: 'blur(14px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
          }}
        >
          <button
            type="button"
            onClick={closeLightbox}
            aria-label="Close gallery viewer"
            style={{
              position: 'absolute',
              top: '20px',
              right: '20px',
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              backgroundColor: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.2)',
              color: '#ffffff',
              fontSize: '20px',
              cursor: 'pointer',
            }}
          >
            &times;
          </button>

          {photos.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                showPrevPhoto();
              }}
              aria-label="Previous photo"
              style={{
                position: 'absolute',
                left: '16px',
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                backgroundColor: 'rgba(0,0,0,0.65)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: '#ffffff',
                fontSize: '18px',
                cursor: 'pointer',
              }}
            >
              &larr;
            </button>
          )}

          <div onClick={(e) => e.stopPropagation()} style={{ maxWidth: '90vw', maxHeight: '85vh', textAlign: 'center' }}>
            <img
              src={getAssetDisplayUrl(photos[lightboxIndex])}
              alt={`${project.title} gallery item ${lightboxIndex + 1}`}
              style={{
                maxWidth: '100%',
                maxHeight: '78vh',
                borderRadius: '14px',
                objectFit: 'contain',
                boxShadow: '0 25px 70px rgba(0, 0, 0, 0.75)',
              }}
            />
            <div style={{ color: 'rgba(255,255,255,0.75)', fontSize: '13px', marginTop: '12px' }}>
              {project.title} &bull; Photo {lightboxIndex + 1} of {photos.length}
            </div>
          </div>

          {photos.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                showNextPhoto();
              }}
              aria-label="Next photo"
              style={{
                position: 'absolute',
                right: '16px',
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                backgroundColor: 'rgba(0,0,0,0.65)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: '#ffffff',
                fontSize: '18px',
                cursor: 'pointer',
              }}
            >
              &rarr;
            </button>
          )}
        </div>
      )}

      <style>{`
        @media (max-width: 900px) {
          .event-detail-topbar {
            padding: 12px 16px !important;
          }
          .event-topbar-cta {
            display: none !important;
          }
          .event-detail-container {
            padding: 18px 16px 0 !important;
          }
          .event-hero-banner {
            height: 360px !important;
            border-radius: 18px !important;
            margin-bottom: 32px !important;
          }
          .event-hero-overlay {
            padding: 22px 20px !important;
          }
          .event-hero-stencil {
            font-size: clamp(32px, 9vw, 48px) !important;
          }
          .event-hero-title {
            font-size: 20px !important;
          }
          .event-info-grid {
            grid-template-columns: 1fr !important;
            gap: 28px !important;
            margin-bottom: 44px !important;
          }
          .event-photo-grid,
          .event-video-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};
