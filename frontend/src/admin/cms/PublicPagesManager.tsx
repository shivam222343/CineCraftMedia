import React, { useState, useEffect } from 'react';
import {
  usePublicContent,
  type PublicSiteContent,
  type HeroSlideItem,
  type ServiceCardItem,
  type WorkProjectItem,
  type AboutValueItem,
  type EquipmentPackageItem,
} from '../../context/PublicContentContext';
import { apiUploadAssetFile, getAssetDisplayUrl } from '../api';

export type PublicSectionSlug =
  | 'site-hero'
  | 'site-services'
  | 'site-work'
  | 'site-about'
  | 'site-studios'
  | 'site-footer';

interface PublicPagesManagerProps {
  sectionKey: PublicSectionSlug;
  onSwitchSection?: (nextSection: PublicSectionSlug) => void;
}

const SECTION_META: Record<PublicSectionSlug, { title: string; subtitle: string; badge: string }> = {
  'site-hero': {
    title: 'Hero & Showreel Manager',
    subtitle: 'Manage hero typography, slideshow photography, brand centerpiece, and showreel video & statement copy.',
    badge: 'Home Top & Showreel',
  },
  'site-services': {
    title: 'Services Stack Manager',
    subtitle: 'Add, update, reorder, or remove services, cover visuals, descriptions, and deliverables shown on the home page.',
    badge: 'Our Services',
  },
  'site-work': {
    title: 'Work & Portfolio Manager',
    subtitle: 'Add, edit, categorize, or delete featured case studies and campaign cards on the Our Work section.',
    badge: 'Our Work',
  },
  'site-about': {
    title: 'About & Ethos Manager',
    subtitle: 'Manage About section copy, interactive accordion pillars, team photography, and floating callout cards.',
    badge: 'Why Cinecraft',
  },
  'site-studios': {
    title: 'Studios & Equipments Manager',
    subtitle: 'Control the Cinecraft Studios showcase banner and every rental equipment package on /equipments.',
    badge: 'Studios & /equipments',
  },
  'site-footer': {
    title: 'Footer, CTA & Contact Manager',
    subtitle: 'Manage the booking callout banner, WhatsApp number, studio address, quick links, and social media profiles.',
    badge: 'Footer & Contact',
  },
};

// Reusable Media Input supporting direct File Upload OR URL/Path
const MediaPickerInput: React.FC<{
  label: string;
  value: string;
  section: string;
  itemKey: string;
  accept?: string;
  onChange: (newUrl: string) => void;
}> = ({ label, value, section, itemKey, accept = 'image/*', onChange }) => {
  const [uploading, setUploading] = useState(false);
  const inputId = `media-up-${section}-${itemKey}-${Math.random().toString(36).slice(2, 7)}`;
  const isVideo = accept.includes('video') || value.endsWith('.webm') || value.endsWith('.mp4');

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await apiUploadAssetFile(file, section, itemKey, file.name, '16:9');
      if (res.asset?.url) {
        onChange(res.asset.url);
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <label className="adm-form-label" style={{ marginBottom: 0 }}>
        {label}
      </label>
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        {value && !isVideo && (
          <img
            src={getAssetDisplayUrl(value)}
            alt={label}
            style={{
              width: '48px',
              height: '38px',
              objectFit: 'cover',
              borderRadius: '6px',
              border: '1px solid var(--adm-border)',
              flexShrink: 0,
              background: '#0a0a0c',
            }}
            onError={(e) => {
              (e.target as HTMLImageElement).style.opacity = '0.3';
            }}
          />
        )}
        <input
          type="text"
          className="adm-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/media/... or https://..."
        />
        <input id={inputId} type="file" accept={accept} onChange={handleFile} style={{ display: 'none' }} />
        <button
          type="button"
          className="adm-btn adm-btn-secondary"
          style={{ whiteSpace: 'nowrap', padding: '9px 12px', fontSize: '12px' }}
          onClick={() => document.getElementById(inputId)?.click()}
          disabled={uploading}
        >
          {uploading ? 'Uploading...' : '📁 Upload'}
        </button>
      </div>
    </div>
  );
};

export const PublicPagesManager: React.FC<PublicPagesManagerProps> = ({ sectionKey, onSwitchSection }) => {
  const { content, updateContent, resetContentToDefaults } = usePublicContent();
  const [draft, setDraft] = useState<PublicSiteContent>(content);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Sync draft when remote updates arrive
  useEffect(() => {
    setDraft(content);
  }, [content]);

  // Ephemeral Add/Edit Helpers
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newEquipCategory, setNewEquipCategory] = useState('');
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editingEquipId, setEditingEquipId] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  // Auto-save helper or explicit publish button
  const commitChanges = async (nextDraft: PublicSiteContent, successMsg?: string) => {
    setDraft(nextDraft);
    setSaving(true);
    const res = await updateContent(nextDraft, true);
    setSaving(false);
    if (successMsg) {
      notify(res.isLive ? `${successMsg} (Synced to Cloud)` : `${successMsg} (Saved Live)`);
    }
  };

  const handlePublish = async () => {
    await commitChanges(draft, `Published ${SECTION_META[sectionKey].badge} changes to live website!`);
  };

  const moveItem = <T,>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= arr.length) return arr;
    const copy = [...arr];
    const [removed] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, removed);
    return copy;
  };

  const meta = SECTION_META[sectionKey];

  return (
    <div className="adm-view-container">
      {/* Top Header Bar */}
      <div className="adm-view-header">
        <div className="adm-view-title">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
            <span className="hr-kpi-pill blue">{meta.badge}</span>
            <span style={{ fontSize: '12px', color: '#10b981', fontWeight: 600 }}>● Live Site Synced</span>
          </div>
          <h1>{meta.title}</h1>
          <p>{meta.subtitle}</p>
        </div>

        <div className="adm-topbar-actions">
          <button
            type="button"
            className="adm-btn adm-btn-secondary"
            onClick={async () => {
              if (!window.confirm('Restore all public website sections to original default copy & items?')) return;
              await resetContentToDefaults();
              notify('Restored all public pages to defaults');
            }}
          >
            ↺ Reset Defaults
          </button>
          <button type="button" className="adm-btn adm-btn-primary" onClick={handlePublish} disabled={saving}>
            {saving ? 'Publishing...' : '💾 Publish to Live Website'}
          </button>
        </div>
      </div>

      {/* Quick Sub-navigation strip */}
      {onSwitchSection && (
        <div className="adm-tabs" style={{ flexWrap: 'wrap' }}>
          {(Object.keys(SECTION_META) as PublicSectionSlug[]).map((slug) => (
            <button
              key={slug}
              className={`adm-tab-btn ${sectionKey === slug ? 'active' : ''}`}
              onClick={() => onSwitchSection(slug)}
            >
              {SECTION_META[slug].badge}
            </button>
          ))}
        </div>
      )}

      {toast && <div className="hr-toast-banner">✓ {toast}</div>}

      {/* ===================================================================== */}
      {/* 1. HERO & SHOWREEL MANAGER                                            */}
      {/* ===================================================================== */}
      {sectionKey === 'site-hero' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Hero Headlines */}
          <div className="adm-card">
            <div className="adm-card-header">
              <h3>Hero Split Headlines & Centerpiece Logo Text</h3>
            </div>
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                <div>
                  <label className="adm-form-label">Top Display Line</label>
                  <input
                    className="adm-input"
                    value={draft.hero.line1}
                    onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, line1: e.target.value } })}
                  />
                </div>
                <div>
                  <label className="adm-form-label">Middle Script Highlight</label>
                  <input
                    className="adm-input"
                    value={draft.hero.scriptWord}
                    onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, scriptWord: e.target.value } })}
                  />
                </div>
                <div>
                  <label className="adm-form-label">Bottom Display Line</label>
                  <input
                    className="adm-input"
                    value={draft.hero.line3}
                    onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, line3: e.target.value } })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div>
                  <label className="adm-form-label">Giant Script Prefix (Orange)</label>
                  <input
                    className="adm-input"
                    value={draft.hero.brandPrefix}
                    onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, brandPrefix: e.target.value } })}
                  />
                </div>
                <div>
                  <label className="adm-form-label">Giant Heading Suffix</label>
                  <input
                    className="adm-input"
                    value={draft.hero.brandSuffix}
                    onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, brandSuffix: e.target.value } })}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Hero Slideshow Images CRUD */}
          <div className="adm-card">
            <div className="adm-card-header">
              <div>
                <h3 style={{ margin: 0 }}>Hero Background Slideshow ({draft.hero.slides.length} Photos)</h3>
                <span style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                  Auto-crossfades every 4.5 seconds in the left hero card
                </span>
              </div>
              <button
                type="button"
                className="adm-btn adm-btn-primary"
                onClick={() => {
                  const newSlide: HeroSlideItem = {
                    id: `slide-${Date.now()}`,
                    src: '/media/VHP07150.webp',
                    alt: 'New Cinecraft Hero Visual',
                  };
                  setDraft({ ...draft, hero: { ...draft.hero, slides: [newSlide, ...draft.hero.slides] } });
                }}
              >
                + Add Hero Photo
              </button>
            </div>
            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {draft.hero.slides.map((slide, idx) => (
                <div
                  key={slide.id || idx}
                  className="hr-inbox-row"
                  style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr auto', gap: '12px', alignItems: 'end' }}
                >
                  <MediaPickerInput
                    label={`Slide #${idx + 1} Image Source`}
                    value={slide.src}
                    section="hero"
                    itemKey={slide.id || `slide-${idx}`}
                    onChange={(url) => {
                      const next = [...draft.hero.slides];
                      next[idx] = { ...next[idx], src: url };
                      setDraft({ ...draft, hero: { ...draft.hero, slides: next } });
                    }}
                  />
                  <div>
                    <label className="adm-form-label" style={{ marginBottom: '8px' }}>Alt Description</label>
                    <input
                      className="adm-input"
                      value={slide.alt}
                      onChange={(e) => {
                        const next = [...draft.hero.slides];
                        next[idx] = { ...next[idx], alt: e.target.value };
                        setDraft({ ...draft, hero: { ...draft.hero, slides: next } });
                      }}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary"
                      style={{ padding: '8px 10px' }}
                      onClick={() =>
                        setDraft({ ...draft, hero: { ...draft.hero, slides: moveItem(draft.hero.slides, idx, -1) } })
                      }
                      title="Move Up"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary"
                      style={{ padding: '8px 10px' }}
                      onClick={() =>
                        setDraft({ ...draft, hero: { ...draft.hero, slides: moveItem(draft.hero.slides, idx, 1) } })
                      }
                      title="Move Down"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn-outline-danger"
                      style={{ padding: '8px 12px' }}
                      disabled={draft.hero.slides.length <= 1}
                      onClick={() => {
                        const next = draft.hero.slides.filter((_, i) => i !== idx);
                        setDraft({ ...draft, hero: { ...draft.hero, slides: next } });
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Showreel Video & Statement Section */}
          <div className="adm-card">
            <div className="adm-card-header">
              <h3>Showreel Video &amp; Statement Copy</h3>
            </div>
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <MediaPickerInput
                  label="Showreel Video Source (.webm / .mp4)"
                  value={draft.showreel.videoUrl}
                  section="showreel"
                  itemKey="showreel_video"
                  accept="video/*"
                  onChange={(url) => setDraft({ ...draft, showreel: { ...draft.showreel, videoUrl: url } })}
                />
                <MediaPickerInput
                  label="Showreel Fallback Poster Image"
                  value={draft.showreel.posterUrl}
                  section="showreel"
                  itemKey="showreel_poster"
                  onChange={(url) => setDraft({ ...draft, showreel: { ...draft.showreel, posterUrl: url } })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 0.7fr', gap: '12px' }}>
                <div>
                  <label className="adm-form-label">Statement Part 1</label>
                  <input
                    className="adm-input"
                    value={draft.showreel.statementStart}
                    onChange={(e) => setDraft({ ...draft, showreel: { ...draft.showreel, statementStart: e.target.value } })}
                  />
                </div>
                <div>
                  <label className="adm-form-label">Highlight Script Word 1</label>
                  <input
                    className="adm-input"
                    value={draft.showreel.highlightWord1}
                    onChange={(e) => setDraft({ ...draft, showreel: { ...draft.showreel, highlightWord1: e.target.value } })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 0.7fr', gap: '12px' }}>
                <div>
                  <label className="adm-form-label">Statement Part 2</label>
                  <textarea
                    rows={2}
                    className="adm-textarea"
                    value={draft.showreel.statementMiddle}
                    onChange={(e) => setDraft({ ...draft, showreel: { ...draft.showreel, statementMiddle: e.target.value } })}
                  />
                </div>
                <div>
                  <label className="adm-form-label">Highlight Script Word 2</label>
                  <input
                    className="adm-input"
                    value={draft.showreel.highlightWord2}
                    onChange={(e) => setDraft({ ...draft, showreel: { ...draft.showreel, highlightWord2: e.target.value } })}
                  />
                </div>
              </div>

              <div>
                <label className="adm-form-label">Statement Closing Phrase</label>
                <input
                  className="adm-input"
                  value={draft.showreel.statementEnd}
                  onChange={(e) => setDraft({ ...draft, showreel: { ...draft.showreel, statementEnd: e.target.value } })}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 2. SERVICES STACK MANAGER                                             */}
      {/* ===================================================================== */}
      {sectionKey === 'site-services' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="adm-card">
            <div className="adm-card-header">
              <h3>Services Section Header &amp; Buttons</h3>
            </div>
            <div style={{ padding: '24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
              <div>
                <label className="adm-form-label">Script Eyebrow</label>
                <input
                  className="adm-input"
                  value={draft.services.eyebrow}
                  onChange={(e) => setDraft({ ...draft, services: { ...draft.services, eyebrow: e.target.value } })}
                />
              </div>
              <div>
                <label className="adm-form-label">Main Section Title</label>
                <input
                  className="adm-input"
                  value={draft.services.title}
                  onChange={(e) => setDraft({ ...draft, services: { ...draft.services, title: e.target.value } })}
                />
              </div>
              <div>
                <label className="adm-form-label">Primary Pill Button</label>
                <input
                  className="adm-input"
                  value={draft.services.ctaText}
                  onChange={(e) => setDraft({ ...draft, services: { ...draft.services, ctaText: e.target.value } })}
                />
              </div>
              <div>
                <label className="adm-form-label">Equipments Button Label</label>
                <input
                  className="adm-input"
                  value={draft.services.equipmentsBtnText}
                  onChange={(e) => setDraft({ ...draft, services: { ...draft.services, equipmentsBtnText: e.target.value } })}
                />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label className="adm-form-label">Section Summary Copy</label>
                <textarea
                  rows={2}
                  className="adm-textarea"
                  value={draft.services.subtitle}
                  onChange={(e) => setDraft({ ...draft, services: { ...draft.services, subtitle: e.target.value } })}
                />
              </div>
            </div>
          </div>

          {/* Service Cards List + Add/Edit/Delete */}
          <div className="adm-card">
            <div className="adm-card-header">
              <div>
                <h3 style={{ margin: 0 }}>Service Cards Deck ({draft.services.items.length} Services)</h3>
                <span style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                  Each card appears in the stacked interactive deck and opens a detail modal on click
                </span>
              </div>
              <button
                type="button"
                className="adm-btn adm-btn-primary"
                onClick={() => {
                  const id = `service-${Date.now()}`;
                  const item: ServiceCardItem = {
                    id,
                    title: 'NEW PRODUCTION SERVICE',
                    image: '/media/services/cinematography.jpg',
                    description: 'Describe this creative service offering and production expertise.',
                    deliverables: ['4K Master Deliverables', 'Full Crew Support'],
                  };
                  setDraft({ ...draft, services: { ...draft.services, items: [item, ...draft.services.items] } });
                  setEditingServiceId(id);
                }}
              >
                + Add New Service
              </button>
            </div>

            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {draft.services.items.map((srv, idx) => {
                const isExpanded = editingServiceId === srv.id;
                return (
                  <div key={srv.id} className="hr-feed-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <img
                          src={getAssetDisplayUrl(srv.image)}
                          alt={srv.title}
                          style={{ width: '56px', height: '42px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--adm-border)' }}
                        />
                        <div>
                          <strong style={{ fontSize: '14.5px' }}>
                            #{idx + 1} {srv.title}
                          </strong>
                          <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                            {srv.deliverables.length} deliverables • {srv.description.slice(0, 75)}...
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          className="adm-btn adm-btn-secondary"
                          style={{ padding: '6px 10px' }}
                          onClick={() =>
                            setDraft({ ...draft, services: { ...draft.services, items: moveItem(draft.services.items, idx, -1) } })
                          }
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-secondary"
                          style={{ padding: '6px 10px' }}
                          onClick={() =>
                            setDraft({ ...draft, services: { ...draft.services, items: moveItem(draft.services.items, idx, 1) } })
                          }
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-secondary"
                          style={{ padding: '6px 12px' }}
                          onClick={() => setEditingServiceId(isExpanded ? null : srv.id)}
                        >
                          {isExpanded ? 'Done Editing' : '✎ Edit'}
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-outline-danger"
                          style={{ padding: '6px 12px' }}
                          disabled={draft.services.items.length <= 1}
                          onClick={() => {
                            const next = draft.services.items.filter((_, i) => i !== idx);
                            setDraft({ ...draft, services: { ...draft.services, items: next } });
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--adm-border)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '12px' }}>
                          <div>
                            <label className="adm-form-label">Service Title</label>
                            <input
                              className="adm-input"
                              value={srv.title}
                              onChange={(e) => {
                                const next = [...draft.services.items];
                                next[idx] = { ...next[idx], title: e.target.value };
                                setDraft({ ...draft, services: { ...draft.services, items: next } });
                              }}
                            />
                          </div>
                          <MediaPickerInput
                            label="Cover Image"
                            value={srv.image}
                            section="services"
                            itemKey={srv.id}
                            onChange={(url) => {
                              const next = [...draft.services.items];
                              next[idx] = { ...next[idx], image: url };
                              setDraft({ ...draft, services: { ...draft.services, items: next } });
                            }}
                          />
                        </div>

                        <div>
                          <label className="adm-form-label">Description</label>
                          <textarea
                            rows={2}
                            className="adm-textarea"
                            value={srv.description}
                            onChange={(e) => {
                              const next = [...draft.services.items];
                              next[idx] = { ...next[idx], description: e.target.value };
                              setDraft({ ...draft, services: { ...draft.services, items: next } });
                            }}
                          />
                        </div>

                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                            <label className="adm-form-label" style={{ margin: 0 }}>Key Deliverables</label>
                            <button
                              type="button"
                              className="adm-btn adm-btn-secondary"
                              style={{ padding: '4px 10px', fontSize: '11.5px' }}
                              onClick={() => {
                                const next = [...draft.services.items];
                                next[idx] = { ...next[idx], deliverables: [...next[idx].deliverables, 'New Deliverable'] };
                                setDraft({ ...draft, services: { ...draft.services, items: next } });
                              }}
                            >
                              + Add Deliverable
                            </button>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                            {srv.deliverables.map((del, dIdx) => (
                              <div key={dIdx} style={{ display: 'flex', gap: '6px' }}>
                                <input
                                  className="adm-input"
                                  value={del}
                                  onChange={(e) => {
                                    const next = [...draft.services.items];
                                    const dels = [...next[idx].deliverables];
                                    dels[dIdx] = e.target.value;
                                    next[idx] = { ...next[idx], deliverables: dels };
                                    setDraft({ ...draft, services: { ...draft.services, items: next } });
                                  }}
                                />
                                <button
                                  type="button"
                                  className="adm-btn adm-btn-outline-danger"
                                  style={{ padding: '4px 10px' }}
                                  onClick={() => {
                                    const next = [...draft.services.items];
                                    next[idx] = {
                                      ...next[idx],
                                      deliverables: next[idx].deliverables.filter((_, di) => di !== dIdx),
                                    };
                                    setDraft({ ...draft, services: { ...draft.services, items: next } });
                                  }}
                                >
                                  ✕
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 3. WORK / PORTFOLIO MANAGER                                           */}
      {/* ===================================================================== */}
      {sectionKey === 'site-work' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Heading & Categories Filter Manager */}
          <div className="adm-card">
            <div className="adm-card-header">
              <h3>Work Header &amp; Filter Categories</h3>
            </div>
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div>
                  <label className="adm-form-label">Script Eyebrow</label>
                  <input
                    className="adm-input"
                    value={draft.work.eyebrow}
                    onChange={(e) => setDraft({ ...draft, work: { ...draft.work, eyebrow: e.target.value } })}
                  />
                </div>
                <div>
                  <label className="adm-form-label">Main Section Title</label>
                  <input
                    className="adm-input"
                    value={draft.work.title}
                    onChange={(e) => setDraft({ ...draft, work: { ...draft.work, title: e.target.value } })}
                  />
                </div>
              </div>

              <div>
                <label className="adm-form-label">Sidebar Category Filters</label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  {draft.work.categories.map((cat) => (
                    <span
                      key={cat}
                      className="hr-kpi-pill blue"
                      style={{ padding: '6px 12px', fontSize: '12px', gap: '8px' }}
                    >
                      {cat}
                      {cat !== 'All' && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              work: { ...draft.work, categories: draft.work.categories.filter((c) => c !== cat) },
                            })
                          }
                          style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontWeight: 700 }}
                        >
                          ✕
                        </button>
                      )}
                    </span>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '8px', maxWidth: '380px' }}>
                  <input
                    className="adm-input"
                    placeholder="Add category tag (e.g. Motorsports)"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                  />
                  <button
                    type="button"
                    className="adm-btn adm-btn-secondary"
                    onClick={() => {
                      const clean = newCategoryName.trim();
                      if (!clean || draft.work.categories.includes(clean)) return;
                      setDraft({ ...draft, work: { ...draft.work, categories: [...draft.work.categories, clean] } });
                      setNewCategoryName('');
                    }}
                  >
                    + Add
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Projects Showcase CRUD */}
          <div className="adm-card">
            <div className="adm-card-header">
              <div>
                <h3 style={{ margin: 0 }}>Featured Projects Stack ({draft.work.projects.length} Campaigns)</h3>
                <span style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                  Full-bleed campaign showcase cards displayed on Our Work
                </span>
              </div>
              <button
                type="button"
                className="adm-btn adm-btn-primary"
                onClick={() => {
                  const id = `project-${Date.now()}`;
                  const item: WorkProjectItem = {
                    id,
                    title: 'NEW FEATURED CAMPAIGN',
                    stencilTitle: 'NEW FILM',
                    category: 'Commercial Production & Drones',
                    image: '/media/work/Valley.webp',
                    client: 'Brand Client Name',
                    services: ['Commercials', 'Drones'],
                    description: 'Full overview of production scope, cinema rigs used, and creative highlights.',
                  };
                  setDraft({ ...draft, work: { ...draft.work, projects: [item, ...draft.work.projects] } });
                  setEditingProjectId(id);
                }}
              >
                + Add Project Case Study
              </button>
            </div>

            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {draft.work.projects.map((proj, idx) => {
                const isExpanded = editingProjectId === proj.id;
                return (
                  <div key={proj.id} className="hr-feed-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <img
                          src={getAssetDisplayUrl(proj.image)}
                          alt={proj.title}
                          style={{ width: '64px', height: '44px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--adm-border)' }}
                        />
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <strong style={{ fontSize: '14.5px' }}>{proj.title}</strong>
                            <span className="hr-kpi-pill amber">{proj.stencilTitle}</span>
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                            {proj.client} • Tags: {proj.services.join(', ')}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          className="adm-btn adm-btn-secondary"
                          style={{ padding: '6px 10px' }}
                          onClick={() =>
                            setDraft({ ...draft, work: { ...draft.work, projects: moveItem(draft.work.projects, idx, -1) } })
                          }
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-secondary"
                          style={{ padding: '6px 10px' }}
                          onClick={() =>
                            setDraft({ ...draft, work: { ...draft.work, projects: moveItem(draft.work.projects, idx, 1) } })
                          }
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-secondary"
                          style={{ padding: '6px 12px' }}
                          onClick={() => setEditingProjectId(isExpanded ? null : proj.id)}
                        >
                          {isExpanded ? 'Done Editing' : '✎ Edit'}
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-outline-danger"
                          style={{ padding: '6px 12px' }}
                          disabled={draft.work.projects.length <= 1}
                          onClick={() => {
                            const next = draft.work.projects.filter((_, i) => i !== idx);
                            setDraft({ ...draft, work: { ...draft.work, projects: next } });
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--adm-border)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                          <div>
                            <label className="adm-form-label">Campaign Title</label>
                            <input
                              className="adm-input"
                              value={proj.title}
                              onChange={(e) => {
                                const next = [...draft.work.projects];
                                next[idx] = { ...next[idx], title: e.target.value };
                                setDraft({ ...draft, work: { ...draft.work, projects: next } });
                              }}
                            />
                          </div>
                          <div>
                            <label className="adm-form-label">Giant Stencil Text (Gold)</label>
                            <input
                              className="adm-input"
                              value={proj.stencilTitle}
                              onChange={(e) => {
                                const next = [...draft.work.projects];
                                next[idx] = { ...next[idx], stencilTitle: e.target.value };
                                setDraft({ ...draft, work: { ...draft.work, projects: next } });
                              }}
                            />
                          </div>
                          <div>
                            <label className="adm-form-label">Client Name</label>
                            <input
                              className="adm-input"
                              value={proj.client}
                              onChange={(e) => {
                                const next = [...draft.work.projects];
                                next[idx] = { ...next[idx], client: e.target.value };
                                setDraft({ ...draft, work: { ...draft.work, projects: next } });
                              }}
                            />
                          </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '12px' }}>
                          <div>
                            <label className="adm-form-label">Subtitle / Category Line</label>
                            <input
                              className="adm-input"
                              value={proj.category}
                              onChange={(e) => {
                                const next = [...draft.work.projects];
                                next[idx] = { ...next[idx], category: e.target.value };
                                setDraft({ ...draft, work: { ...draft.work, projects: next } });
                              }}
                            />
                          </div>
                          <MediaPickerInput
                            label="Campaign Banner Photo"
                            value={proj.image}
                            section="work"
                            itemKey={proj.id}
                            onChange={(url) => {
                              const next = [...draft.work.projects];
                              next[idx] = { ...next[idx], image: url };
                              setDraft({ ...draft, work: { ...draft.work, projects: next } });
                            }}
                          />
                        </div>

                        <div>
                          <label className="adm-form-label">Filter Category Tags (Comma Separated)</label>
                          <input
                            className="adm-input"
                            value={proj.services.join(', ')}
                            onChange={(e) => {
                              const next = [...draft.work.projects];
                              next[idx] = {
                                ...next[idx],
                                services: e.target.value
                                  .split(',')
                                  .map((s) => s.trim())
                                  .filter(Boolean),
                              };
                              setDraft({ ...draft, work: { ...draft.work, projects: next } });
                            }}
                          />
                        </div>

                        <div>
                          <label className="adm-form-label">Full Case Study Description</label>
                          <textarea
                            rows={3}
                            className="adm-textarea"
                            value={proj.description}
                            onChange={(e) => {
                              const next = [...draft.work.projects];
                              next[idx] = { ...next[idx], description: e.target.value };
                              setDraft({ ...draft, work: { ...draft.work, projects: next } });
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 4. ABOUT / WHY CINECRAFT MANAGER                                      */}
      {/* ===================================================================== */}
      {sectionKey === 'site-about' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="adm-card">
            <div className="adm-card-header">
              <h3>About Section Narrative &amp; Team Visual</h3>
            </div>
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: '14px' }}>
                <div>
                  <label className="adm-form-label">Script Eyebrow</label>
                  <input
                    className="adm-input"
                    value={draft.about.eyebrow}
                    onChange={(e) => setDraft({ ...draft, about: { ...draft.about, eyebrow: e.target.value } })}
                  />
                </div>
                <div>
                  <label className="adm-form-label">Main Section Title</label>
                  <input
                    className="adm-input"
                    value={draft.about.title}
                    onChange={(e) => setDraft({ ...draft, about: { ...draft.about, title: e.target.value } })}
                  />
                </div>
              </div>

              <div>
                <label className="adm-form-label">Agency Ethos Narrative</label>
                <textarea
                  rows={3}
                  className="adm-textarea"
                  value={draft.about.description}
                  onChange={(e) => setDraft({ ...draft, about: { ...draft.about, description: e.target.value } })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <MediaPickerInput
                  label="Right Side Team Photo"
                  value={draft.about.teamImage}
                  section="about"
                  itemKey="about_team_image"
                  onChange={(url) => setDraft({ ...draft, about: { ...draft.about, teamImage: url } })}
                />
                <div>
                  <label className="adm-form-label">Overlay Card Headline</label>
                  <input
                    className="adm-input"
                    value={draft.about.badgeTitle}
                    onChange={(e) => setDraft({ ...draft, about: { ...draft.about, badgeTitle: e.target.value } })}
                  />
                </div>
              </div>

              <div>
                <label className="adm-form-label">Overlay Card Subtext</label>
                <input
                  className="adm-input"
                  value={draft.about.badgeDescription}
                  onChange={(e) => setDraft({ ...draft, about: { ...draft.about, badgeDescription: e.target.value } })}
                />
              </div>
            </div>
          </div>

          {/* Accordion Value Cards CRUD */}
          <div className="adm-card">
            <div className="adm-card-header">
              <div>
                <h3 style={{ margin: 0 }}>Ethos Accordion Value Cards ({draft.about.values.length} Pillars)</h3>
                <span style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                  Interactive expandable cards shown on the left side of Why Cinecraft
                </span>
              </div>
              <button
                type="button"
                className="adm-btn adm-btn-primary"
                onClick={() => {
                  const newVal: AboutValueItem = {
                    id: `val-${Date.now()}`,
                    title: 'New Core Value',
                    subtitle: 'Key differentiator tagline',
                    description: 'Describe why brands choose CineCraft Media for full-spectrum production.',
                  };
                  setDraft({ ...draft, about: { ...draft.about, values: [...draft.about.values, newVal] } });
                }}
              >
                + Add Value Pillar
              </button>
            </div>

            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {draft.about.values.map((val, idx) => (
                <div key={val.id} className="hr-feed-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <input
                      className="adm-input"
                      placeholder="Card Title"
                      value={val.title}
                      onChange={(e) => {
                        const next = [...draft.about.values];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setDraft({ ...draft, about: { ...draft.about, values: next } });
                      }}
                    />
                    <input
                      className="adm-input"
                      placeholder="Card Subtitle"
                      value={val.subtitle}
                      onChange={(e) => {
                        const next = [...draft.about.values];
                        next[idx] = { ...next[idx], subtitle: e.target.value };
                        setDraft({ ...draft, about: { ...draft.about, values: next } });
                      }}
                    />
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary"
                      onClick={() =>
                        setDraft({ ...draft, about: { ...draft.about, values: moveItem(draft.about.values, idx, -1) } })
                      }
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn-outline-danger"
                      disabled={draft.about.values.length <= 1}
                      onClick={() =>
                        setDraft({ ...draft, about: { ...draft.about, values: draft.about.values.filter((_, i) => i !== idx) } })
                      }
                    >
                      Delete
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    className="adm-textarea"
                    value={val.description}
                    onChange={(e) => {
                      const next = [...draft.about.values];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setDraft({ ...draft, about: { ...draft.about, values: next } });
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 5. STUDIOS & EQUIPMENTS PAGE MANAGER                                  */}
      {/* ===================================================================== */}
      {sectionKey === 'site-studios' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Studios Banner */}
          <div className="adm-card">
            <div className="adm-card-header">
              <h3>Cinecraft Studios Commercial Banner (Home Section)</h3>
            </div>
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label className="adm-form-label">Studios Banner Headline</label>
                <input
                  className="adm-input"
                  value={draft.studios.title}
                  onChange={(e) => setDraft({ ...draft, studios: { ...draft.studios, title: e.target.value } })}
                />
              </div>
              <div>
                <label className="adm-form-label">Studios Description</label>
                <textarea
                  rows={3}
                  className="adm-textarea"
                  value={draft.studios.subtitle}
                  onChange={(e) => setDraft({ ...draft, studios: { ...draft.studios, subtitle: e.target.value } })}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.5fr', gap: '12px' }}>
                <div>
                  <label className="adm-form-label">Button Label</label>
                  <input
                    className="adm-input"
                    value={draft.studios.ctaText}
                    onChange={(e) => setDraft({ ...draft, studios: { ...draft.studios, ctaText: e.target.value } })}
                  />
                </div>
                <div>
                  <label className="adm-form-label">Button Target URL</label>
                  <input
                    className="adm-input"
                    value={draft.studios.ctaLink}
                    onChange={(e) => setDraft({ ...draft, studios: { ...draft.studios, ctaLink: e.target.value } })}
                  />
                </div>
                <MediaPickerInput
                  label="Studios Featured Photo"
                  value={draft.studios.image}
                  section="studios"
                  itemKey="studios_featured"
                  onChange={(url) => setDraft({ ...draft, studios: { ...draft.studios, image: url } })}
                />
              </div>
            </div>
          </div>

          {/* Equipments Page Header & Categories */}
          <div className="adm-card">
            <div className="adm-card-header">
              <h3>/equipments Page Header &amp; Filter Categories</h3>
            </div>
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr 0.8fr', gap: '12px' }}>
                <div>
                  <label className="adm-form-label">Eyebrow Script</label>
                  <input
                    className="adm-input"
                    value={draft.equipments.eyebrow}
                    onChange={(e) => setDraft({ ...draft, equipments: { ...draft.equipments, eyebrow: e.target.value } })}
                  />
                </div>
                <div>
                  <label className="adm-form-label">Main Hero Title</label>
                  <input
                    className="adm-input"
                    value={draft.equipments.title}
                    onChange={(e) => setDraft({ ...draft, equipments: { ...draft.equipments, title: e.target.value } })}
                  />
                </div>
                <div>
                  <label className="adm-form-label">WhatsApp Phone (e.g. 919370466245)</label>
                  <input
                    className="adm-input"
                    value={draft.equipments.whatsappNumber}
                    onChange={(e) => setDraft({ ...draft, equipments: { ...draft.equipments, whatsappNumber: e.target.value } })}
                  />
                </div>
              </div>

              <div>
                <label className="adm-form-label">Equipments Page Subtitle</label>
                <textarea
                  rows={2}
                  className="adm-textarea"
                  value={draft.equipments.subtitle}
                  onChange={(e) => setDraft({ ...draft, equipments: { ...draft.equipments, subtitle: e.target.value } })}
                />
              </div>

              <div>
                <label className="adm-form-label">Equipment Category Tabs</label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  {draft.equipments.categories.map((cat) => (
                    <span key={cat} className="hr-kpi-pill green" style={{ padding: '6px 12px', gap: '8px' }}>
                      {cat}
                      {cat !== 'All' && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              equipments: {
                                ...draft.equipments,
                                categories: draft.equipments.categories.filter((c) => c !== cat),
                              },
                            })
                          }
                          style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontWeight: 700 }}
                        >
                          ✕
                        </button>
                      )}
                    </span>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '8px', maxWidth: '360px' }}>
                  <input
                    className="adm-input"
                    placeholder="Add category (e.g. Grip Trucks)"
                    value={newEquipCategory}
                    onChange={(e) => setNewEquipCategory(e.target.value)}
                  />
                  <button
                    type="button"
                    className="adm-btn adm-btn-secondary"
                    onClick={() => {
                      const clean = newEquipCategory.trim();
                      if (!clean || draft.equipments.categories.includes(clean)) return;
                      setDraft({
                        ...draft,
                        equipments: { ...draft.equipments, categories: [...draft.equipments.categories, clean] },
                      });
                      setNewEquipCategory('');
                    }}
                  >
                    + Add
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Equipment Packages CRUD */}
          <div className="adm-card">
            <div className="adm-card-header">
              <div>
                <h3 style={{ margin: 0 }}>Rental Equipment Packages ({draft.equipments.items.length} Kits)</h3>
                <span style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                  Add, edit specs, change photos, or delete gear packages listed on /equipments
                </span>
              </div>
              <button
                type="button"
                className="adm-btn adm-btn-primary"
                onClick={() => {
                  const id = `eq-${Date.now()}`;
                  const item: EquipmentPackageItem = {
                    id,
                    title: 'NEW CINEMA GEAR KIT',
                    category: 'Cameras',
                    categoryLabel: 'Cinema Cameras',
                    image: '/media/equipments/camera.webp',
                    badge: 'Studio Ready',
                    specs: ['4K 120fps', 'Full Accessory Kit'],
                    description: 'Production-ready equipment package available for commercial and feature shoots.',
                    whatsappMessage: 'Hello Cinecraft Media! I want to inquire about renting the new cinema gear kit.',
                  };
                  setDraft({ ...draft, equipments: { ...draft.equipments, items: [item, ...draft.equipments.items] } });
                  setEditingEquipId(id);
                }}
              >
                + Add Equipment Package
              </button>
            </div>

            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {draft.equipments.items.map((eq, idx) => {
                const isExpanded = editingEquipId === eq.id;
                return (
                  <div key={eq.id} className="hr-feed-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <img
                          src={getAssetDisplayUrl(eq.image)}
                          alt={eq.title}
                          style={{ width: '56px', height: '42px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--adm-border)' }}
                        />
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <strong style={{ fontSize: '14px' }}>{eq.title}</strong>
                            <span className="hr-kpi-pill green">{eq.category}</span>
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                            {eq.badge} • {eq.specs.length} specs
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          className="adm-btn adm-btn-secondary"
                          style={{ padding: '6px 10px' }}
                          onClick={() =>
                            setDraft({ ...draft, equipments: { ...draft.equipments, items: moveItem(draft.equipments.items, idx, -1) } })
                          }
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-secondary"
                          style={{ padding: '6px 12px' }}
                          onClick={() => setEditingEquipId(isExpanded ? null : eq.id)}
                        >
                          {isExpanded ? 'Done Editing' : '✎ Edit'}
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-outline-danger"
                          style={{ padding: '6px 12px' }}
                          onClick={() => {
                            const next = draft.equipments.items.filter((_, i) => i !== idx);
                            setDraft({ ...draft, equipments: { ...draft.equipments, items: next } });
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--adm-border)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                          <div>
                            <label className="adm-form-label">Package Title</label>
                            <input
                              className="adm-input"
                              value={eq.title}
                              onChange={(e) => {
                                const next = [...draft.equipments.items];
                                next[idx] = { ...next[idx], title: e.target.value };
                                setDraft({ ...draft, equipments: { ...draft.equipments, items: next } });
                              }}
                            />
                          </div>
                          <div>
                            <label className="adm-form-label">Filter Category</label>
                            <select
                              className="adm-select"
                              value={eq.category}
                              onChange={(e) => {
                                const next = [...draft.equipments.items];
                                next[idx] = { ...next[idx], category: e.target.value };
                                setDraft({ ...draft, equipments: { ...draft.equipments, items: next } });
                              }}
                            >
                              {draft.equipments.categories
                                .filter((c) => c !== 'All')
                                .map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                            </select>
                          </div>
                          <div>
                            <label className="adm-form-label">Highlight Badge</label>
                            <input
                              className="adm-input"
                              value={eq.badge}
                              onChange={(e) => {
                                const next = [...draft.equipments.items];
                                next[idx] = { ...next[idx], badge: e.target.value };
                                setDraft({ ...draft, equipments: { ...draft.equipments, items: next } });
                              }}
                            />
                          </div>
                        </div>

                        <MediaPickerInput
                          label="Equipment Photo"
                          value={eq.image}
                          section="equipments"
                          itemKey={eq.id}
                          onChange={(url) => {
                            const next = [...draft.equipments.items];
                            next[idx] = { ...next[idx], image: url };
                            setDraft({ ...draft, equipments: { ...draft.equipments, items: next } });
                          }}
                        />

                        <div>
                          <label className="adm-form-label">Description</label>
                          <textarea
                            rows={2}
                            className="adm-textarea"
                            value={eq.description}
                            onChange={(e) => {
                              const next = [...draft.equipments.items];
                              next[idx] = { ...next[idx], description: e.target.value };
                              setDraft({ ...draft, equipments: { ...draft.equipments, items: next } });
                            }}
                          />
                        </div>

                        <div>
                          <label className="adm-form-label">Specs Tags (Comma Separated)</label>
                          <input
                            className="adm-input"
                            value={eq.specs.join(', ')}
                            onChange={(e) => {
                              const next = [...draft.equipments.items];
                              next[idx] = {
                                ...next[idx],
                                specs: e.target.value
                                  .split(',')
                                  .map((s) => s.trim())
                                  .filter(Boolean),
                              };
                              setDraft({ ...draft, equipments: { ...draft.equipments, items: next } });
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 6. FOOTER, CTA & CONTACT LINKS MANAGER                                */}
      {/* ===================================================================== */}
      {sectionKey === 'site-footer' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Callout Hero */}
          <div className="adm-card">
            <div className="adm-card-header">
              <h3>Footer Contact Callout Banner &amp; WhatsApp Routing</h3>
            </div>
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.8fr 0.8fr', gap: '12px' }}>
                <div>
                  <label className="adm-form-label">Callout Heading Prefix</label>
                  <input
                    className="adm-input"
                    value={draft.footer.calloutPrefix}
                    onChange={(e) => setDraft({ ...draft, footer: { ...draft.footer, calloutPrefix: e.target.value } })}
                  />
                </div>
                <div>
                  <label className="adm-form-label">Script Word</label>
                  <input
                    className="adm-input"
                    value={draft.footer.calloutScript}
                    onChange={(e) => setDraft({ ...draft, footer: { ...draft.footer, calloutScript: e.target.value } })}
                  />
                </div>
                <div>
                  <label className="adm-form-label">Heading Suffix</label>
                  <input
                    className="adm-input"
                    value={draft.footer.calloutSuffix}
                    onChange={(e) => setDraft({ ...draft, footer: { ...draft.footer, calloutSuffix: e.target.value } })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.5fr', gap: '12px' }}>
                <div>
                  <label className="adm-form-label">CTA Button Text</label>
                  <input
                    className="adm-input"
                    value={draft.footer.calloutBtnText}
                    onChange={(e) => setDraft({ ...draft, footer: { ...draft.footer, calloutBtnText: e.target.value } })}
                  />
                </div>
                <div>
                  <label className="adm-form-label">WhatsApp Phone</label>
                  <input
                    className="adm-input"
                    value={draft.footer.whatsappNumber}
                    onChange={(e) => setDraft({ ...draft, footer: { ...draft.footer, whatsappNumber: e.target.value } })}
                  />
                </div>
                <MediaPickerInput
                  label="Crew Thumbnail"
                  value={draft.footer.calloutThumbnail}
                  section="footer"
                  itemKey="footer_thumb"
                  onChange={(url) => setDraft({ ...draft, footer: { ...draft.footer, calloutThumbnail: url } })}
                />
              </div>
            </div>
          </div>

          {/* Address, Contact & Bio */}
          <div className="adm-card">
            <div className="adm-card-header">
              <h3>Studio Info, Email &amp; Legal Copy</h3>
            </div>
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label className="adm-form-label">Footer Agency Narrative</label>
                <textarea
                  rows={2}
                  className="adm-textarea"
                  value={draft.footer.tagline}
                  onChange={(e) => setDraft({ ...draft, footer: { ...draft.footer, tagline: e.target.value } })}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                <div>
                  <label className="adm-form-label">Location Column Heading</label>
                  <input
                    className="adm-input"
                    value={draft.footer.locationTitle}
                    onChange={(e) => setDraft({ ...draft, footer: { ...draft.footer, locationTitle: e.target.value } })}
                  />
                </div>
                <div>
                  <label className="adm-form-label">Studio Address</label>
                  <input
                    className="adm-input"
                    value={draft.footer.address}
                    onChange={(e) => setDraft({ ...draft, footer: { ...draft.footer, address: e.target.value } })}
                  />
                </div>
                <div>
                  <label className="adm-form-label">Contact Email</label>
                  <input
                    className="adm-input"
                    value={draft.footer.contactEmail}
                    onChange={(e) => setDraft({ ...draft, footer: { ...draft.footer, contactEmail: e.target.value } })}
                  />
                </div>
                <div>
                  <label className="adm-form-label">Copyright Text</label>
                  <input
                    className="adm-input"
                    value={draft.footer.copyrightText}
                    onChange={(e) => setDraft({ ...draft, footer: { ...draft.footer, copyrightText: e.target.value } })}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Quick Links & Social Profiles CRUD */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div className="adm-card">
              <div className="adm-card-header">
                <h3>Explore Quick Links</h3>
                <button
                  type="button"
                  className="adm-btn adm-btn-secondary"
                  style={{ padding: '5px 10px', fontSize: '12px' }}
                  onClick={() =>
                    setDraft({
                      ...draft,
                      footer: {
                        ...draft.footer,
                        quickLinks: [
                          ...draft.footer.quickLinks,
                          { id: `ql-${Date.now()}`, label: 'New Link', href: '#' },
                        ],
                      },
                    })
                  }
                >
                  + Add Link
                </button>
              </div>
              <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {draft.footer.quickLinks.map((lnk, idx) => (
                  <div key={lnk.id || idx} style={{ display: 'flex', gap: '8px' }}>
                    <input
                      className="adm-input"
                      placeholder="Label"
                      value={lnk.label}
                      onChange={(e) => {
                        const next = [...draft.footer.quickLinks];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setDraft({ ...draft, footer: { ...draft.footer, quickLinks: next } });
                      }}
                    />
                    <input
                      className="adm-input"
                      placeholder="#section or /path"
                      value={lnk.href}
                      onChange={(e) => {
                        const next = [...draft.footer.quickLinks];
                        next[idx] = { ...next[idx], href: e.target.value };
                        setDraft({ ...draft, footer: { ...draft.footer, quickLinks: next } });
                      }}
                    />
                    <button
                      type="button"
                      className="adm-btn adm-btn-outline-danger"
                      style={{ padding: '6px 10px' }}
                      onClick={() =>
                        setDraft({
                          ...draft,
                          footer: {
                            ...draft.footer,
                            quickLinks: draft.footer.quickLinks.filter((_, i) => i !== idx),
                          },
                        })
                      }
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="adm-card">
              <div className="adm-card-header">
                <h3>Social Media Profiles</h3>
                <button
                  type="button"
                  className="adm-btn adm-btn-secondary"
                  style={{ padding: '5px 10px', fontSize: '12px' }}
                  onClick={() =>
                    setDraft({
                      ...draft,
                      footer: {
                        ...draft.footer,
                        socialLinks: [
                          ...draft.footer.socialLinks,
                          { id: `soc-${Date.now()}`, platform: 'YouTube', url: 'https://youtube.com' },
                        ],
                      },
                    })
                  }
                >
                  + Add Social
                </button>
              </div>
              <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {draft.footer.socialLinks.map((soc, idx) => (
                  <div key={soc.id || idx} style={{ display: 'flex', gap: '8px' }}>
                    <input
                      className="adm-input"
                      placeholder="Platform (e.g. Instagram)"
                      value={soc.platform}
                      onChange={(e) => {
                        const next = [...draft.footer.socialLinks];
                        next[idx] = { ...next[idx], platform: e.target.value };
                        setDraft({ ...draft, footer: { ...draft.footer, socialLinks: next } });
                      }}
                    />
                    <input
                      className="adm-input"
                      placeholder="https://..."
                      value={soc.url}
                      onChange={(e) => {
                        const next = [...draft.footer.socialLinks];
                        next[idx] = { ...next[idx], url: e.target.value };
                        setDraft({ ...draft, footer: { ...draft.footer, socialLinks: next } });
                      }}
                    />
                    <button
                      type="button"
                      className="adm-btn adm-btn-outline-danger"
                      style={{ padding: '6px 10px' }}
                      onClick={() =>
                        setDraft({
                          ...draft,
                          footer: {
                            ...draft.footer,
                            socialLinks: draft.footer.socialLinks.filter((_, i) => i !== idx),
                          },
                        })
                      }
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
