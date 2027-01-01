import React, { useState, useEffect, useId } from 'react';
import {
  usePublicContent,
  type PublicSiteContent,
  type HeroSlideItem,
  type ServiceCardItem,
  type WorkProjectItem,
  type AboutValueItem,
  type PublicSocialItem,
  type TeamMemberCmsItem,
} from '../../context/PublicContentContext';
import { apiUploadAssetFile, apiGetPortalUsers, apiCreatePortalUser, getAssetDisplayUrl } from '../api';
import { hrApi } from '../hrApi';
import { SocialPlatformIcon } from '../../Components/Icons';
import { Save, Plus, Trash2, ArrowUp, ArrowDown, RefreshCw, Eye, EyeOff, User, Image as ImageIcon, X } from 'lucide-react';

export type PublicSectionSlug =
  | 'site-hero'
  | 'site-services'
  | 'site-work'
  | 'site-about'
  | 'site-team'
  | 'site-studios'
  | 'site-footer'
  | 'site-social';

interface PublicPagesManagerProps {
  sectionKey: PublicSectionSlug;
  onSwitchSection?: (nextSection: PublicSectionSlug) => void;
}

const SOCIAL_PLATFORMS = [
  { label: 'Instagram', defaultUrl: 'https://instagram.com/' },
  { label: 'LinkedIn', defaultUrl: 'https://linkedin.com/company/' },
  { label: 'YouTube', defaultUrl: 'https://youtube.com/@' },
  { label: 'X (Twitter)', defaultUrl: 'https://x.com/' },
  { label: 'Facebook', defaultUrl: 'https://facebook.com/' },
  { label: 'Vimeo', defaultUrl: 'https://vimeo.com/' },
  { label: 'Website', defaultUrl: 'https://cinecraftmedia.in' },
];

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
    title: 'Work & Events Showcase Manager',
    subtitle: 'Add, edit, or delete event case studies, event metadata, photo galleries, and video reels displayed on event pages.',
    badge: 'Events & Work',
  },
  'site-about': {
    title: 'About Us Section & Page (/about)',
    subtitle: 'Manage About Us copy, interactive ethos pillars, team photography, and technical capability cards shown on both Home and /about.',
    badge: 'About Us',
  },
  'site-team': {
    title: 'Team & Crew Section Manager',
    subtitle: 'Manage public Team members, upload admin photos, include all portal accounts, and choose per member whether to display their user profile image or admin-added photo.',
    badge: 'Public Team',
  },
  'site-studios': {
    title: 'Commercial Showcase Banner',
    subtitle: 'Control the commercial showcase headline, narrative, button CTA, and featured photograph.',
    badge: 'Showcase Banner',
  },
  'site-footer': {
    title: 'Footer, CTA & Contact Manager',
    subtitle: 'Manage the booking callout banner, WhatsApp number, studio address, quick links, and social media profiles.',
    badge: 'Footer & Contact',
  },
  'site-social': {
    title: 'Social Media Links Manager',
    subtitle: 'Add, update, reorder, or remove social profiles. Updates sync live to the respective icons & URLs on the public website.',
    badge: 'Social Media',
  },
};

// Reusable Media Input supporting direct File Upload OR URL/Path
const MediaPickerInput: React.FC<{
  label: string;
  value: string;
  section: string;
  itemKey: string;
  accept?: string;
  aspectRatio?: '16:9' | '9:16';
  placeholder?: string;
  helperText?: string;
  onChange: (newUrl: string) => void;
}> = ({
  label,
  value,
  section,
  itemKey,
  accept = 'image/*',
  aspectRatio = '16:9',
  placeholder = '/media/... or https://...',
  helperText,
  onChange,
}) => {
  const [uploading, setUploading] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const reactId = useId();
  const inputId = `media-up-${section}-${itemKey}-${reactId.replace(/:/g, '')}`;
  const isVideo =
    accept.includes('video') || /\.(webm|mp4|mov|m4v|ogv)(\?.*)?$/i.test(value || '');
  const isExternalEmbed = /youtube\.com|youtu\.be|vimeo\.com/i.test(value || '');

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadNotice(null);
    try {
      const res = await apiUploadAssetFile(file, section, itemKey, file.name, aspectRatio);
      if (res.asset?.url) {
        onChange(res.asset.url);
      }
      if (res.isLive === false && res.message) {
        setUploadNotice(res.message);
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <label className="adm-form-label" style={{ marginBottom: 0 }}>
          {label}
        </label>
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setUploadNotice(null);
            }}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--adm-text-subtle)',
              fontSize: '11px',
              cursor: 'pointer',
              padding: 0,
            }}
            title="Clear current media path"
          >
            Clear
          </button>
        )}
      </div>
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
          onChange={(e) => {
            setUploadNotice(null);
            onChange(e.target.value);
          }}
          placeholder={placeholder}
        />
        <input id={inputId} type="file" accept={accept} onChange={handleFile} style={{ display: 'none' }} />
        <button
          type="button"
          className="adm-btn adm-btn-secondary"
          style={{ whiteSpace: 'nowrap', padding: '9px 12px', fontSize: '12px' }}
          onClick={() => document.getElementById(inputId)?.click()}
          disabled={uploading}
        >
          {uploading ? 'Uploading...' : 'Upload'}
        </button>
      </div>
      {value && isVideo && !isExternalEmbed && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '8px 10px',
            borderRadius: '10px',
            border: '1px solid var(--adm-border)',
            background: 'var(--adm-surface-light)',
          }}
        >
          <video
            key={value}
            src={getAssetDisplayUrl(value)}
            muted
            loop
            autoPlay
            playsInline
            style={{
              width: aspectRatio === '9:16' ? '54px' : '96px',
              height: aspectRatio === '9:16' ? '96px' : '54px',
              objectFit: 'cover',
              borderRadius: '6px',
              background: '#000',
              flexShrink: 0,
            }}
          />
          <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)', wordBreak: 'break-all' }}>
            <strong style={{ color: 'var(--adm-text)', display: 'block', marginBottom: '2px' }}>
              {aspectRatio === '9:16' ? 'Mobile Portrait Preview (9:16)' : 'Desktop Landscape Preview (16:9)'}
            </strong>
            {value.startsWith('blob:')
              ? 'Local browser preview (temporary)'
              : value}
          </div>
        </div>
      )}
      {helperText && (
        <div style={{ fontSize: '11px', color: 'var(--adm-text-subtle)', lineHeight: 1.4 }}>{helperText}</div>
      )}
      {uploadNotice && (
        <div style={{ fontSize: '11px', color: '#f59e0b', lineHeight: 1.4 }}>{uploadNotice}</div>
      )}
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
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);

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
            <span style={{ fontSize: '12px', color: 'var(--adm-accent-blue, #055dff)', fontWeight: 600 }}>● Live Site Synced</span>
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
            {saving ? (
              'Publishing...'
            ) : (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Save size={15} strokeWidth={2} />
                Publish to Live Website
              </span>
            )}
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
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
                <div
                  style={{
                    padding: '16px',
                    borderRadius: '12px',
                    border: '1px solid var(--adm-border)',
                    background: 'var(--adm-surface-light)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: '13.5px', color: 'var(--adm-text)' }}>
                      Desktop Showreel (16:9 Landscape)
                    </strong>
                    <span className="hr-kpi-pill blue">Desktop</span>
                  </div>
                  <MediaPickerInput
                    label="Desktop Video Source (.webm / .mp4 / .mov)"
                    value={draft.showreel.videoUrl}
                    section="showreel"
                    itemKey="showreel_video"
                    accept="video/mp4,video/webm,video/quicktime,video/*"
                    aspectRatio="16:9"
                    onChange={(url) => setDraft({ ...draft, showreel: { ...draft.showreel, videoUrl: url } })}
                  />
                  <MediaPickerInput
                    label="Desktop Poster Image"
                    value={draft.showreel.posterUrl}
                    section="showreel"
                    itemKey="showreel_poster"
                    aspectRatio="16:9"
                    onChange={(url) => setDraft({ ...draft, showreel: { ...draft.showreel, posterUrl: url } })}
                  />
                </div>

                <div
                  style={{
                    padding: '16px',
                    borderRadius: '12px',
                    border: '1px solid rgba(255, 81, 33, 0.3)',
                    background: 'var(--adm-surface-light)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: '13.5px', color: 'var(--adm-text)' }}>
                      Mobile Phone Showreel (9:16 Portrait)
                    </strong>
                    <span className="hr-kpi-pill amber">Mobile</span>
                  </div>
                  <MediaPickerInput
                    label="Mobile Portrait Video (.mp4 / .webm / .mov)"
                    value={draft.showreel.mobileVideoUrl || ''}
                    section="showreel"
                    itemKey="showreel_mobile_video"
                    accept="video/mp4,video/webm,video/quicktime,video/*"
                    aspectRatio="9:16"
                    placeholder="Upload vertical video or paste URL..."
                    helperText="Plays automatically on mobile phones & portrait viewports. Leave empty to show full uncropped desktop video on mobile."
                    onChange={(url) => setDraft({ ...draft, showreel: { ...draft.showreel, mobileVideoUrl: url } })}
                  />
                  <MediaPickerInput
                    label="Mobile Poster Image (Optional)"
                    value={draft.showreel.mobilePosterUrl || ''}
                    section="showreel"
                    itemKey="showreel_mobile_poster"
                    aspectRatio="9:16"
                    placeholder="Optional vertical thumbnail image..."
                    onChange={(url) => setDraft({ ...draft, showreel: { ...draft.showreel, mobilePosterUrl: url } })}
                  />
                </div>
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
                  const id = `event-${Date.now()}`;
                  const item: WorkProjectItem = {
                    id,
                    title: 'NEW FEATURED EVENT',
                    stencilTitle: 'NEW EVENT',
                    category: 'Commercial Production & Drones',
                    image: '/media/work/Valley.webp',
                    client: 'Brand / Organizer Name',
                    location: 'Mumbai / Kolhapur, India',
                    eventDate: '2026 Edition',
                    services: ['Commercials', 'Drones'],
                    description: 'Full overview of production scope, cinema rigs used, and creative highlights.',
                    highlights: ['Multi-camera 4K production coverage', 'Licensed FPV & Aerial Drone cinematography'],
                    galleryImages: ['/media/work/Valley.webp'],
                    galleryVideos: [],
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

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                          <div>
                            <label className="adm-form-label">Event Location</label>
                            <input
                              className="adm-input"
                              placeholder="e.g. Aamby Valley Airfield, Lonavala"
                              value={proj.location || ''}
                              onChange={(e) => {
                                const next = [...draft.work.projects];
                                next[idx] = { ...next[idx], location: e.target.value };
                                setDraft({ ...draft, work: { ...draft.work, projects: next } });
                              }}
                            />
                          </div>
                          <div>
                            <label className="adm-form-label">Event Date / Season</label>
                            <input
                              className="adm-input"
                              placeholder="e.g. Winter 2026"
                              value={proj.eventDate || ''}
                              onChange={(e) => {
                                const next = [...draft.work.projects];
                                next[idx] = { ...next[idx], eventDate: e.target.value };
                                setDraft({ ...draft, work: { ...draft.work, projects: next } });
                              }}
                            />
                          </div>
                        </div>

                        <div>
                          <label className="adm-form-label">Full Event Description</label>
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

                        <div>
                          <label className="adm-form-label">Production Highlights (One per line)</label>
                          <textarea
                            rows={3}
                            className="adm-textarea"
                            placeholder="160+ km/h Cinelifter FPV tracking&#10;Multi-camera RED & Sony FX6 unit"
                            value={(proj.highlights || []).join('\n')}
                            onChange={(e) => {
                              const next = [...draft.work.projects];
                              next[idx] = {
                                ...next[idx],
                                highlights: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                              };
                              setDraft({ ...draft, work: { ...draft.work, projects: next } });
                            }}
                          />
                        </div>

                        {/* Event Photo Gallery Editor */}
                        <div style={{ padding: '14px', borderRadius: '12px', border: '1px solid var(--adm-border)', background: 'var(--adm-surface-light, rgba(255,255,255,0.02))' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                            <strong style={{ fontSize: '13px' }}>
                              Event Image Gallery ({(proj.galleryImages || []).length} Photos)
                            </strong>
                            <button
                              type="button"
                              className="adm-btn adm-btn-secondary"
                              style={{ padding: '5px 10px', fontSize: '12px' }}
                              onClick={() => {
                                const next = [...draft.work.projects];
                                const curImgs = Array.isArray(next[idx].galleryImages) ? next[idx].galleryImages! : [];
                                next[idx] = { ...next[idx], galleryImages: [...curImgs, proj.image || '/media/work/Valley.webp'] };
                                setDraft({ ...draft, work: { ...draft.work, projects: next } });
                              }}
                            >
                              + Add Gallery Photo
                            </button>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {(proj.galleryImages || []).map((imgSrc, imgIdx) => (
                              <div key={imgIdx} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '8px', alignItems: 'end' }}>
                                <MediaPickerInput
                                  label={`Photo #${imgIdx + 1}`}
                                  value={imgSrc}
                                  section="work"
                                  itemKey={`${proj.id}-img-${imgIdx}`}
                                  onChange={(url) => {
                                    const next = [...draft.work.projects];
                                    const imgs = [...(next[idx].galleryImages || [])];
                                    imgs[imgIdx] = url;
                                    next[idx] = { ...next[idx], galleryImages: imgs };
                                    setDraft({ ...draft, work: { ...draft.work, projects: next } });
                                  }}
                                />
                                <button
                                  type="button"
                                  className="adm-btn adm-btn-outline-danger"
                                  style={{ padding: '8px 10px' }}
                                  onClick={() => {
                                    const next = [...draft.work.projects];
                                    next[idx] = {
                                      ...next[idx],
                                      galleryImages: (next[idx].galleryImages || []).filter((_, j) => j !== imgIdx),
                                    };
                                    setDraft({ ...draft, work: { ...draft.work, projects: next } });
                                  }}
                                >
                                  ✕
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Event Video Gallery Editor */}
                        <div style={{ padding: '14px', borderRadius: '12px', border: '1px solid var(--adm-border)', background: 'var(--adm-surface-light, rgba(255,255,255,0.02))' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                            <strong style={{ fontSize: '13px' }}>
                              Event Video Gallery ({(proj.galleryVideos || []).length} Videos)
                            </strong>
                            <button
                              type="button"
                              className="adm-btn adm-btn-secondary"
                              style={{ padding: '5px 10px', fontSize: '12px' }}
                              onClick={() => {
                                const next = [...draft.work.projects];
                                const curVids = Array.isArray(next[idx].galleryVideos) ? next[idx].galleryVideos! : [];
                                next[idx] = {
                                  ...next[idx],
                                  galleryVideos: [
                                    ...curVids,
                                    {
                                      id: `vid-${Date.now()}`,
                                      title: `${proj.title} Highlight Video`,
                                      url: '/videos/intro.webm',
                                      poster: proj.image,
                                    },
                                  ],
                                };
                                setDraft({ ...draft, work: { ...draft.work, projects: next } });
                              }}
                            >
                              + Add Event Video
                            </button>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {(proj.galleryVideos || []).map((vid, vidIdx) => (
                              <div
                                key={vid.id || vidIdx}
                                style={{
                                  padding: '12px',
                                  borderRadius: '10px',
                                  border: '1px solid var(--adm-border)',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '10px',
                                }}
                              >
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '8px', alignItems: 'end' }}>
                                  <div>
                                    <label className="adm-form-label">Video #{vidIdx + 1} Title</label>
                                    <input
                                      className="adm-input"
                                      value={vid.title}
                                      onChange={(e) => {
                                        const next = [...draft.work.projects];
                                        const vids = [...(next[idx].galleryVideos || [])];
                                        vids[vidIdx] = { ...vids[vidIdx], title: e.target.value };
                                        next[idx] = { ...next[idx], galleryVideos: vids };
                                        setDraft({ ...draft, work: { ...draft.work, projects: next } });
                                      }}
                                    />
                                  </div>
                                  <button
                                    type="button"
                                    className="adm-btn adm-btn-outline-danger"
                                    style={{ padding: '8px 10px' }}
                                    onClick={() => {
                                      const next = [...draft.work.projects];
                                      next[idx] = {
                                        ...next[idx],
                                        galleryVideos: (next[idx].galleryVideos || []).filter((_, j) => j !== vidIdx),
                                      };
                                      setDraft({ ...draft, work: { ...draft.work, projects: next } });
                                    }}
                                  >
                                    ✕
                                  </button>
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                                  <MediaPickerInput
                                    label="Desktop Video (16:9 Landscape)"
                                    value={vid.url}
                                    section="work"
                                    itemKey={`${proj.id}-vid-${vidIdx}`}
                                    accept="video/mp4,video/webm,video/quicktime,video/*"
                                    aspectRatio="16:9"
                                    onChange={(url) => {
                                      const next = [...draft.work.projects];
                                      const vids = [...(next[idx].galleryVideos || [])];
                                      vids[vidIdx] = { ...vids[vidIdx], url };
                                      next[idx] = { ...next[idx], galleryVideos: vids };
                                      setDraft({ ...draft, work: { ...draft.work, projects: next } });
                                    }}
                                  />
                                  <MediaPickerInput
                                    label="Mobile Phone Video (9:16 Portrait Optional)"
                                    value={vid.mobileUrl || ''}
                                    section="work"
                                    itemKey={`${proj.id}-vid-mobile-${vidIdx}`}
                                    accept="video/mp4,video/webm,video/quicktime,video/*"
                                    aspectRatio="9:16"
                                    placeholder="Optional mobile vertical video..."
                                    onChange={(url) => {
                                      const next = [...draft.work.projects];
                                      const vids = [...(next[idx].galleryVideos || [])];
                                      vids[vidIdx] = { ...vids[vidIdx], mobileUrl: url };
                                      next[idx] = { ...next[idx], galleryVideos: vids };
                                      setDraft({ ...draft, work: { ...draft.work, projects: next } });
                                    }}
                                  />
                                </div>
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
      {/* 5. COMMERCIAL SHOWCASE BANNER MANAGER                                 */}
      {/* ===================================================================== */}
      {sectionKey === 'site-studios' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="adm-card">
            <div className="adm-card-header">
              <h3>Commercial Showcase Banner (Home Section)</h3>
            </div>
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label className="adm-form-label">Showcase Headline</label>
                <input
                  className="adm-input"
                  value={draft.studios.title}
                  onChange={(e) => setDraft({ ...draft, studios: { ...draft.studios, title: e.target.value } })}
                />
              </div>
              <div>
                <label className="adm-form-label">Showcase Description</label>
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
                  label="Featured Photo"
                  value={draft.studios.image}
                  section="studios"
                  itemKey="studios_featured"
                  onChange={(url) => setDraft({ ...draft, studios: { ...draft.studios, image: url } })}
                />
              </div>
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
                <div>
                  <h3 style={{ margin: 0 }}>Social Media Profiles ({draft.footer.socialLinks.length})</h3>
                  <span style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                    Icons and links update automatically on the public footer
                  </span>
                </div>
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
                  <div key={soc.id || idx} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '50%',
                        border: '1px solid var(--adm-border)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <SocialPlatformIcon platform={soc.platform} size={15} />
                    </span>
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

      {/* ===================================================================== */}
      {/* 7. DEDICATED SOCIAL MEDIA LINKS MANAGER                               */}
      {/* ===================================================================== */}
      {sectionKey === 'site-social' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="adm-card">
            <div className="adm-card-header" style={{ flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 style={{ margin: 0 }}>Connected Social Media Icons &amp; URLs</h3>
                <span style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                  Choose a platform, paste your profile URL, reorder, or remove links — reflected live in the public website icons
                </span>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {SOCIAL_PLATFORMS.slice(0, 5).map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className="adm-btn adm-btn-secondary"
                    style={{ padding: '6px 12px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                    onClick={() => {
                      const nextItem: PublicSocialItem = {
                        id: `soc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                        platform: preset.label,
                        url: preset.defaultUrl,
                      };
                      setDraft({
                        ...draft,
                        footer: {
                          ...draft.footer,
                          socialLinks: [...draft.footer.socialLinks, nextItem],
                        },
                      });
                    }}
                  >
                    <SocialPlatformIcon platform={preset.label} size={14} />
                    <span>+ {preset.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {draft.footer.socialLinks.length === 0 && (
                <div style={{ padding: '24px', textAlign: 'center', color: 'var(--adm-text-muted)', border: '1px dashed var(--adm-border)', borderRadius: '12px' }}>
                  No social links configured yet. Use any preset button above to add Instagram, LinkedIn, YouTube, X, or Facebook.
                </div>
              )}

              {draft.footer.socialLinks.map((soc, idx) => (
                <div
                  key={soc.id || idx}
                  className="hr-feed-card"
                  style={{ display: 'grid', gridTemplateColumns: 'auto 200px 1fr auto', gap: '12px', alignItems: 'end' }}
                >
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      background: 'rgba(255, 81, 33, 0.12)',
                      border: '1px solid rgba(255, 81, 33, 0.35)',
                      color: '#ff5121',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    title={soc.platform}
                  >
                    <SocialPlatformIcon platform={soc.platform} size={18} />
                  </div>

                  <div>
                    <label className="adm-form-label">Platform / Icon</label>
                    <select
                      className="adm-select"
                      value={SOCIAL_PLATFORMS.some((p) => p.label.toLowerCase() === (soc.platform || '').toLowerCase()) ? soc.platform : '__custom__'}
                      onChange={(e) => {
                        const val = e.target.value;
                        const next = [...draft.footer.socialLinks];
                        next[idx] = {
                          ...next[idx],
                          platform: val === '__custom__' ? 'Website' : val,
                        };
                        setDraft({ ...draft, footer: { ...draft.footer, socialLinks: next } });
                      }}
                    >
                      {SOCIAL_PLATFORMS.map((p) => (
                        <option key={p.label} value={p.label}>
                          {p.label}
                        </option>
                      ))}
                      <option value="__custom__">Custom Platform</option>
                    </select>
                  </div>

                  <div>
                    <label className="adm-form-label">Profile URL</label>
                    <input
                      type="url"
                      className="adm-input"
                      placeholder="https://instagram.com/yourhandle"
                      value={soc.url}
                      onChange={(e) => {
                        const next = [...draft.footer.socialLinks];
                        next[idx] = { ...next[idx], url: e.target.value };
                        setDraft({ ...draft, footer: { ...draft.footer, socialLinks: next } });
                      }}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary"
                      style={{ padding: '8px 10px' }}
                      onClick={() =>
                        setDraft({
                          ...draft,
                          footer: { ...draft.footer, socialLinks: moveItem(draft.footer.socialLinks, idx, -1) },
                        })
                      }
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary"
                      style={{ padding: '8px 10px' }}
                      onClick={() =>
                        setDraft({
                          ...draft,
                          footer: { ...draft.footer, socialLinks: moveItem(draft.footer.socialLinks, idx, 1) },
                        })
                      }
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn-outline-danger"
                      style={{ padding: '8px 12px' }}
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
                      Delete
                    </button>
                  </div>
                </div>
              ))}

              <div
                style={{
                  marginTop: '8px',
                  padding: '16px 20px',
                  borderRadius: '14px',
                  border: '1px solid var(--adm-border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '14px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--adm-text-muted)' }}>
                    Live Website Icon Preview:
                  </span>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    {draft.footer.socialLinks
                      .filter((s) => (s.url || '').trim())
                      .map((s, i) => (
                        <a
                          key={s.id || i}
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`${s.platform}: ${s.url}`}
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '50%',
                            background: 'var(--adm-surface-light)',
                            border: '1px solid var(--adm-border)',
                            color: 'var(--adm-text)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            textDecoration: 'none',
                          }}
                        >
                          <SocialPlatformIcon platform={s.platform} size={16} />
                        </a>
                      ))}
                  </div>
                </div>

                <button
                  type="button"
                  className="adm-btn adm-btn-primary"
                  disabled={saving}
                  onClick={() => commitChanges(draft, 'Social media links published & live on public site!')}
                >
                  {saving ? 'Updating...' : '✓ Update Social Links Live'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SITE-TEAM: Public Team & Crew Manager                             */}
      {/* ================================================================= */}
      {sectionKey === 'site-team' && (
        <TeamCmsEditor
          draft={draft}
          setDraft={setDraft}
          saving={saving}
          onPublish={() => commitChanges(draft, 'Team section published & live on public website!')}
          onPublishDraft={(nextDraft, msg) => commitChanges(nextDraft, msg)}
        />
      )}
    </div>
  );
};

const TEAM_DEPARTMENTS = ['Direction', 'Production', 'Creative', 'Post-Production'];

const TeamCmsEditor: React.FC<{
  draft: PublicSiteContent;
  setDraft: React.Dispatch<React.SetStateAction<PublicSiteContent>>;
  saving: boolean;
  onPublish: () => void;
  onPublishDraft: (nextDraft: PublicSiteContent, msg: string) => void;
}> = ({ draft, setDraft, saving, onPublish, onPublishDraft }) => {
  const [syncingAccounts, setSyncingAccounts] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isCreatingMember, setIsCreatingMember] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [newMemberForm, setNewMemberForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: '',
    department: 'Production',
    bio: '',
    adminPhotoUrl: '',
    portalRole: 'member' as 'member' | 'admin',
    password: '',
  });

  useEffect(() => {
    if (!showAddModal || isCreatingMember) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setShowAddModal(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [showAddModal, isCreatingMember]);

  const syncPortalAccounts = async () => {
    setSyncingAccounts(true);
    try {
      const res = await apiGetPortalUsers();
      if (res.success && Array.isArray(res.users)) {
        setDraft((prev) => {
          const existing = [...(prev.team?.members || [])];
          const byEmail = new Map<string, number>();
          existing.forEach((m, idx) => {
            if (m.linkedEmail) byEmail.set(m.linkedEmail.toLowerCase().trim(), idx);
          });

          for (const pu of res.users) {
            const email = (pu.email || '').toLowerCase().trim();
            if (!email || pu.isActive === false) continue;
            if (byEmail.has(email)) {
              const idx = byEmail.get(email)!;
              existing[idx] = {
                ...existing[idx],
                defaultAvatarUrl: pu.avatar || existing[idx].defaultAvatarUrl || '',
                name: existing[idx].name || pu.name || email.split('@')[0],
                role: existing[idx].role || pu.designation || (pu.role === 'admin' ? 'Portal Administrator' : 'Studio Member'),
              };
            } else {
              existing.push({
                id: `tm-acc-${email.replace(/[^a-z0-9]/g, '-')}`,
                name: pu.name || email.split('@')[0],
                role: pu.designation || (pu.role === 'admin' ? 'Portal Administrator' : 'Studio Member'),
                department: pu.department || 'Production',
                bio: '',
                defaultAvatarUrl: pu.avatar || '',
                adminPhotoUrl: '',
                photoSource: 'profile',
                linkedEmail: email,
                visible: true,
              });
            }
          }

          return {
            ...prev,
            team: {
              ...prev.team,
              members: existing,
            },
          };
        });
      }
    } finally {
      setSyncingAccounts(false);
    }
  };

  useEffect(() => {
    syncPortalAccounts();
  }, []);

  const members = draft.team?.members || [];

  const updateMember = (idx: number, patch: Partial<TeamMemberCmsItem>) => {
    const next = [...members];
    next[idx] = { ...next[idx], ...patch };
    setDraft({
      ...draft,
      team: {
        ...draft.team,
        members: next,
      },
    });
  };

  const moveMember = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= members.length) return;
    const next = [...members];
    [next[idx], next[target]] = [next[target], next[idx]];
    setDraft({
      ...draft,
      team: {
        ...draft.team,
        members: next,
      },
    });
  };

  const addCustomMember = () => {
    setAddError(null);
    setNewMemberForm({
      name: '',
      email: '',
      phone: '',
      role: '',
      department: 'Production',
      bio: '',
      adminPhotoUrl: '',
      portalRole: 'member',
      password: '',
    });
    setShowAddModal(true);
  };

  const handleSubmitNewMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newMemberForm.name.trim();
    const cleanEmail = newMemberForm.email.toLowerCase().trim();
    const cleanRole = newMemberForm.role.trim();

    if (!cleanName || !cleanEmail || !cleanRole) {
      setAddError('Full name, work/Google email, and designation are required.');
      return;
    }

    setIsCreatingMember(true);
    setAddError(null);

    try {
      // 1. Provision portal login account with chosen dashboard role ('member' or 'admin')
      const portalRes = await apiCreatePortalUser({
        name: cleanName,
        email: cleanEmail,
        role: newMemberForm.portalRole,
        password: newMemberForm.password.trim() || undefined,
      });

      if (!portalRes.success) {
        setAddError(portalRes.message || 'Could not create portal login account for this email.');
        setIsCreatingMember(false);
        return;
      }

      // 2. Also ensure employee record exists in Workforce Directory
      const nameParts = cleanName.split(/\s+/);
      await hrApi
        .createEmployee({
          firstName: nameParts[0] || cleanName,
          lastName: nameParts.slice(1).join(' '),
          fullName: cleanName,
          email: cleanEmail,
          phone: newMemberForm.phone.trim() || '+91 98000 00000',
          department: newMemberForm.department,
          designation: cleanRole,
          status: 'Active',
          portalRole: newMemberForm.portalRole,
          portalPassword: newMemberForm.password.trim() || undefined,
          avatarUrl: newMemberForm.adminPhotoUrl.trim() || '',
        })
        .catch(() => {});

      // 3. Add to Public Team section & publish live
      const newTeamItem: TeamMemberCmsItem = {
        id: `tm-${Date.now()}`,
        name: cleanName,
        role: cleanRole,
        department: newMemberForm.department,
        bio: newMemberForm.bio.trim(),
        adminPhotoUrl: newMemberForm.adminPhotoUrl.trim(),
        defaultAvatarUrl: portalRes.user?.avatar || '',
        photoSource: newMemberForm.adminPhotoUrl.trim() ? 'admin' : 'profile',
        linkedEmail: cleanEmail,
        visible: true,
      };

      const existing = [...(draft.team?.members || [])];
      const existingIdx = existing.findIndex(
        (m) => (m.linkedEmail || '').toLowerCase().trim() === cleanEmail
      );
      if (existingIdx !== -1) {
        existing[existingIdx] = { ...existing[existingIdx], ...newTeamItem };
      } else {
        existing.unshift(newTeamItem);
      }

      const nextDraft: PublicSiteContent = {
        ...draft,
        team: {
          ...draft.team,
          members: existing,
        },
      };

      setDraft(nextDraft);
      setShowAddModal(false);
      onPublishDraft(
        nextDraft,
        `Added ${cleanName} (${cleanEmail}) as ${newMemberForm.portalRole === 'admin' ? 'Admin' : 'Member'} & published to Team page!`
      );
    } catch (err: any) {
      setAddError(err?.message || 'Failed to add member.');
    } finally {
      setIsCreatingMember(false);
    }
  };

  const deleteMember = (idx: number) => {
    setDraft({
      ...draft,
      team: {
        ...draft.team,
        members: members.filter((_, i) => i !== idx),
      },
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Team Section Heading Copy */}
      <div className="adm-card">
        <div className="adm-card-header">
          <div>
            <h3 style={{ margin: 0 }}>Section Header &amp; Filter Labels</h3>
            <span style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
              Displayed on the public homepage Team section (both light &amp; dark themes)
            </span>
          </div>
          <button
            type="button"
            className="adm-btn adm-btn-secondary"
            onClick={syncPortalAccounts}
            disabled={syncingAccounts}
          >
            <RefreshCw size={14} strokeWidth={2} />
            <span>{syncingAccounts ? 'Syncing...' : 'Sync Account Members'}</span>
          </button>
        </div>

        <div style={{ padding: '20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
          <div>
            <label className="adm-form-label">Eyebrow Text</label>
            <input
              className="adm-input"
              value={draft.team.eyebrow}
              onChange={(e) => setDraft({ ...draft, team: { ...draft.team, eyebrow: e.target.value } })}
            />
          </div>
          <div>
            <label className="adm-form-label">Heading Line 1</label>
            <input
              className="adm-input"
              value={draft.team.titleLine1}
              onChange={(e) => setDraft({ ...draft, team: { ...draft.team, titleLine1: e.target.value } })}
            />
          </div>
          <div>
            <label className="adm-form-label">Heading Line 2</label>
            <input
              className="adm-input"
              value={draft.team.titleLine2}
              onChange={(e) => setDraft({ ...draft, team: { ...draft.team, titleLine2: e.target.value } })}
            />
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label className="adm-form-label">Subtitle</label>
            <input
              className="adm-input"
              value={draft.team.subtitle}
              onChange={(e) => setDraft({ ...draft, team: { ...draft.team, subtitle: e.target.value } })}
            />
          </div>
        </div>
      </div>

      {/* Crew Members Manager List */}
      <div className="adm-card">
        <div className="adm-card-header" style={{ flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h3 style={{ margin: 0 }}>
              Team &amp; Account Members ({members.length} total &bull; {members.filter((m) => m.visible !== false).length} visible)
            </h3>
            <span style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
              All active portal account members appear here automatically. For each member, choose whether to display their User Profile Image or an Admin Added Image.
            </span>
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button type="button" className="adm-btn adm-btn-secondary" onClick={addCustomMember}>
              <Plus size={15} strokeWidth={2} />
              <span>Add Custom Member</span>
            </button>
            <button type="button" className="adm-btn adm-btn-primary" onClick={onPublish} disabled={saving}>
              <Save size={15} strokeWidth={2} />
              <span>{saving ? 'Publishing...' : 'Publish Team Section'}</span>
            </button>
          </div>
        </div>

        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {members.map((member, idx) => {
            const activePhoto =
              member.photoSource === 'admin'
                ? member.adminPhotoUrl || member.defaultAvatarUrl || ''
                : member.defaultAvatarUrl || member.adminPhotoUrl || '';

            return (
              <div
                key={member.id || idx}
                style={{
                  border: `1px solid ${member.visible !== false ? 'var(--adm-border)' : 'rgba(225,29,72,0.3)'}`,
                  borderRadius: '14px',
                  padding: '16px',
                  background: 'var(--adm-surface-light)',
                  opacity: member.visible !== false ? 1 : 0.72,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
                {/* Row Top Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '10px',
                        overflow: 'hidden',
                        background: 'var(--adm-surface)',
                        border: '1px solid var(--adm-border)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {activePhoto ? (
                        <img
                          src={getAssetDisplayUrl(activePhoto)}
                          alt={member.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top' }}
                        />
                      ) : (
                        <User size={18} color="var(--adm-text-muted)" />
                      )}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '14.5px', color: 'var(--adm-text)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span>{String(idx + 1).padStart(2, '0')}. {member.name || 'Unnamed'}</span>
                        {member.linkedEmail && (
                          <span className="hr-kpi-pill blue" style={{ fontSize: '10.5px' }}>
                            Account Linked
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                        {member.linkedEmail ? `${member.linkedEmail} • ` : 'Custom Member • '}
                        Active Photo: <strong>{member.photoSource === 'admin' ? 'Admin Added Image' : 'User Profile Image'}</strong>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      className={`adm-btn ${member.visible !== false ? 'adm-btn-secondary' : 'adm-btn-outline-danger'}`}
                      style={{ padding: '6px 10px', fontSize: '12px' }}
                      onClick={() => updateMember(idx, { visible: member.visible === false })}
                      title={member.visible !== false ? 'Hide from public Team page' : 'Show on public Team page'}
                    >
                      {member.visible !== false ? <Eye size={14} /> : <EyeOff size={14} />}
                      <span>{member.visible !== false ? 'Visible' : 'Hidden'}</span>
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary"
                      style={{ padding: '6px 8px' }}
                      onClick={() => moveMember(idx, -1)}
                      disabled={idx === 0}
                      title="Move up"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary"
                      style={{ padding: '6px 8px' }}
                      onClick={() => moveMember(idx, 1)}
                      disabled={idx === members.length - 1}
                      title="Move down"
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn-outline-danger"
                      style={{ padding: '6px 9px' }}
                      onClick={() => deleteMember(idx)}
                      title="Remove from Team section"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Member Editable Fields */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' }}>
                  <div>
                    <label className="adm-form-label">Display Name</label>
                    <input
                      className="adm-input"
                      value={member.name}
                      onChange={(e) => updateMember(idx, { name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="adm-form-label">Role / Designation</label>
                    <input
                      className="adm-input"
                      value={member.role}
                      onChange={(e) => updateMember(idx, { role: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="adm-form-label">Department</label>
                    <select
                      className="adm-select"
                      value={TEAM_DEPARTMENTS.includes(member.department) ? member.department : 'Production'}
                      onChange={(e) => updateMember(idx, { department: e.target.value })}
                    >
                      {TEAM_DEPARTMENTS.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="adm-form-label">Short Bio</label>
                    <input
                      className="adm-input"
                      placeholder="Brief bio shown when clicked..."
                      value={member.bio || ''}
                      onChange={(e) => updateMember(idx, { bio: e.target.value })}
                    />
                  </div>
                </div>

                {/* Photo Source Selector (User Default Profile Image vs Admin Added Image) */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                    gap: '14px',
                    paddingTop: '12px',
                    borderTop: '1px solid var(--adm-border)',
                  }}
                >
                  <div>
                    <label className="adm-form-label" style={{ marginBottom: '8px' }}>
                      Which Photo Should Show on Public Teams Page?
                    </label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => updateMember(idx, { photoSource: 'profile' })}
                        style={{
                          padding: '9px 10px',
                          borderRadius: '10px',
                          border:
                            member.photoSource === 'profile'
                              ? '2px solid var(--adm-primary)'
                              : '1px solid var(--adm-border)',
                          background:
                            member.photoSource === 'profile'
                              ? 'rgba(255, 81, 33, 0.1)'
                              : 'var(--adm-surface)',
                          color: 'var(--adm-text)',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        {member.defaultAvatarUrl ? (
                          <img
                            src={getAssetDisplayUrl(member.defaultAvatarUrl)}
                            alt="Profile"
                            style={{ width: '24px', height: '24px', borderRadius: '50%', objectFit: 'cover' }}
                          />
                        ) : (
                          <User size={15} />
                        )}
                        <span>User Profile Img</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => updateMember(idx, { photoSource: 'admin' })}
                        style={{
                          padding: '9px 10px',
                          borderRadius: '10px',
                          border:
                            member.photoSource === 'admin'
                              ? '2px solid var(--adm-primary)'
                              : '1px solid var(--adm-border)',
                          background:
                            member.photoSource === 'admin'
                              ? 'rgba(255, 81, 33, 0.1)'
                              : 'var(--adm-surface)',
                          color: 'var(--adm-text)',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        {member.adminPhotoUrl ? (
                          <img
                            src={getAssetDisplayUrl(member.adminPhotoUrl)}
                            alt="Admin added"
                            style={{ width: '24px', height: '24px', borderRadius: '6px', objectFit: 'cover' }}
                          />
                        ) : (
                          <ImageIcon size={15} />
                        )}
                        <span>Admin Added Img</span>
                      </button>
                    </div>
                  </div>

                  <MediaPickerInput
                    label="Admin Added Team Photo (Upload or URL)"
                    value={member.adminPhotoUrl || ''}
                    section="team"
                    itemKey={member.id || `member-${idx}`}
                    accept="image/*"
                    placeholder="https://... or upload portrait photo"
                    onChange={(newUrl) => updateMember(idx, { adminPhotoUrl: newUrl })}
                  />
                </div>

                {/* Member Social Media Links (Shown in Public Member Popup) */}
                <div
                  style={{
                    paddingTop: '12px',
                    borderTop: '1px solid var(--adm-border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <label className="adm-form-label" style={{ margin: 0 }}>
                      Social Media Links (Shown in Member Popup)
                    </label>
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary"
                      style={{ padding: '4px 10px', fontSize: '11.5px' }}
                      onClick={() => {
                        const current = Array.isArray(member.socials) ? member.socials : [];
                        const nextPlatform = current.some((s) => s.platform === 'LinkedIn')
                          ? current.some((s) => s.platform === 'Instagram')
                            ? 'Website'
                            : 'Instagram'
                          : 'LinkedIn';
                        updateMember(idx, {
                          socials: [
                            ...current,
                            { id: `msoc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, platform: nextPlatform, url: '' },
                          ],
                        });
                      }}
                    >
                      <Plus size={13} strokeWidth={2} />
                      <span>Add Social Link</span>
                    </button>
                  </div>

                  {Array.isArray(member.socials) && member.socials.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {member.socials.map((soc, sIdx) => (
                        <div
                          key={soc.id || sIdx}
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '34px 150px 1fr auto',
                            gap: '8px',
                            alignItems: 'center',
                          }}
                        >
                          <div
                            style={{
                              width: '34px',
                              height: '34px',
                              borderRadius: '8px',
                              border: '1px solid var(--adm-border)',
                              background: 'var(--adm-surface)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'var(--adm-text)',
                            }}
                          >
                            <SocialPlatformIcon platform={soc.platform} size={15} />
                          </div>
                          <select
                            className="adm-select"
                            style={{ padding: '6px 8px', fontSize: '12px' }}
                            value={soc.platform}
                            onChange={(e) => {
                              const next = [...(member.socials || [])];
                              next[sIdx] = { ...next[sIdx], platform: e.target.value };
                              updateMember(idx, { socials: next });
                            }}
                          >
                            {SOCIAL_PLATFORMS.map((p) => (
                              <option key={p.label} value={p.label}>
                                {p.label}
                              </option>
                            ))}
                          </select>
                          <input
                            className="adm-input"
                            style={{ padding: '6px 10px', fontSize: '12px' }}
                            placeholder={`https://${soc.platform.toLowerCase().replace(/[^a-z]/g, '')}.com/...`}
                            value={soc.url}
                            onChange={(e) => {
                              const next = [...(member.socials || [])];
                              next[sIdx] = { ...next[sIdx], url: e.target.value };
                              updateMember(idx, { socials: next });
                            }}
                          />
                          <button
                            type="button"
                            className="adm-btn adm-btn-outline-danger"
                            style={{ padding: '6px 8px' }}
                            title="Remove social link"
                            onClick={() => {
                              updateMember(idx, {
                                socials: (member.socials || []).filter((_, i) => i !== sIdx),
                              });
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>
                      No social links added yet. Click &ldquo;+ Add Social Link&rdquo; to add LinkedIn, Instagram, YouTube, X, or Portfolio URLs.
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Custom Team Member + Portal Account Access Modal */}
      {showAddModal && (
        <div
          className="adm-modal-backdrop"
          style={{ zIndex: 1350 }}
          onClick={() => {
            if (!isCreatingMember) setShowAddModal(false);
          }}
        >
          <div
            className="adm-modal-panel"
            style={{
              maxWidth: '640px',
              width: '100%',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="adm-modal-header">
              <div>
                <h2 style={{ margin: 0, fontSize: '18px' }}>Add Team Member &amp; Portal Access</h2>
                <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)', marginTop: '2px' }}>
                  Adds member to the public Team section and authorizes login for their email.
                </div>
              </div>
              <button
                type="button"
                className="adm-drawer-close"
                disabled={isCreatingMember}
                onClick={() => setShowAddModal(false)}
                aria-label="Close"
              >
                <X size={16} strokeWidth={2.2} />
              </button>
            </div>

            <form
              onSubmit={handleSubmitNewMember}
              style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}
            >
              <div
                className="adm-modal-body"
                style={{ display: 'flex', flexDirection: 'column', gap: '14px', overflowY: 'auto', flex: 1 }}
              >
                {addError && (
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: '8px',
                      background: 'rgba(225, 29, 72, 0.1)',
                      border: '1px solid rgba(225, 29, 72, 0.3)',
                      color: '#e11d48',
                      fontSize: '12.5px',
                    }}
                  >
                    {addError}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                  <div>
                    <label className="adm-form-label">Full Name *</label>
                    <input
                      className="adm-input"
                      placeholder="e.g. Rohan Mane"
                      value={newMemberForm.name}
                      onChange={(e) => setNewMemberForm({ ...newMemberForm, name: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="adm-form-label">Work / Google Email *</label>
                    <input
                      type="email"
                      className="adm-input"
                      placeholder="rohan@cinecraftmedia.in"
                      value={newMemberForm.email}
                      onChange={(e) => setNewMemberForm({ ...newMemberForm, email: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                  <div>
                    <label className="adm-form-label">Role / Designation *</label>
                    <input
                      className="adm-input"
                      placeholder="e.g. Cinematographer"
                      value={newMemberForm.role}
                      onChange={(e) => setNewMemberForm({ ...newMemberForm, role: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="adm-form-label">Department</label>
                    <select
                      className="adm-select"
                      value={newMemberForm.department}
                      onChange={(e) => setNewMemberForm({ ...newMemberForm, department: e.target.value })}
                    >
                      {TEAM_DEPARTMENTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                  <div>
                    <label className="adm-form-label">Dashboard Access Role *</label>
                    <select
                      className="adm-select"
                      value={newMemberForm.portalRole}
                      onChange={(e) =>
                        setNewMemberForm({ ...newMemberForm, portalRole: e.target.value as 'member' | 'admin' })
                      }
                    >
                      <option value="member">Member / Employee Portal</option>
                      <option value="admin">Admin (Full Access &amp; CMS)</option>
                    </select>
                  </div>
                  <div>
                    <label className="adm-form-label">Initial Login Password (Optional)</label>
                    <input
                      type="password"
                      className="adm-input"
                      placeholder="Leave blank for Google / default"
                      value={newMemberForm.password}
                      onChange={(e) => setNewMemberForm({ ...newMemberForm, password: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                  <div>
                    <label className="adm-form-label">Phone Number (Optional)</label>
                    <input
                      className="adm-input"
                      placeholder="+91 98..."
                      value={newMemberForm.phone}
                      onChange={(e) => setNewMemberForm({ ...newMemberForm, phone: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="adm-form-label">Short Bio (Optional)</label>
                    <input
                      className="adm-input"
                      placeholder="Shown when clicking member card..."
                      value={newMemberForm.bio}
                      onChange={(e) => setNewMemberForm({ ...newMemberForm, bio: e.target.value })}
                    />
                  </div>
                </div>

                <MediaPickerInput
                  label="Member Portrait Photo (Upload or URL — Optional)"
                  value={newMemberForm.adminPhotoUrl}
                  section="team"
                  itemKey="new-member-photo"
                  accept="image/*"
                  placeholder="https://... or upload portrait photo"
                  helperText="When added, this photo will be shown on the public Team card (you can switch between User Profile Img and Admin Added Img anytime)."
                  onChange={(url) => setNewMemberForm({ ...newMemberForm, adminPhotoUrl: url })}
                />
              </div>

              <div className="adm-modal-footer">
                <button
                  type="button"
                  className="adm-btn adm-btn-secondary"
                  disabled={isCreatingMember}
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="adm-btn adm-btn-primary" disabled={isCreatingMember}>
                  <Plus size={15} strokeWidth={2} />
                  <span>{isCreatingMember ? 'Adding & Granting Access...' : 'Add Member & Publish'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
