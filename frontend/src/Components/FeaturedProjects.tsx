import React, { useState } from 'react';
import { usePublicContent, type WorkProjectItem } from '../context/PublicContentContext';
import { getAssetDisplayUrl } from '../admin/api';

interface FeaturedProjectsProps {
  onSelectEvent?: (projectId: string) => void;
}

export const FeaturedProjects: React.FC<FeaturedProjectsProps> = ({ onSelectEvent }) => {
  const { content } = usePublicContent();
  const PROJECTS = content.work.projects;
  const CATEGORIES = content.work.categories;
  const [filter, setFilter] = useState('All');
  const [activeProject, setActiveProject] = useState<WorkProjectItem | null>(null);

  const safeFilter = CATEGORIES.includes(filter) ? filter : 'All';
  const filtered =
    safeFilter === 'All'
      ? PROJECTS
      : PROJECTS.filter((p) => p.services.some((s) => s.toLowerCase() === safeFilter.toLowerCase()));

  return (
    <section
      id="featured-projects"
      className="featured-projects-section"
      style={{
        backgroundColor: 'var(--swatch--dark)',
        padding: '100px 48px 140px',
        position: 'relative',
        borderTop: '1px solid var(--swatch--light-o10)',
      }}
    >
      <div style={{ maxWidth: '1440px', margin: '0 auto' }}>
        {/* Split Layout: Left Sticky Header & Filter + Right Vertical Showcase Stack (Matching Image 1) */}
        <div className="work-split-layout">
          {/* Left Column: Sticky Title & Category Navigation */}
          <div className="work-left-sidebar">
            {/* Brand Title: Cursive 'Our' + Bold 'WORK' */}
            <div style={{ marginBottom: '40px' }}>
              <div
                className="work-eyebrow"
                style={{
                  fontFamily: 'var(--font-script)',
                  fontSize: '56px',
                  color: 'var(--swatch--brand)',
                  lineHeight: '0.8',
                  transform: 'rotate(-4deg)',
                  marginLeft: '4px',
                  display: 'inline-block',
                }}
              >
                {content.work.eyebrow}
              </div>
              <h2
                className="work-section-title"
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: 'clamp(40px, 4vw, 54px)',
                  fontWeight: 700,
                  color: 'var(--swatch--light)',
                  letterSpacing: '-1.5px',
                  margin: 0,
                  textTransform: 'uppercase',
                }}
              >
                {content.work.title}
              </h2>
            </div>

            {/* Vertical Category Filter List */}
            <div className="work-filters-row" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {CATEGORIES.map((cat) => {
                const isSelected = safeFilter === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => setFilter(cat)}
                    style={{
                      background: isSelected ? 'var(--swatch--light-o20)' : 'transparent',
                      border: 'none',
                      borderRadius: '9999px',
                      padding: '7px 18px',
                      width: 'fit-content',
                      fontFamily: 'var(--font-body)',
                      fontSize: '14.5px',
                      fontWeight: isSelected ? 700 : 500,
                      color: isSelected ? 'var(--swatch--brand)' : 'var(--swatch--light-o60)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.2s ease',
                      outline: 'none',
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) e.currentTarget.style.color = 'var(--swatch--brand)';
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) e.currentTarget.style.color = 'var(--swatch--light-o60)';
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Giant Project Cards Vertical Stack (Matching Image 1) */}
          <div className="work-cards-stack">
            {filtered.map((project) => (
              <div
                key={project.id}
                onClick={() => {
                  if (onSelectEvent) {
                    onSelectEvent(project.id);
                  } else {
                    setActiveProject(project);
                  }
                }}
                className="work-project-card"
                style={{
                  position: 'relative',
                  borderRadius: '24px',
                  overflow: 'hidden',
                  backgroundColor: 'var(--swatch--dark-card)',
                  boxShadow: '0 25px 60px rgba(0, 0, 0, 0.45)',
                  cursor: 'pointer',
                  border: '1px solid var(--swatch--light-o10)',
                  transition: 'border-color 0.3s ease, transform 0.3s ease, box-shadow 0.3s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(255, 81, 33, 0.4)';
                  e.currentTarget.style.boxShadow = '0 30px 70px rgba(0, 0, 0, 0.7)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(252, 242, 189, 0.08)';
                  e.currentTarget.style.boxShadow = '0 25px 60px rgba(0, 0, 0, 0.55)';
                }}
              >
                {/* Full Bleed Campaign Visual */}
                <div className="work-card-img-wrap" style={{ position: 'relative', width: '100%', height: '540px', overflow: 'hidden' }}>
                  <img
                    src={getAssetDisplayUrl(project.image)}
                    alt={project.title}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                      transition: 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.03)')}
                    onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
                  />

                  {/* Gradient Dark Overlay on Bottom for Stencil Typography Contrast */}
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(to top, rgba(16, 13, 11, 0.94) 0%, rgba(16, 13, 11, 0.45) 45%, transparent 75%)',
                      pointerEvents: 'none',
                    }}
                  />

                  {/* Typography Content Matching Image 1 */}
                  <div
                    className="work-card-text-overlay"
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      width: '100%',
                      padding: '36px 44px',
                      display: 'flex',
                      flexDirection: 'column',
                      pointerEvents: 'none',
                    }}
                  >
                    {/* Giant Gold Stencil Title (e.g. 'STEAL') */}
                    <div
                      className="work-stencil-title"
                      style={{
                        fontFamily: 'var(--font-heading)',
                        fontSize: 'clamp(54px, 8.5vw, 105px)',
                        fontWeight: 700,
                        color: '#f5b82e',
                        letterSpacing: '-2px',
                        lineHeight: 0.88,
                        textTransform: 'uppercase',
                        textShadow: '0 6px 35px rgba(0, 0, 0, 0.9)',
                      }}
                    >
                      {project.stencilTitle}
                    </div>

                    {/* Secondary Title & Subtitle */}
                    <div
                      style={{
                        fontFamily: 'var(--font-heading)',
                        fontSize: '19px',
                        fontWeight: 700,
                        color: '#ffffff',
                        marginTop: '10px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.6px',
                        textShadow: '0 2px 10px rgba(0, 0, 0, 0.8)',
                      }}
                    >
                      {project.title}
                    </div>

                    <div
                      style={{
                        fontFamily: 'var(--font-body)',
                        fontSize: '13.5px',
                        color: 'rgba(255, 255, 255, 0.85)',
                        marginTop: '4px',
                        textShadow: '0 2px 8px rgba(0, 0, 0, 0.8)',
                      }}
                    >
                      {project.category}
                    </div>
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        marginTop: '12px',
                        fontSize: '12px',
                        fontFamily: 'var(--font-heading)',
                        fontWeight: 700,
                        color: '#ff5121',
                        letterSpacing: '0.5px',
                        textTransform: 'uppercase',
                      }}
                    >
                      <span>View Event &amp; Gallery</span>
                      <span>&rarr;</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Project Details Modal */}
      {activeProject && (
        <div
          onClick={() => setActiveProject(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            backgroundColor: 'rgba(20, 16, 14, 0.85)',
            backdropFilter: 'blur(16px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'var(--swatch--dark-card)',
              borderRadius: '24px',
              maxWidth: '850px',
              width: '100%',
              overflow: 'hidden',
              border: '1px solid var(--swatch--light-o20)',
              boxShadow: '0 40px 100px rgba(0, 0, 0, 0.6)',
            }}
          >
            <img
              src={getAssetDisplayUrl(activeProject.image)}
              alt={activeProject.title}
              style={{
                width: '100%',
                height: '380px',
                objectFit: 'cover',
                display: 'block',
              }}
            />
            <div style={{ padding: '36px 40px' }}>
              <div
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: '32px',
                  fontWeight: 700,
                  color: 'var(--swatch--light)',
                  marginBottom: '10px',
                }}
              >
                {activeProject.title}
              </div>
              <div
                style={{
                  color: 'var(--swatch--brand)',
                  fontSize: '14px',
                  fontWeight: 600,
                  marginBottom: '16px',
                }}
              >
                {activeProject.category} &bull; {activeProject.client}
              </div>
              <p
                style={{
                  color: 'var(--swatch--light-o80)',
                  lineHeight: 1.6,
                  fontSize: '15px',
                  marginBottom: '28px',
                }}
              >
                {activeProject.description}
              </p>
              <button
                onClick={() => setActiveProject(null)}
                style={{
                  padding: '12px 28px',
                  borderRadius: '9999px',
                  backgroundColor: 'var(--swatch--brand)',
                  color: '#ffffff',
                  border: 'none',
                  fontFamily: 'var(--font-heading)',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Close Project
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .work-split-layout {
          display: flex;
          gap: 64px;
          align-items: flex-start;
        }

        .work-left-sidebar {
          width: 300px;
          flex-shrink: 0;
          position: sticky;
          top: 120px;
        }

        .work-cards-stack {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 48px;
        }

        @media (max-width: 960px) {
          .featured-projects-section {
            padding: 64px 16px 88px !important;
          }

          .work-split-layout {
            flex-direction: column;
            gap: 24px;
            align-items: flex-start !important;
          }

          .work-left-sidebar {
            width: 100%;
            position: relative;
            top: 0;
            padding: 0 !important;
            text-align: left !important;
          }

          .work-eyebrow {
            font-size: 38px !important;
          }

          .work-section-title {
            font-size: 30px !important;
          }

          .work-filters-row {
            flex-direction: row !important;
            flex-wrap: wrap !important;
            justify-content: flex-start !important;
            gap: 6px !important;
          }

          .work-cards-stack {
            padding: 0 !important;
            gap: 20px !important;
            width: 100% !important;
          }

          .work-project-card {
            border-radius: 16px !important;
          }

          .work-card-img-wrap {
            height: 360px !important;
          }

          .work-card-text-overlay {
            padding: 20px 18px !important;
            text-align: left !important;
            align-items: flex-start !important;
          }

          .work-stencil-title {
            font-size: clamp(32px, 9vw, 48px) !important;
            letter-spacing: -1px !important;
          }
        }
      `}</style>
    </section>
  );
};
