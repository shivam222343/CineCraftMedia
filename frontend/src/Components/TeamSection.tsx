import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { usePublicContent, type TeamMemberCmsItem } from '../context/PublicContentContext';
import { useTheme } from '../context/ThemeContext';
import { API_BASE, getAssetDisplayUrl } from '../admin/api';
import { SocialPlatformIcon } from './Icons';

interface LiveAccountMember {
  id: string;
  email: string;
  name: string;
  role: string;
  department: string;
  defaultAvatarUrl?: string;
  portalRole?: string;
  isActive?: boolean;
}

const getInitials = (name: string) =>
  (name || 'CM')
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

const normalizeDeptBucket = (rawDept: string, availableCategories: string[]) => {
  const clean = (rawDept || '').trim();
  if (!clean) return availableCategories[1] || 'Production';
  const lower = clean.toLowerCase();
  const exact = availableCategories.find((c) => c.toLowerCase() === lower);
  if (exact) return exact;
  if (lower.includes('direction') || lower.includes('camera') || lower.includes('dop')) return 'Direction';
  if (lower.includes('post') || lower.includes('vfx') || lower.includes('color') || lower.includes('edit') || lower.includes('motion'))
    return 'Post-Production';
  if (lower.includes('creative') || lower.includes('art') || lower.includes('design') || lower.includes('strategy'))
    return 'Creative';
  if (lower.includes('production') || lower.includes('hr') || lower.includes('finance') || lower.includes('ops') || lower.includes('lead') || lower.includes('admin'))
    return 'Production';
  return clean;
};

const resolveMemberPhoto = (member: TeamMemberCmsItem): string => {
  const adminUrl = (member.adminPhotoUrl || '').trim();
  const profileUrl = (member.defaultAvatarUrl || '').trim();
  if (member.photoSource === 'admin') {
    return adminUrl || profileUrl || '';
  }
  return profileUrl || adminUrl || '';
};

export const TeamSection: React.FC = () => {
  const { content } = usePublicContent();
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const [liveAccounts, setLiveAccounts] = useState<LiveAccountMember[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All Crew');
  const [selectedMember, setSelectedMember] = useState<TeamMemberCmsItem | null>(null);
  const [showAll, setShowAll] = useState<boolean>(false);

  // Pull latest account members so user default profile images stay live
  useEffect(() => {
    let mounted = true;
    fetch(`${API_BASE}/v1/public-team`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (mounted && data?.success && Array.isArray(data.members)) {
          setLiveAccounts(data.members);
        }
      })
      .catch(() => { });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedMember) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedMember(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [selectedMember]);

  const teamConfig = content.team;

  const categories = useMemo(() => {
    const base = Array.isArray(teamConfig?.categories) && teamConfig.categories.length > 0
      ? teamConfig.categories
      : ['All Crew', 'Direction', 'Production', 'Creative', 'Post-Production'];
    return base.includes('All Crew') ? base : ['All Crew', ...base];
  }, [teamConfig?.categories]);

  // Merge CMS-configured members with live portal accounts (keeping admin overrides & photoSource choice)
  const mergedVisibleMembers = useMemo<TeamMemberCmsItem[]>(() => {
    const cmsMembers = Array.isArray(teamConfig?.members) ? teamConfig.members : [];
    const accountByEmail = new Map<string, LiveAccountMember>();
    for (const acc of liveAccounts) {
      if (acc?.email) accountByEmail.set(acc.email.toLowerCase().trim(), acc);
    }

    const seenEmails = new Set<string>();
    const result: TeamMemberCmsItem[] = [];

    for (const cm of cmsMembers) {
      const emailKey = (cm.linkedEmail || '').toLowerCase().trim();
      const matchedAcc = emailKey ? accountByEmail.get(emailKey) : undefined;
      if (emailKey) seenEmails.add(emailKey);
      if (cm.visible === false) continue;

      result.push({
        ...cm,
        defaultAvatarUrl: matchedAcc?.defaultAvatarUrl || cm.defaultAvatarUrl || '',
        department: normalizeDeptBucket(cm.department || matchedAcc?.department || '', categories),
      });
    }

    // Automatically surface any newly created active account member not yet listed in CMS
    for (const acc of liveAccounts) {
      const emailKey = (acc.email || '').toLowerCase().trim();
      if (!emailKey || seenEmails.has(emailKey)) continue;
      result.push({
        id: `acc-${acc.id || emailKey}`,
        name: acc.name || emailKey.split('@')[0],
        role: acc.role || 'Studio Member',
        department: normalizeDeptBucket(acc.department || '', categories),
        bio: '',
        defaultAvatarUrl: acc.defaultAvatarUrl || '',
        adminPhotoUrl: '',
        photoSource: 'profile',
        linkedEmail: emailKey,
        visible: true,
      });
    }

    return result;
  }, [teamConfig?.members, liveAccounts, categories]);

  const filteredMembers = useMemo(() => {
    if (selectedCategory === 'All Crew') return mergedVisibleMembers;
    return mergedVisibleMembers.filter(
      (m) => normalizeDeptBucket(m.department, categories).toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [mergedVisibleMembers, selectedCategory, categories]);

  const maxInitial = 16;
  const displayedMembers = showAll ? filteredMembers : filteredMembers.slice(0, maxInitial);
  const totalCount = filteredMembers.length;
  const formattedCount = String(totalCount).padStart(2, '0');
  const activeBarWidth =
    totalCount > 0 ? Math.min(100, Math.round((displayedMembers.length / totalCount) * 100)) : 0;

  // Theme-adaptive surface palette matched exactly to reference mockup
  const sectionBg = isLight
    ? 'linear-gradient(180deg, #faf7f2 0%, #f1ebe1 100%)'
    : 'radial-gradient(ellipse 60% 45% at 88% 12%, rgba(255, 81, 33, 0.16) 0%, rgba(18, 13, 11, 0) 65%), #0c0a09';
  const cardBg = isLight
    ? 'linear-gradient(125deg, #f9f5ee 0%, #fdfaf5 45%, #f5efe4 100%)'
    : 'linear-gradient(120deg, #0b0908 0%, #15100d 42%, #231812 80%, #1b120e 100%)';
  const cardBorder = isLight ? 'rgba(28, 24, 21, 0.14)' : 'rgba(252, 242, 189, 0.16)';
  const headingColor = isLight ? '#1c1815' : '#fcf2bd';
  const subTextColor = isLight ? 'rgba(28, 24, 21, 0.72)' : 'rgba(255, 248, 232, 0.8)';
  const mutedTextColor = isLight ? 'rgba(28, 24, 21, 0.58)' : 'rgba(252, 242, 189, 0.62)';
  const dividerColor = isLight ? 'rgba(28, 24, 21, 0.12)' : 'rgba(252, 242, 189, 0.14)';

  return (
    <section
      id="team"
      className="ccm-team-section"
      style={{
        position: 'relative',
        overflow: 'hidden',
        padding: '84px 34px 76px',
        background: sectionBg,
        borderTop: `1px solid ${dividerColor}`,
        transition: 'background 0.3s ease',
      }}
    >
      {/* Decorative Cinematic Banner Artwork (/media/bannerbg.png, Top Right) */}
      <img
        src="/media/bannerbg.png"
        alt=""
        aria-hidden="true"
        className="ccm-team-deco-lines"
        style={{
          position: 'absolute',
          top: '14px',
          right: 0,
          width: 'min(940px, 70vw)',
          maxWidth: 'none',
          height: 'auto',
          objectFit: 'contain',
          objectPosition: 'right top',
          opacity: isLight ? 0.85 : 0.9,
          pointerEvents: 'none',
          zIndex: 1,
          WebkitMaskImage:
            'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.65) 18%, rgba(0,0,0,1) 42%)',
          maskImage:
            'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.65) 18%, rgba(0,0,0,1) 42%)',
        }}
      />
      {/* Subtle low-opacity overlay so bannerbg shines less in both dark & light themes */}
      <div
        aria-hidden="true"
        className="ccm-team-deco-veil"
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: '100%',
          height: '420px',
          background: isLight
            ? 'rgba(250, 247, 242, 0.48)'
            : 'rgba(12, 10, 9, 0.42)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      <div style={{ maxWidth: '1420px', margin: '0 auto', position: 'relative', zIndex: 2 }}>
        {/* Header */}
        <div style={{ marginBottom: '30px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '10px',
              fontFamily: 'var(--font-heading)',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '2.4px',
              color: '#ff5121',
              textTransform: 'uppercase',
            }}
          >
            <span>{teamConfig?.eyebrow || 'MEET THE CREW'}</span>
            <span style={{ display: 'inline-block', width: '24px', height: '1.5px', background: '#ff5121' }} />
          </div>

          <h2
            className="ccm-team-headline"
            style={{
              margin: '0 0 12px',
              fontFamily: 'var(--font-heading)',
              fontSize: 'clamp(28px, 4.3vw, 54px)',
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: '0.01em',
              color: headingColor,
              textTransform: 'uppercase',
            }}
          >
            <span style={{ display: 'block' }}>{teamConfig?.titleLine1 || 'THE PEOPLE BEHIND'}</span>
            <span style={{ display: 'block' }}>{teamConfig?.titleLine2 || 'THE FRAME'}</span>
          </h2>

          <p
            style={{
              margin: 0,
              fontFamily: 'var(--font-body)',
              fontSize: 'clamp(14px, 1.2vw, 16px)',
              color: subTextColor,
              maxWidth: '580px',
              lineHeight: 1.45,
            }}
          >
            {teamConfig?.subtitle || 'A passionate team of creators, storytellers and technical experts.'}
          </p>
        </div>

        {/* Filter Pills + Horizontal Divider */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
            marginBottom: '28px',
          }}
        >
          {categories.map((cat) => {
            const isActive = selectedCategory === cat;
            const label = cat === 'All Crew' ? `All Crew (${mergedVisibleMembers.length})` : cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setShowAll(false);
                }}
                style={{
                  padding: '9px 18px',
                  borderRadius: '999px',
                  border: isActive ? '1px solid #ff5121' : `1px solid ${cardBorder}`,
                  background: isActive ? '#ff5121' : isLight ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.03)',
                  color: isActive ? '#ffffff' : headingColor,
                  fontFamily: 'var(--font-heading)',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: isActive ? '0 8px 20px rgba(255, 81, 33, 0.28)' : 'none',
                }}
              >
                {label}
              </button>
            );
          })}
          <div
            className="ccm-team-filter-line"
            style={{
              flex: 1,
              minWidth: '60px',
              height: '1px',
              background: dividerColor,
              marginLeft: '8px',
            }}
          />
        </div>

        {/* Responsive 4-Column Crew Card Grid (Optimized for 10–14+ Members) */}
        <div className="ccm-team-grid">
          {displayedMembers.map((member, idx) => {
            const photoUrl = resolveMemberPhoto(member);
            const displayIndex = String(idx + 1).padStart(2, '0');
            return (
              <button
                key={member.id || `${member.name}-${idx}`}
                type="button"
                className="ccm-team-card"
                onClick={() => setSelectedMember(member)}
                style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  height: '146px',
                  padding: '0 16px 0 156px',
                  borderRadius: '14px',
                  border: `1px solid ${cardBorder}`,
                  background: cardBg,
                  overflow: 'hidden',
                  cursor: 'pointer',
                  textAlign: 'left',
                  boxShadow: isLight
                    ? '0 6px 20px rgba(28, 24, 21, 0.06)'
                    : '0 10px 26px rgba(0, 0, 0, 0.42)',
                }}
              >
                {/* Card Background Artwork from /public/media/cardbg.webp Filling Card Edge-to-Edge */}
                <img
                  src="/media/cardbg.webp"
                  alt=""
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'left center',
                    transform: 'translateX(-30px) scale(1.2)',
                    transformOrigin: 'left center',
                    pointerEvents: 'none',
                    zIndex: 1,
                    opacity: isLight ? 0.92 : 1,
                    WebkitMaskImage:
                      'linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0.95) 60%, rgba(0,0,0,0.35) 100%)',
                    maskImage:
                      'linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0.95) 60%, rgba(0,0,0,0.35) 100%)',
                  }}
                />

                {/* Index Number (Top-Right, Above Background Artwork) */}
                <span
                  style={{
                    position: 'absolute',
                    top: '11px',
                    right: '14px',
                    zIndex: 5,
                    fontFamily: 'var(--font-heading)',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: isLight ? '#1c1815' : '#fcf2bd',
                    textShadow: isLight
                      ? '0 1px 4px rgba(255,255,255,0.65)'
                      : '0 1px 6px rgba(0,0,0,0.85)',
                    letterSpacing: '0.4px',
                  }}
                >
                  {displayIndex}
                </span>

                {/* Portrait Image Anchored Exactly Bottom-Left on Same Seamless Card BG */}
                <div
                  style={{
                    position: 'absolute',
                    left: '26px',
                    bottom: 0,
                    width: '118px',
                    height: '92%',
                    zIndex: 2,
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                    pointerEvents: 'none',
                  }}
                >
                  {photoUrl ? (
                    <img
                      src={getAssetDisplayUrl(photoUrl)}
                      alt={member.name}
                      loading="lazy"
                      className="ccm-team-portrait"
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        objectPosition: 'center top',
                        display: 'block',
                        borderTopLeftRadius: '54px',
                        borderTopRightRadius: '54px',
                        WebkitMaskImage:
                          'radial-gradient(ellipse 66% 78% at 50% 56%, #000 58%, rgba(0,0,0,0.45) 82%, transparent 100%)',
                        maskImage:
                          'radial-gradient(ellipse 66% 78% at 50% 56%, #000 58%, rgba(0,0,0,0.45) 82%, transparent 100%)',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '78px',
                        height: '78px',
                        marginBottom: '22px',
                        borderRadius: '50%',
                        background: isLight
                          ? 'linear-gradient(135deg, #2b221e 0%, #1c1815 100%)'
                          : 'linear-gradient(135deg, #2c211b 0%, #120d0b 100%)',
                        border: '1.5px solid rgba(255, 81, 33, 0.72)',
                        color: '#fcf2bd',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: 'var(--font-heading)',
                        fontSize: '21px',
                        fontWeight: 700,
                        boxShadow: '0 8px 20px rgba(0,0,0,0.34)',
                      }}
                    >
                      {getInitials(member.name)}
                    </div>
                  )}
                </div>

                {/* Member Info (Exact Reference Placement) */}
                <div
                  style={{
                    position: 'relative',
                    zIndex: 3,
                    flex: 1,
                    minWidth: 0,
                    paddingBottom: '12px',
                  }}
                >
                  <div
                    style={{
                      fontFamily: 'var(--font-heading)',
                      fontSize: '15.5px',
                      fontWeight: 700,
                      color: isLight ? '#1c1815' : '#fcf2bd',
                      lineHeight: 1.25,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {member.name}
                  </div>
                  <div
                    style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: '12.5px',
                      fontWeight: 500,
                      color: mutedTextColor,
                      marginTop: '3px',
                      lineHeight: 1.35,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {member.role}
                  </div>
                </div>

                {/* Bottom-Right Circular Orange Arrow Button */}
                <span
                  className="ccm-team-arrow"
                  style={{
                    position: 'absolute',
                    right: '14px',
                    bottom: '12px',
                    zIndex: 4,
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    border: '1.5px solid #ff5121',
                    color: '#ff5121',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <ArrowRight size={14} strokeWidth={2.3} />
                </span>
              </button>
            );
          })}
        </div>

        {/* Bottom Progress & View All Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
            marginTop: '30px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <span
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '13px',
                fontWeight: 700,
                color: headingColor,
                letterSpacing: '0.6px',
              }}
            >
              01 <span style={{ color: mutedTextColor, fontWeight: 500 }}>/ {formattedCount}</span>
            </span>
            <div
              style={{
                width: '120px',
                height: '3px',
                borderRadius: '99px',
                background: dividerColor,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${activeBarWidth}%`,
                  height: '100%',
                  background: '#ff5121',
                  borderRadius: '99px',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>

          {totalCount > maxInitial && (
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 20px',
                borderRadius: '999px',
                border: '1px solid rgba(255, 81, 33, 0.55)',
                background: 'transparent',
                color: headingColor,
                fontFamily: 'var(--font-heading)',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <span>{showAll ? 'Show less' : `View all crew (${totalCount})`}</span>
              <ArrowRight size={14} strokeWidth={2.2} color="#ff5121" />
            </button>
          )}
        </div>
      </div>

      {/* Member Detail Modal (closes on backdrop click or Escape) */}
      {selectedMember && (
        <div
          onClick={() => setSelectedMember(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(10, 8, 7, 0.78)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '520px',
              borderRadius: '20px',
              overflow: 'hidden',
              background: isLight ? '#ffffff' : '#171311',
              border: `1px solid ${cardBorder}`,
              boxShadow: '0 30px 70px rgba(0, 0, 0, 0.55)',
              position: 'relative',
            }}
          >
            <button
              type="button"
              aria-label="Close member profile"
              onClick={() => setSelectedMember(null)}
              style={{
                position: 'absolute',
                top: '14px',
                right: '14px',
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                border: `1px solid ${cardBorder}`,
                background: isLight ? 'rgba(255,255,255,0.88)' : 'rgba(0,0,0,0.55)',
                color: headingColor,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                zIndex: 5,
              }}
            >
              <X size={16} strokeWidth={2.2} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', padding: '26px' }}>
              <div
                style={{
                  position: 'relative',
                  width: '112px',
                  height: '112px',
                  borderRadius: '16px',
                  overflow: 'hidden',
                  flexShrink: 0,
                  background: isLight ? '#efe9de' : '#241d19',
                  border: '1px solid rgba(255, 81, 33, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {resolveMemberPhoto(selectedMember) ? (
                  <img
                    src={getAssetDisplayUrl(resolveMemberPhoto(selectedMember))}
                    alt={selectedMember.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top' }}
                  />
                ) : (
                  <span
                    style={{
                      fontFamily: 'var(--font-heading)',
                      fontSize: '30px',
                      fontWeight: 700,
                      color: '#ff5121',
                    }}
                  >
                    {getInitials(selectedMember.name)}
                  </span>
                )}
              </div>

              <div style={{ minWidth: 0 }}>
                <span
                  style={{
                    display: 'inline-block',
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '0.8px',
                    textTransform: 'uppercase',
                    color: '#ff5121',
                    marginBottom: '6px',
                  }}
                >
                  {selectedMember.department}
                </span>
                <h3
                  style={{
                    margin: '0 0 4px',
                    fontFamily: 'var(--font-heading)',
                    fontSize: '22px',
                    fontWeight: 800,
                    color: headingColor,
                  }}
                >
                  {selectedMember.name}
                </h3>
                <div style={{ fontSize: '13.5px', color: mutedTextColor, fontWeight: 500 }}>
                  {selectedMember.role}
                </div>
              </div>
            </div>

            {selectedMember.bio && (
              <div
                style={{
                  padding: selectedMember.socials?.some((s) => (s.url || '').trim())
                    ? '0 26px 18px'
                    : '0 26px 26px',
                  fontSize: '14px',
                  lineHeight: 1.6,
                  color: subTextColor,
                }}
              >
                {selectedMember.bio}
              </div>
            )}

            {Array.isArray(selectedMember.socials) &&
              selectedMember.socials.some((s) => (s.url || '').trim()) && (
                <div
                  style={{
                    padding: '14px 26px 24px',
                    borderTop: `1px solid ${dividerColor}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <span
                    style={{
                      fontSize: '11.5px',
                      fontWeight: 700,
                      letterSpacing: '0.8px',
                      textTransform: 'uppercase',
                      color: mutedTextColor,
                    }}
                  >
                    Connect
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    {selectedMember.socials
                      .filter((s) => (s.url || '').trim())
                      .map((soc, sIdx) => {
                        const rawUrl = (soc.url || '').trim();
                        const href = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
                        return (
                          <a
                            key={soc.id || sIdx}
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`${selectedMember.name} on ${soc.platform}`}
                            aria-label={`${selectedMember.name} on ${soc.platform}`}
                            className="ccm-team-social-btn"
                            style={{
                              width: '36px',
                              height: '36px',
                              borderRadius: '50%',
                              border: `1px solid ${cardBorder}`,
                              background: isLight ? 'rgba(28, 24, 21, 0.04)' : 'rgba(255, 255, 255, 0.05)',
                              color: headingColor,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              textDecoration: 'none',
                              transition: 'all 0.2s ease',
                            }}
                          >
                            <SocialPlatformIcon platform={soc.platform} size={16} />
                          </a>
                        );
                      })}
                  </div>
                </div>
              )}
          </div>
        </div>
      )}

      <style>{`
        .ccm-team-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 16px;
        }
        .ccm-team-card {
          transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.22s ease, box-shadow 0.22s ease;
        }
        .ccm-team-card:hover {
          transform: translateY(-3px);
          border-color: rgba(255, 81, 33, 0.55) !important;
          box-shadow: 0 14px 32px rgba(255, 81, 33, 0.14) !important;
        }
        .ccm-team-card:hover .ccm-team-arrow {
          background: #ff5121;
          border-color: #ff5121;
          color: #ffffff !important;
          transform: translateX(2px);
        }
        .ccm-team-social-btn:hover {
          background: #ff5121 !important;
          border-color: #ff5121 !important;
          color: #ffffff !important;
          transform: translateY(-2px);
        }
        @media (max-width: 1200px) {
          .ccm-team-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }
        @media (max-width: 860px) {
          .ccm-team-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .ccm-team-section {
            padding: 64px 18px 58px !important;
          }
          .ccm-team-deco-lines {
            width: 135vw !important;
            top: 8px !important;
            right: -12vw !important;
          }
        }
        @media (max-width: 560px) {
          .ccm-team-grid {
            grid-template-columns: 1fr;
          }
          .ccm-team-filter-line {
            display: none !important;
          }
        }
      `}</style>
    </section>
  );
};
