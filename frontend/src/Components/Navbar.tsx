import React, { useState, useEffect, useRef } from 'react';
import { CinecraftMediaLogo } from './Icons';
import { usePublicContent } from '../context/PublicContentContext';
import { getAssetDisplayUrl } from '../admin/api';

interface NavbarProps {
  onNavigateSection?: (sectionId: string) => void;
}

type NavKey = 'work' | 'services' | 'about' | 'team' | 'contact';

// 8 distinct hand-drawn SVG doodle underline paths
const DOODLE_PATHS = [
  // 1. Loop doodle with underside flourish curl (Screenshot 1 style)
  'M 2,7 C 28,5 62,6 88,7 C 94,7.5 97,10 94,12.5 C 90,15.5 76,15.8 55,14.5 C 38,13.2 24,13.5 12,14.2',

  // 2. Smooth hand-drawn wave / wiggle (Screenshot 2 style)
  'M 2,9 C 16,3.5 32,15.5 48,8.5 C 64,2.5 78,14.5 96,8',

  // 3. Fluid undulating curve (Screenshot 3 style)
  'M 2,9 C 24,13.5 48,3.5 70,10 C 82,13.5 90,5.5 98,7.5',

  // 4. Double ripple / rhythmic doodle (Screenshot 4 style)
  'M 2,8 C 10,2.5 18,14.5 32,7.5 C 44,2 54,14.5 68,7 C 78,2 88,14.5 98,7.5',

  // 5. Smiling curved upward arch (Screenshot 5 style)
  'M 2,5 C 25,14.5 75,14.5 98,5.5',

  // 6. Loop-de-loop knot in the center
  'M 2,10 C 24,8.5 38,8.5 46,5.5 C 51,2.5 54,11 49,13 C 44,15 41,7 50,6 C 62,5 78,10.5 98,9.5',

  // 7. Dynamic swoosh with subtle upward flick
  'M 2,12 C 28,6 54,14 78,11 C 88,10 94,6.5 98,3.5',

  // 8. Layered return scribble / double trace
  'M 2,7 C 32,5 68,5 98,7 C 88,10.5 72,13.5 52,13.5 C 36,13.5 18,14.5 5,14',
];

interface AnimatedUnderlineProps {
  navKey: NavKey;
  variantIndex: number;
  renderKey: number;
  isStudiosTheme: boolean;
}

const AnimatedUnderline: React.FC<AnimatedUnderlineProps> = ({
  navKey,
  variantIndex,
  renderKey,
  isStudiosTheme,
}) => {
  const pathData = DOODLE_PATHS[variantIndex % DOODLE_PATHS.length];
  const strokeColor = isStudiosTheme ? '#055dff' : '#ff5121';

  return (
    <svg
      key={`${navKey}-${variantIndex}-${renderKey}`}
      viewBox="0 0 100 20"
      preserveAspectRatio="none"
      fill="none"
      style={{
        position: 'absolute',
        left: '-6%',
        right: '-6%',
        bottom: '-7px',
        width: '112%',
        height: '13px',
        overflow: 'visible',
        pointerEvents: 'none',
      }}
    >
      <path
        d={pathData}
        pathLength={100}
        stroke={strokeColor}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        className="nav-underline-path"
      />
    </svg>
  );
};

export const Navbar: React.FC<NavbarProps> = ({ onNavigateSection }) => {
  const { content } = usePublicContent();
  const [scrolled, setScrolled] = useState(false);
  const [activeHover, setActiveHover] = useState<NavKey | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [servicesAccordionOpen, setServicesAccordionOpen] = useState(false);
  const leaveTimeoutRef = useRef<number | null>(null);
  const desktopNavRef = useRef<HTMLDivElement>(null);
  const mobileToggleBtnRef = useRef<HTMLButtonElement>(null);
  const mobileDrawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeHover === null && !mobileMenuOpen) return;

    const handleOutsideClick = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (activeHover !== null && desktopNavRef.current && !desktopNavRef.current.contains(target)) {
        setActiveHover(null);
      }
      if (
        mobileMenuOpen &&
        mobileDrawerRef.current &&
        !mobileDrawerRef.current.contains(target) &&
        (!mobileToggleBtnRef.current || !mobileToggleBtnRef.current.contains(target))
      ) {
        setMobileMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveHover(null);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick, { passive: true });
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [activeHover, mobileMenuOpen]);

  // Maintain separate variant index and render count for each nav item
  const [underlineVariants, setUnderlineVariants] = useState<Record<NavKey, number>>({
    work: 0,
    services: 1,
    about: 2,
    team: 4,
    contact: 3,
  });

  const [underlineKeys, setUnderlineKeys] = useState<Record<NavKey, number>>({
    work: 0,
    services: 0,
    about: 0,
    team: 0,
    contact: 0,
  });

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 80);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLinkClick = (id: string, e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    setActiveHover(null);
    setMobileMenuOpen(false);
    if (onNavigateSection) {
      onNavigateSection(id);
    } else {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  // When hovering, cycle to a DIFFERENT doodle underline every single time
  const handleNavMouseEnter = (key: NavKey) => {
    if (leaveTimeoutRef.current) {
      clearTimeout(leaveTimeoutRef.current);
      leaveTimeoutRef.current = null;
    }

    // Pick a new variant different from current
    setUnderlineVariants((prev) => {
      const current = prev[key];
      let next = (current + 1 + Math.floor(Math.random() * (DOODLE_PATHS.length - 1))) % DOODLE_PATHS.length;
      if (next === current) {
        next = (current + 1) % DOODLE_PATHS.length;
      }
      return { ...prev, [key]: next };
    });

    // Increment renderKey to re-trigger the CSS draw-in animation
    setUnderlineKeys((prev) => ({
      ...prev,
      [key]: prev[key] + 1,
    }));

    setActiveHover(key);
  };

  const handleContainerMouseLeave = () => {
    leaveTimeoutRef.current = window.setTimeout(() => {
      setActiveHover(null);
    }, 160);
  };

  const handleContainerMouseEnter = () => {
    if (leaveTimeoutRef.current) {
      clearTimeout(leaveTimeoutRef.current);
      leaveTimeoutRef.current = null;
    }
  };

  const isDropdownOpen = activeHover === 'work' || activeHover === 'services' || activeHover === 'about';
  const isStudiosTheme = false;

  const getLinkColor = (key: NavKey) => {
    if (activeHover) {
      return activeHover === key ? '#ff5121' : 'var(--swatch--light-o60)';
    }
    return 'var(--swatch--light)';
  };

  return (
    <>
      <nav
        className={`lxl-navbar ${scrolled ? 'is-scrolled' : ''}`}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          zIndex: 1000,
          padding: '20px 36px',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          transition: 'background-color 0.3s ease, border-color 0.3s ease',
          pointerEvents: 'none',
        }}
      >
        {/* Left Brand Logo (fades in on scroll) */}
        <div
          className="lxl-navbar-brand"
          style={{
            pointerEvents: 'auto',
            paddingTop: '8px',
            opacity: scrolled ? 1 : 0,
            transform: scrolled ? 'translateY(0)' : 'translateY(-8px)',
            transition: 'opacity 0.3s ease, transform 0.3s ease',
          }}
        >
          <a
            href="#hero"
            onClick={(e) => handleLinkClick('hero', e)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}
          >
            <CinecraftMediaLogo height={30} />
            {/* "CineCraft" styled text: cursive "Cine" + bold "craft" */}
            <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: '1px' }}>
              <span
                className="lxl-navbar-script"
                style={{
                  fontFamily: 'var(--font-script)',
                  fontSize: '22px',
                  fontWeight: 400,
                  color: '#ff5121',
                  lineHeight: 1,
                  letterSpacing: '-0.5px',
                }}
              >
                Cine
              </span>
              <span
                className="lxl-navbar-craft"
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: '16px',
                  fontWeight: 700,
                  color: 'var(--swatch--light)',
                  letterSpacing: '0.3px',
                  textTransform: 'lowercase',
                }}
              >
                craft
              </span>
            </span>
          </a>
        </div>

        {/* Right Desktop Nav Card Container */}
        <div
          ref={desktopNavRef}
          className={`desktop-nav-card ${isStudiosTheme ? 'ccm-studios-popup-active' : ''}`}
          onMouseEnter={handleContainerMouseEnter}
          onMouseLeave={handleContainerMouseLeave}
          style={{
            pointerEvents: 'auto',
            width: '490px',
            maxWidth: 'calc(100vw - 72px)',
            height: isStudiosTheme ? 'auto' : undefined,
            maxHeight: isStudiosTheme ? 'none' : isDropdownOpen ? 'calc(100vh - 40px)' : 'none',
            overflowY: isStudiosTheme ? 'hidden' : isDropdownOpen ? 'auto' : 'visible',
            overflow: isStudiosTheme ? 'hidden' : undefined,
            borderRadius: '24px',
            backgroundColor: isStudiosTheme
              ? undefined
              : isDropdownOpen
                ? 'var(--swatch--card-bg, #211c19)'
                : scrolled
                  ? 'var(--swatch--panel-bg, rgba(33, 28, 25, 0.85))'
                  : 'transparent',
            backdropFilter: !isDropdownOpen && scrolled ? 'blur(16px)' : 'none',
            border: isStudiosTheme
              ? undefined
              : isDropdownOpen
                ? '1px solid var(--swatch--dark-border, rgba(252, 242, 189, 0.12))'
                : scrolled
                  ? '1px solid var(--swatch--dark-border, rgba(252, 242, 189, 0.08))'
                  : '1px solid transparent',
            boxShadow: isStudiosTheme
              ? undefined
              : isDropdownOpen
                ? '0 24px 60px rgba(0, 0, 0, 0.7)'
                : 'none',
            padding: isDropdownOpen ? '18px 22px 22px 22px' : '12px 18px',
            transition:
              'background-color 0.28s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.28s ease, box-shadow 0.28s ease, padding 0.28s ease',
          }}
        >
          {/* Top Nav Links Row (Work, Services, LxL Studios, About, Contact) */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              userSelect: 'none',
            }}
          >
            {/* 1. Work */}
            <div
              style={{ position: 'relative' }}
              onMouseEnter={() => handleNavMouseEnter('work')}
            >
              <button
                onClick={(e) => handleLinkClick('featured-projects', e)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-heading)',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  letterSpacing: '0.4px',
                  color: getLinkColor('work'),
                  padding: '6px 2px',
                  transition: 'color 0.2s ease',
                  outline: 'none',
                }}
              >
                Work
              </button>
              {activeHover === 'work' && (
                <AnimatedUnderline
                  navKey="work"
                  variantIndex={underlineVariants.work}
                  renderKey={underlineKeys.work}
                  isStudiosTheme={isStudiosTheme}
                />
              )}
            </div>

            {/* 2. Services */}
            <div
              style={{ position: 'relative' }}
              onMouseEnter={() => handleNavMouseEnter('services')}
            >
              <button
                onClick={(e) => handleLinkClick('services-stack', e)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-heading)',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  letterSpacing: '0.4px',
                  color: getLinkColor('services'),
                  padding: '6px 2px',
                  transition: 'color 0.2s ease',
                  outline: 'none',
                }}
              >
                Services
              </button>
              {activeHover === 'services' && (
                <AnimatedUnderline
                  navKey="services"
                  variantIndex={underlineVariants.services}
                  renderKey={underlineKeys.services}
                  isStudiosTheme={isStudiosTheme}
                />
              )}
            </div>

            {/* 3. About Us */}
            <div
              style={{ position: 'relative' }}
              onMouseEnter={() => handleNavMouseEnter('about')}
            >
              <button
                onClick={(e) => handleLinkClick('why-lxl', e)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-heading)',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  letterSpacing: '0.4px',
                  color: getLinkColor('about'),
                  padding: '6px 2px',
                  transition: 'color 0.2s ease',
                  outline: 'none',
                }}
              >
                About Us
              </button>
              {activeHover === 'about' && (
                <AnimatedUnderline
                  navKey="about"
                  variantIndex={underlineVariants.about}
                  renderKey={underlineKeys.about}
                  isStudiosTheme={isStudiosTheme}
                />
              )}
            </div>

            {/* 4. Team */}
            <div
              style={{ position: 'relative' }}
              onMouseEnter={() => handleNavMouseEnter('team')}
            >
              <button
                onClick={(e) => handleLinkClick('team', e)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-heading)',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  letterSpacing: '0.4px',
                  color: getLinkColor('team'),
                  padding: '6px 2px',
                  transition: 'color 0.2s ease',
                  outline: 'none',
                }}
              >
                Team
              </button>
              {activeHover === 'team' && (
                <AnimatedUnderline
                  navKey="team"
                  variantIndex={underlineVariants.team}
                  renderKey={underlineKeys.team}
                  isStudiosTheme={isStudiosTheme}
                />
              )}
            </div>

            {/* 5. Contact */}
            <div
              style={{ position: 'relative' }}
              onMouseEnter={() => handleNavMouseEnter('contact')}
            >
              <button
                onClick={(e) => handleLinkClick('footer', e)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-heading)',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  letterSpacing: '0.4px',
                  color: getLinkColor('contact'),
                  padding: '6px 2px',
                  transition: 'color 0.2s ease',
                  outline: 'none',
                }}
              >
                Contact
              </button>
              {activeHover === 'contact' && (
                <AnimatedUnderline
                  navKey="contact"
                  variantIndex={underlineVariants.contact}
                  renderKey={underlineKeys.contact}
                  isStudiosTheme={isStudiosTheme}
                />
              )}
            </div>
          </div>

          {/* Dropdown Content Body */}
          {isDropdownOpen && (
            <div
              key={activeHover}
              className="nav-dropdown-enter"
              style={{
                marginTop: isStudiosTheme ? '14px' : '18px',
                paddingTop: isStudiosTheme ? '12px' : '16px',
                borderTop: isStudiosTheme
                  ? '1px solid rgba(5, 93, 255, 0.12)'
                  : '1px solid rgba(252, 242, 189, 0.08)',
              }}
            >
              {/* Dropdown Panel 1: WORK */}
              {activeHover === 'work' && (
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {/* Scrollable Work items list with compact height */}
                  <div
                    className="nav-work-scroll"
                    style={{
                      maxHeight: '260px',
                      overflowY: 'auto',
                      overflowX: 'hidden',
                      paddingRight: '6px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    {content.work.projects.map((p, i) => (
                      <div
                        key={p.id || i}
                        onClick={(e) => handleLinkClick(`event:${p.id}`, e)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '14px',
                          padding: '6px 8px',
                          borderRadius: '12px',
                          cursor: 'pointer',
                          transition: 'background-color 0.2s ease, transform 0.2s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = 'var(--swatch--light-o10)';
                          e.currentTarget.style.transform = 'translateX(4px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'transparent';
                          e.currentTarget.style.transform = 'translateX(0)';
                        }}
                      >
                        <img
                          src={getAssetDisplayUrl(p.image)}
                          alt={p.title}
                          style={{
                            width: '58px',
                            height: '58px',
                            objectFit: 'cover',
                            borderRadius: '10px',
                            flexShrink: 0,
                          }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              fontFamily: 'var(--font-heading)',
                              fontSize: '13.5px',
                              fontWeight: 700,
                              color: 'var(--swatch--light)',
                              letterSpacing: '0.5px',
                              textTransform: 'uppercase',
                              lineHeight: 1.25,
                            }}
                          >
                            {p.title}
                          </div>
                          <div
                            style={{
                              fontFamily: 'var(--font-body)',
                              fontSize: '11.5px',
                              color: 'var(--swatch--text-sub)',
                              marginTop: '3px',
                              lineHeight: 1.35,
                            }}
                          >
                            {p.category}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Fixed / Sticky Bottom Bar with "All work" CTA Button */}
                  <div
                    style={{
                      position: 'sticky',
                      bottom: 0,
                      marginTop: '12px',
                      paddingTop: '12px',
                      borderTop: '1px solid var(--swatch--dark-border)',
                      backgroundColor: 'inherit',
                      zIndex: 3,
                    }}
                  >
                    <button
                      onClick={(e) => handleLinkClick('featured-projects', e)}
                      style={{
                        width: '100%',
                        padding: '12px 20px',
                        backgroundColor: '#ff5121',
                        color: '#ffffff',
                        borderRadius: '9999px',
                        border: 'none',
                        fontFamily: 'var(--font-heading)',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        transition: 'background-color 0.2s ease, transform 0.15s ease',
                        boxShadow: '0 6px 20px rgba(255, 81, 33, 0.35)',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#ff673b')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#ff5121')}
                    >
                      <span>All work</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Dropdown Panel 2: SERVICES (Screenshot 2) */}
              {activeHover === 'services' && (
                <div>
                  <div style={{ display: 'flex', flexDirection: 'column', marginBottom: '16px' }}>
                    {content.services.items.map((srv, idx, arr) => (
                      <div
                        key={srv.id || idx}
                        onClick={(e) => handleLinkClick('services-stack', e)}
                        style={{
                          padding: '10px 4px',
                          borderBottom:
                            idx !== arr.length - 1
                              ? '1px solid rgba(252, 242, 189, 0.08)'
                              : 'none',
                          fontFamily: 'var(--font-heading)',
                          fontSize: '13px',
                          fontWeight: 700,
                          letterSpacing: '0.8px',
                          color: 'var(--swatch--light)',
                          textTransform: 'uppercase',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          transition: 'color 0.2s ease, transform 0.2s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.color = '#ff5121';
                          e.currentTarget.style.transform = 'translateX(6px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.color = 'var(--swatch--light)';
                          e.currentTarget.style.transform = 'translateX(0)';
                        }}
                      >
                        <span>{srv.title}</span>
                      </div>
                    ))}
                  </div>

                  {/* All services button */}
                  <button
                    onClick={(e) => handleLinkClick('services-stack', e)}
                    style={{
                      width: '100%',
                      padding: '13px 20px',
                      backgroundColor: '#c84822',
                      color: 'var(--swatch--light)',
                      borderRadius: '9999px',
                      border: 'none',
                      fontFamily: 'var(--font-heading)',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      transition: 'background-color 0.2s ease, transform 0.15s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#d8522a')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#c84822')}
                  >
                    <span>All services</span>
                  </button>
                </div>
              )}

              {/* Dropdown Panel 3: ABOUT US (Home Section + Dedicated /about Page) */}
              {activeHover === 'about' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <div
                      style={{
                        fontFamily: 'var(--font-script)',
                        fontSize: '20px',
                        color: '#ff5121',
                        marginBottom: '2px',
                      }}
                    >
                      {content.about.eyebrow || 'About Us'}
                    </div>
                    <div
                      style={{
                        fontFamily: 'var(--font-heading)',
                        fontSize: '16px',
                        fontWeight: 700,
                        color: 'var(--swatch--light)',
                        marginBottom: '6px',
                      }}
                    >
                      {content.about.title}
                    </div>
                    <p
                      style={{
                        margin: 0,
                        fontSize: '12.5px',
                        lineHeight: 1.5,
                        color: 'var(--swatch--text-sub)',
                      }}
                    >
                      {content.about.description}
                    </p>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {content.about.values.slice(0, 3).map((val) => (
                      <div
                        key={val.id}
                        onClick={(e) => handleLinkClick('why-lxl', e)}
                        style={{
                          padding: '8px 10px',
                          borderRadius: '10px',
                          backgroundColor: 'var(--swatch--light-o10)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          transition: 'transform 0.15s ease',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateX(4px)')}
                        onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateX(0)')}
                      >
                        <span
                          style={{
                            fontFamily: 'var(--font-heading)',
                            fontSize: '12px',
                            fontWeight: 700,
                            color: 'var(--swatch--light)',
                          }}
                        >
                          {val.title}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: '10px', paddingTop: '4px' }}>
                    <button
                      onClick={(e) => handleLinkClick('why-lxl', e)}
                      style={{
                        flex: 1,
                        padding: '11px 14px',
                        backgroundColor: 'var(--swatch--light-o10)',
                        color: 'var(--swatch--light)',
                        borderRadius: '9999px',
                        border: '1px solid var(--swatch--dark-border)',
                        fontFamily: 'var(--font-heading)',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      About Section
                    </button>
                    <button
                      onClick={(e) => handleLinkClick('about-page', e)}
                      style={{
                        flex: 1.2,
                        padding: '11px 16px',
                        backgroundColor: '#ff5121',
                        color: '#ffffff',
                        borderRadius: '9999px',
                        border: 'none',
                        fontFamily: 'var(--font-heading)',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        boxShadow: '0 6px 18px rgba(255, 81, 33, 0.35)',
                      }}
                    >
                      <span>About Us Page</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile Hamburger Button */}
        <button
          ref={mobileToggleBtnRef}
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle mobile menu"
          className="mobile-toggle"
          style={{
            pointerEvents: 'auto',
            display: 'none',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: '6px',
            width: '40px',
            height: '40px',
            padding: '8px',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          <span
            style={{
              width: '100%',
              height: '2px',
              backgroundColor: 'var(--swatch--light)',
              transition: 'all 0.3s ease',
              transform: mobileMenuOpen ? 'rotate(45deg) translate(5px, 6px)' : 'none',
            }}
          />
          <span
            style={{
              width: '100%',
              height: '2px',
              backgroundColor: 'var(--swatch--light)',
              transition: 'all 0.3s ease',
              transform: mobileMenuOpen ? 'rotate(-45deg) translate(3px, -3px)' : 'none',
            }}
          />
        </button>
      </nav>

      {/* Mobile Drawer Panel */}
      {mobileMenuOpen && (
        <div
          ref={mobileDrawerRef}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 999,
            backgroundColor: 'var(--swatch--body-bg, #1e1816)',
            padding: '82px 24px 32px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            overflowY: 'auto',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <button
              onClick={() => handleLinkClick('featured-projects')}
              style={{
                background: 'none',
                border: 'none',
                fontFamily: 'var(--font-heading)',
                fontSize: '18px',
                fontWeight: 600,
                textAlign: 'left',
                color: 'var(--swatch--light)',
                padding: '4px 0',
                cursor: 'pointer',
              }}
            >
              Work
            </button>

            <div>
              <button
                onClick={() => setServicesAccordionOpen(!servicesAccordionOpen)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                  background: 'none',
                  border: 'none',
                  fontFamily: 'var(--font-heading)',
                  fontSize: '18px',
                  fontWeight: 600,
                  textAlign: 'left',
                  color: 'var(--swatch--light)',
                  padding: '4px 0',
                  cursor: 'pointer',
                }}
              >
                <span>Services</span>
                <span
                  style={{
                    transform: servicesAccordionOpen ? 'rotate(180deg)' : 'none',
                    transition: 'transform 0.2s ease',
                    fontSize: '13px',
                  }}
                >
                  ▼
                </span>
              </button>
              {servicesAccordionOpen && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px', paddingLeft: '12px' }}>
                  {content.services.items.map((srv, idx) => (
                    <div
                      key={srv.id || idx}
                      onClick={() => handleLinkClick('services-stack')}
                      style={{
                        fontSize: '14px',
                        color: 'var(--swatch--light-o80)',
                        fontWeight: 500,
                        cursor: 'pointer',
                      }}
                    >
                      {srv.title}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <button
                onClick={() => handleLinkClick('why-lxl')}
                style={{
                  background: 'none',
                  border: 'none',
                  fontFamily: 'var(--font-heading)',
                  fontSize: '18px',
                  fontWeight: 600,
                  textAlign: 'left',
                  color: 'var(--swatch--light)',
                  padding: '4px 0',
                  cursor: 'pointer',
                }}
              >
                About Us
              </button>
              <button
                onClick={() => handleLinkClick('about-page')}
                style={{
                  background: 'none',
                  border: 'none',
                  fontFamily: 'var(--font-body)',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  textAlign: 'left',
                  color: '#ff5121',
                  padding: '2px 0 4px 12px',
                  cursor: 'pointer',
                }}
              >
                Full About Us Story Page
              </button>
            </div>

            <button
              onClick={() => handleLinkClick('team')}
              style={{
                background: 'none',
                border: 'none',
                fontFamily: 'var(--font-heading)',
                fontSize: '18px',
                fontWeight: 600,
                textAlign: 'left',
                color: 'var(--swatch--light)',
                padding: '4px 0',
                cursor: 'pointer',
              }}
            >
              Team
            </button>

            <button
              onClick={() => handleLinkClick('footer')}
              style={{
                background: 'none',
                border: 'none',
                fontFamily: 'var(--font-heading)',
                fontSize: '18px',
                fontWeight: 600,
                textAlign: 'left',
                color: 'var(--swatch--light)',
                padding: '4px 0',
                cursor: 'pointer',
              }}
            >
              Contact
            </button>
          </div>

          <div style={{ paddingTop: '20px', borderTop: '1px solid rgba(252, 242, 189, 0.1)' }}>
            <div style={{ color: 'var(--swatch--light-o60)', fontSize: '12px', lineHeight: 1.6 }}>
              360° creative agency for TV &amp; entertainment.
              <br />
              Kolhapur &bull; Maharashtra &bull; Worldwide
            </div>
          </div>
        </div>
      )}

      <style>{`
        /* Smooth draw-in animation for hand-drawn SVG doodle underline */
        .nav-underline-path {
          stroke-dasharray: 100;
          stroke-dashoffset: 100;
          animation: drawUnderlineStroke 0.38s cubic-bezier(0.25, 1, 0.45, 1) forwards;
        }

        @keyframes drawUnderlineStroke {
          0% {
            stroke-dashoffset: 100;
            opacity: 0.15;
          }
          20% {
            opacity: 1;
          }
          100% {
            stroke-dashoffset: 0;
            opacity: 1;
          }
        }

        .nav-work-scroll::-webkit-scrollbar {
          width: 5px;
        }
        .nav-work-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .nav-work-scroll::-webkit-scrollbar-thumb {
          background: var(--swatch--dark-border);
          border-radius: 4px;
        }
        .nav-work-scroll::-webkit-scrollbar-thumb:hover {
          background: var(--swatch--brand);
        }

        .nav-dropdown-enter {
          animation: navDropdownFadeIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @keyframes navDropdownFadeIn {
          from {
            opacity: 0;
            transform: translateY(-6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* CCM Studios Exclusive Cinematic Transition & Light Flare Sweep */
        .desktop-nav-card.ccm-studios-popup-active,
        [data-theme="dark"] .desktop-nav-card.ccm-studios-popup-active,
        [data-theme="light"] .desktop-nav-card.ccm-studios-popup-active {
          background: linear-gradient(145deg, #f0f7ff 0%, #e1effa 45%, #d4eafd 100%) !important;
          border: 1px solid rgba(5, 93, 255, 0.35) !important;
          box-shadow: 0 28px 70px -10px rgba(5, 93, 255, 0.35),
                      0 0 35px rgba(5, 93, 255, 0.2),
                      inset 0 1px 0 rgba(255, 255, 255, 0.95) !important;
          position: relative;
          overflow: hidden;
          animation: ccmCardAuraBloomLight 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        /* Typography theming for dark & light modes inside CCM Studios popup - exact light theme appearance */
        .ccm-craft-text,
        [data-theme="dark"] .ccm-craft-text,
        [data-theme="light"] .ccm-craft-text {
          color: #0d1522 !important;
        }

        .ccm-studios-desc,
        [data-theme="dark"] .ccm-studios-desc,
        [data-theme="light"] .ccm-studios-desc {
          color: #28323e !important;
        }

        /* Prismatic light sweep ray across the card on hover */
        .desktop-nav-card.ccm-studios-popup-active::before {
          content: '';
          position: absolute;
          top: -60%;
          left: -60%;
          width: 220%;
          height: 220%;
          background: linear-gradient(
            108deg,
            transparent 25%,
            rgba(255, 255, 255, 0.65) 45%,
            rgba(5, 93, 255, 0.32) 50%,
            rgba(255, 255, 255, 0.8) 54%,
            transparent 72%
          );
          pointer-events: none;
          animation: ccmLightSweep 0.58s cubic-bezier(0.22, 1, 0.36, 1) forwards;
          z-index: 1;
        }

        .ccm-studios-content-panel {
          position: relative;
          z-index: 2;
          animation: ccmContentReveal 0.38s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @keyframes ccmCardAuraBloomDark {
          0% {
            filter: brightness(0.9);
            box-shadow: 0 12px 35px rgba(0, 0, 0, 0.7);
          }
          45% {
            box-shadow: 0 32px 85px -10px rgba(5, 93, 255, 0.6),
                        0 0 50px rgba(5, 93, 255, 0.4);
          }
          100% {
            filter: brightness(1);
            box-shadow: 0 28px 70px -10px rgba(5, 93, 255, 0.5),
                        0 0 40px rgba(5, 93, 255, 0.28),
                        inset 0 1px 0 rgba(255, 255, 255, 0.15);
          }
        }

        @keyframes ccmCardAuraBloomLight {
          0% {
            filter: brightness(0.92);
            box-shadow: 0 12px 35px rgba(0, 0, 0, 0.3);
          }
          45% {
            box-shadow: 0 32px 85px -10px rgba(5, 93, 255, 0.45),
                        0 0 45px rgba(5, 93, 255, 0.3);
          }
          100% {
            filter: brightness(1);
            box-shadow: 0 28px 70px -10px rgba(5, 93, 255, 0.35),
                        0 0 35px rgba(5, 93, 255, 0.2),
                        inset 0 1px 0 rgba(255, 255, 255, 0.95);
          }
        }

        @keyframes ccmLightSweep {
          0% {
            transform: translateX(-100%) rotate(-12deg);
            opacity: 0;
          }
          25% {
            opacity: 1;
          }
          100% {
            transform: translateX(100%) rotate(-12deg);
            opacity: 0;
          }
        }

        @keyframes ccmContentReveal {
          0% {
            opacity: 0;
            transform: translateY(6px);
            filter: blur(2px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
            filter: blur(0);
          }
        }

        @media (max-width: 868px) {
          .lxl-navbar {
            padding: 12px 14px !important;
            align-items: center !important;
          }
          .lxl-navbar.is-scrolled {
            background-color: var(--swatch--panel-bg, rgba(24, 19, 17, 0.88)) !important;
            backdrop-filter: blur(14px) !important;
            border-bottom: 1px solid var(--swatch--dark-border, rgba(252, 242, 189, 0.08)) !important;
          }
          .lxl-navbar-brand {
            padding-top: 0 !important;
          }
          .lxl-navbar-brand img,
          .lxl-navbar-brand svg {
            height: 24px !important;
            width: auto !important;
          }
          .lxl-navbar-script {
            font-size: 18px !important;
          }
          .lxl-navbar-craft {
            font-size: 13.5px !important;
          }
          .desktop-nav-card {
            display: none !important;
          }
          .mobile-toggle {
            display: flex !important;
          }
        }
      `}</style>
    </>
  );
};
