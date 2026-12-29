import React, { useState, useEffect, useRef, useCallback } from 'react';
import './admin.css';
import type {
  AdminUser,
  AdminNotification,
  ThemeConfig,
  SectionContent,
  MediaAsset,
} from './types';
import type { HrmsStoreSnapshot } from './hrTypes';
import {
  apiGetTheme,
  apiGetContent,
  apiGetAssets,
  clearStoredToken,
  getStoredToken,
  setStoredToken,
  apiGetCurrentUser,
  apiLogout,
  apiSetPassword,
  getSocketUrl,
  apiGetNotifications,
  apiMarkNotificationsRead,
  apiApproveAdminRequest,
  apiRejectAdminRequest,
} from './api';
import { hrApi } from './hrApi';
import { INITIAL_HR_SNAPSHOT } from './hrSeedData';
import {
  INITIAL_THEME,
  INITIAL_SECTIONS,
  INITIAL_ASSETS,
} from './mockData';

import { CmsStudioView } from './CmsStudioView';
import { AdminAuthModal } from './AdminAuthModal';
import { useTheme } from '../context/ThemeContext';
import { CinecraftMediaLogo } from '../Components/Icons';
import { HrDashboardView } from './hr/HrDashboardView';
import { WorkforceView } from './hr/WorkforceView';
import { AttendanceView } from './hr/AttendanceView';
import { LeaveView } from './hr/LeaveView';
import { PayrollView } from './hr/PayrollView';
import { PerformanceHiringView } from './hr/PerformanceHiringView';
import { AssetsHelpdeskView } from './hr/AssetsHelpdeskView';
import { MeetingsView } from './hr/MeetingsView';
import { OperationsCrmView } from './hr/OperationsCrmView';
import { PublicPagesManager, type PublicSectionSlug } from './cms/PublicPagesManager';

export type AdminTab =
  | 'site-hero'
  | 'site-services'
  | 'site-work'
  | 'site-about'
  | 'site-studios'
  | 'site-footer'
  | 'site-social'
  | 'ccm-studio'
  | 'dashboard'
  | 'workforce'
  | 'attendance'
  | 'leaves'
  | 'payroll'
  | 'performance'
  | 'assets'
  | 'meetings'
  | 'operations';

interface AdminDashboardProps {
  onBackToPublicSite: () => void;
}

const TAB_CONFIG: Record<
  AdminTab,
  { label: string; path: string; title: string; group: 'Public Website' | 'HROne Suite' | 'Operations' }
> = {
  'site-hero': { label: 'Hero & Showreel', path: '/admin/site-hero', title: 'Hero & Showreel', group: 'Public Website' },
  'site-services': { label: 'Services', path: '/admin/site-services', title: 'Services Manager', group: 'Public Website' },
  'site-work': { label: 'Work / Portfolio', path: '/admin/site-work', title: 'Work Showcase', group: 'Public Website' },
  'site-about': { label: 'About / Ethos', path: '/admin/site-about', title: 'About Section', group: 'Public Website' },
  'site-studios': { label: 'Showcase Banner', path: '/admin/site-studios', title: 'Commercial Showcase Banner', group: 'Public Website' },
  'site-footer': { label: 'Footer & Contact', path: '/admin/site-footer', title: 'Footer & Contact', group: 'Public Website' },
  'site-social': { label: 'Social Media', path: '/admin/site-social', title: 'Social Media Links', group: 'Public Website' },
  'ccm-studio': { label: 'CCM Studio', path: '/admin/ccm-studio', title: 'CCM Studio Theme', group: 'Public Website' },
  dashboard: { label: 'Dashboard', path: '/admin/dashboard', title: 'HROne Dashboard', group: 'HROne Suite' },
  workforce: { label: 'Workforce', path: '/admin/workforce', title: 'Workforce & Directory', group: 'HROne Suite' },
  attendance: { label: 'Attendance', path: '/admin/attendance', title: 'Attendance & Shifts', group: 'HROne Suite' },
  leaves: { label: 'Leaves', path: '/admin/leaves', title: 'Leave & Holidays', group: 'HROne Suite' },
  payroll: { label: 'Payroll', path: '/admin/payroll', title: 'Payroll & Expenses', group: 'HROne Suite' },
  performance: { label: 'Performance & ATS', path: '/admin/performance', title: 'PMS & Hiring ATS', group: 'HROne Suite' },
  assets: { label: 'Assets & Desk', path: '/admin/assets', title: 'Assets & Helpdesk', group: 'HROne Suite' },
  meetings: { label: 'Meetings', path: '/admin/meetings', title: 'Meetings & 1-on-1s', group: 'HROne Suite' },
  operations: { label: 'Operations', path: '/admin/operations', title: 'Client Operations & CRM', group: 'Operations' },
};

const parseTabFromPath = (path: string): AdminTab => {
  const clean = path.toLowerCase().replace(/\/+$/, '');
  if (clean.endsWith('/site-hero')) return 'site-hero';
  if (clean.endsWith('/site-services')) return 'site-services';
  if (clean.endsWith('/site-work')) return 'site-work';
  if (clean.endsWith('/site-about')) return 'site-about';
  if (clean.endsWith('/site-studios')) return 'site-studios';
  if (clean.endsWith('/site-footer')) return 'site-footer';
  if (clean.endsWith('/site-social')) return 'site-social';
  if (clean.endsWith('/ccm-studio') || clean.endsWith('/cms') || clean.endsWith('/studio')) return 'ccm-studio';
  if (clean.endsWith('/workforce') || clean.endsWith('/employees') || clean.endsWith('/directory')) return 'workforce';
  if (clean.endsWith('/attendance') || clean.endsWith('/shifts')) return 'attendance';
  if (clean.endsWith('/leaves') || clean.endsWith('/holidays')) return 'leaves';
  if (clean.endsWith('/payroll') || clean.endsWith('/expenses')) return 'payroll';
  if (clean.endsWith('/performance') || clean.endsWith('/hiring') || clean.endsWith('/ats')) return 'performance';
  if (clean.endsWith('/assets') || clean.endsWith('/helpdesk') || clean.endsWith('/policies')) return 'assets';
  if (clean.endsWith('/meetings')) return 'meetings';
  if (clean.endsWith('/operations') || clean.endsWith('/client-operations') || clean.endsWith('/leads')) return 'operations';
  return 'dashboard';
};

const isPublicSectionTab = (tab: AdminTab): tab is PublicSectionSlug =>
  tab === 'site-hero' ||
  tab === 'site-services' ||
  tab === 'site-work' ||
  tab === 'site-about' ||
  tab === 'site-studios' ||
  tab === 'site-footer' ||
  tab === 'site-social';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onBackToPublicSite }) => {
  const { theme: activeTheme, toggleTheme } = useTheme();

  // Active Admin Profile (starts as null, verified via backend JWT/OAuth session)
  const [currentUser, setCurrentUser] = useState<AdminUser | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true);

  const [activeTab, setActiveTab] = useState<AdminTab>(() => {
    if (typeof window !== 'undefined') {
      return parseTabFromPath(window.location.pathname);
    }
    return 'dashboard';
  });

  const contentBodyRef = useRef<HTMLDivElement>(null);

  // Core CMS Data States
  const [theme, setTheme] = useState<ThemeConfig>(INITIAL_THEME);
  const [sections, setSections] = useState<SectionContent>(INITIAL_SECTIONS);
  const [assets, setAssets] = useState<MediaAsset[]>(INITIAL_ASSETS);

  // HROne Enterprise Workforce & HRMS State
  const [hrData, setHrData] = useState<HrmsStoreSnapshot>(INITIAL_HR_SNAPSHOT);

  const refreshHrData = useCallback(async () => {
    const res = await hrApi.getOverview();
    if (res?.snapshot) {
      setHrData(res.snapshot);
    }
  }, []);

  // Live Notifications & Approval Center
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [hasUnread, setHasUnread] = useState<boolean>(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [approvalFeedback, setApprovalFeedback] = useState<{ id: string; msg: string; type: 'success' | 'error' } | null>(null);

  // Set Password Prompt for Google OAuth first-time logins
  const [showSetPasswordModal, setShowSetPasswordModal] = useState<boolean>(false);
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [passwordStatus, setPasswordStatus] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [isSavingPassword, setIsSavingPassword] = useState<boolean>(false);

  // 1. Initial Authentication & Session Verification
  useEffect(() => {
    let isMounted = true;

    const verifySession = async () => {
      setIsAuthChecking(true);
      const params = new URLSearchParams(window.location.search);
      const urlToken = params.get('token');
      if (urlToken) {
        setStoredToken(urlToken);
        const needsPassword = params.get('needs_password') === 'true';
        window.history.replaceState({}, document.title, window.location.pathname);
        if (needsPassword) {
          setShowSetPasswordModal(true);
        }
      }

      const verifiedUser = await apiGetCurrentUser();
      if (isMounted) {
        if (verifiedUser) {
          setCurrentUser(verifiedUser);
          if (verifiedUser.passwordSet === false) {
            setShowSetPasswordModal(true);
          }
          if (window.location.pathname.startsWith('/admin/login') || window.location.pathname === '/admin') {
            window.history.replaceState({}, '', TAB_CONFIG[activeTab].path);
          }
        } else {
          setCurrentUser(null);
          clearStoredToken();
          if (!window.location.pathname.startsWith('/admin/login')) {
            window.history.replaceState({}, '', `/admin/login${window.location.search}`);
          }
        }
        setIsAuthChecking(false);
      }
    };

    verifySession();
    return () => {
      isMounted = false;
    };
  }, []);

  // Load HROne Workforce data once authenticated
  useEffect(() => {
    if (currentUser) {
      refreshHrData();
    }
  }, [currentUser, refreshHrData]);

  // 2. Real-time WebSocket connection for active admin to receive live candidate requests
  useEffect(() => {
    if (!currentUser) return;
    let isMounted = true;
    let ws: WebSocket | null = null;

    try {
      const wsUrl = getSocketUrl();
      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        ws?.send(JSON.stringify({ type: 'subscribe_admin', token: getStoredToken() }));
      };

      ws.onmessage = (event) => {
        if (!isMounted) return;
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'new_access_request' && data.request) {
            setNotifications((prev) => {
              const exists = prev.some((n) => n.id === data.request.id);
              if (exists) return prev;
              return [data.request, ...prev];
            });
            setHasUnread(true);
          } else if (data.type === 'request_status_update') {
            setNotifications((prev) =>
              prev.map((n) =>
                n.email === data.email ? { ...n, status: data.status } : n
              )
            );
          }
        } catch {
          // Ignore non-json socket messages
        }
      };
    } catch (err) {
      console.warn('[Admin WS] Error initializing admin socket:', err);
    }

    return () => {
      isMounted = false;
      if (ws) ws.close();
    };
  }, [currentUser]);

  // Initial scroll-to-top on entering admin
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    contentBodyRef.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  // Polling notifications every 8 seconds once authenticated (never wipe state on transient failure)
  useEffect(() => {
    if (!currentUser) return;
    let active = true;

    const fetchNotifs = async () => {
      try {
        const res = await apiGetNotifications();
        if (active && res && res.success && Array.isArray(res.notifications)) {
          setNotifications(res.notifications);
          setHasUnread(res.hasUnread);
        }
      } catch (err) {
        console.warn('Notifications poll error:', err);
      }
    };

    fetchNotifs();
    const interval = setInterval(fetchNotifs, 8000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [currentUser]);

  // URL synchronization & popstate handling
  useEffect(() => {
    if (!currentUser) return;
    const clean = window.location.pathname.toLowerCase().replace(/\/+$/, '');
    if (clean === '/admin' || clean === '/admin/login' || clean === '') {
      window.history.replaceState({}, '', TAB_CONFIG[activeTab].path);
    }

    const handlePopState = () => {
      if (window.location.pathname.startsWith('/admin')) {
        const tab = parseTabFromPath(window.location.pathname);
        setActiveTab(tab);
        contentBodyRef.current?.scrollTo({ top: 0, behavior: 'instant' });
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [currentUser, activeTab]);

  // Load live CMS data from backend
  useEffect(() => {
    let mounted = true;

    async function loadCmsData() {
      try {
        const [thRes, ctRes, astRes] = await Promise.all([
          apiGetTheme(),
          apiGetContent(),
          apiGetAssets(),
        ]);

        if (mounted) {
          if (thRes.data) setTheme(thRes.data);
          if (ctRes.data) setSections(ctRes.data);
          if (astRes) setAssets(astRes);
        }
      } catch (err) {
        console.warn('[Admin Dashboard] Loading fallback state:', err);
      }
    }

    loadCmsData();
    return () => {
      mounted = false;
    };
  }, []);

  const handleTabClick = (tab: AdminTab) => {
    setActiveTab(tab);
    const targetPath = TAB_CONFIG[tab].path;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    contentBodyRef.current?.scrollTo({ top: 0, behavior: 'instant' });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleOpenNotifications = async () => {
    setIsDrawerOpen(true);
    setHasUnread(false);
    try {
      await apiMarkNotificationsRead();
    } catch {}
  };

  const handleApprove = async (idOrEmail: string) => {
    setActionLoadingId(idOrEmail);
    setApprovalFeedback(null);
    try {
      const res = await apiApproveAdminRequest(idOrEmail);
      if (res.success) {
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === idOrEmail || n.email === idOrEmail ? { ...n, status: 'approved' } : n
          )
        );
        setApprovalFeedback({ id: idOrEmail, msg: 'Admin approved! They can now log in.', type: 'success' });
      } else {
        setApprovalFeedback({ id: idOrEmail, msg: res.message || 'Failed to approve', type: 'error' });
      }
    } catch (err: any) {
      setApprovalFeedback({ id: idOrEmail, msg: err.message || 'Failed to approve', type: 'error' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleReject = async (idOrEmail: string) => {
    setActionLoadingId(idOrEmail);
    setApprovalFeedback(null);
    try {
      const res = await apiRejectAdminRequest(idOrEmail);
      if (res.success) {
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === idOrEmail || n.email === idOrEmail ? { ...n, status: 'rejected' } : n
          )
        );
        setApprovalFeedback({ id: idOrEmail, msg: 'Request rejected.', type: 'success' });
      } else {
        setApprovalFeedback({ id: idOrEmail, msg: res.message || 'Failed to reject', type: 'error' });
      }
    } catch (err: any) {
      setApprovalFeedback({ id: idOrEmail, msg: err.message || 'Failed to reject', type: 'error' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      setPasswordStatus({ msg: 'Password must be at least 6 characters long.', type: 'error' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({ msg: 'Passwords do not match.', type: 'error' });
      return;
    }
    setIsSavingPassword(true);
    setPasswordStatus(null);
    try {
      const res = await apiSetPassword(newPassword);
      if (res.success) {
        setPasswordStatus({ msg: 'Password saved! Direct email login enabled.', type: 'success' });
        setCurrentUser((prev) => (prev ? { ...prev, passwordSet: true } : prev));
        setTimeout(() => setShowSetPasswordModal(false), 1400);
      } else {
        setPasswordStatus({ msg: res.message || 'Failed to set password.', type: 'error' });
      }
    } catch (err: any) {
      setPasswordStatus({ msg: err.message || 'Failed to set password.', type: 'error' });
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    try {
      await apiLogout();
    } catch {}
    clearStoredToken();
    sessionStorage.removeItem('ccm_pending_request_email');
    localStorage.removeItem('ccm_pending_request_email');
    setCurrentUser(null);
    window.history.replaceState({}, document.title, '/admin/login');
  };

  if (isAuthChecking) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--adm-bg, #090a0f)',
          color: 'var(--adm-text, #f8fafc)',
          fontFamily: 'var(--adm-font-body, "Inter", sans-serif)',
        }}
      >
        <CinecraftMediaLogo height={48} />
        <div style={{ marginTop: '20px', fontSize: '14px', color: 'var(--adm-text-muted, #94a3b8)', letterSpacing: '0.4px' }}>
          Verifying Admin Security Clearance...
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <AdminAuthModal
        isOpen={true}
        onSuccess={(user) => {
          setCurrentUser(user);
        }}
        onClose={onBackToPublicSite}
      />
    );
  }

  const pendingLeavesCount = hrData.leaves.filter((l) => l.status === 'Pending').length;
  const pendingRegCount = hrData.attendance.filter((a) => a.regularizationRequest?.status === 'Pending').length;
  const openTicketsCount = hrData.tickets.filter((t) => t.status === 'Open' || t.status === 'In Progress').length;
  const userInitials = (currentUser.name || 'Admin')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="adm-root">
      {/* Sidebar Navigation */}
      <aside className="adm-sidebar">
        {/* Brand Header with Cinecraft Logo */}
        <div className="adm-sidebar-brand">
          <div className="adm-brand-logo-container">
            <CinecraftMediaLogo height={30} />
          </div>
          <div className="adm-brand-text">
            <h2 style={{ margin: 0, padding: 0, display: 'flex', alignItems: 'baseline', lineHeight: 1 }}>
              <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: '1px' }}>
                <span
                  className="adm-brand-cine"
                  style={{
                    fontFamily: 'var(--font-script, "Scribo", cursive, sans-serif)',
                    fontSize: '22px',
                    fontWeight: 400,
                    color: '#ff5121',
                    lineHeight: 1,
                    letterSpacing: '-0.5px',
                    textTransform: 'none',
                  }}
                >
                  Cine
                </span>
                <span
                  className="adm-brand-craft"
                  style={{
                    fontFamily: 'var(--font-heading, "Owners Wide", -apple-system, BlinkMacSystemFont, sans-serif)',
                    fontSize: '16px',
                    fontWeight: 700,
                    letterSpacing: '0.3px',
                    textTransform: 'lowercase',
                    lineHeight: 1,
                    color: activeTheme === 'light' ? '#1c1815' : '#fcf2bd',
                  }}
                >
                  craft
                </span>
              </span>
            </h2>
            <span className="adm-brand-subtitle">Admin &amp; CMS Console</span>
          </div>
        </div>

        {/* Primary Nav Links */}
        <nav className="adm-nav-group">
          {/* ============================================================== */}
          {/* TOP SECTION: PUBLIC WEBSITE & PAGE SECTIONS MANAGER            */}
          {/* ============================================================== */}
          <div className="adm-nav-label" style={{ color: 'var(--adm-primary)' }}>
            Public Website CMS
          </div>

          <button
            className={`adm-nav-item ${activeTab === 'site-hero' ? 'active' : ''}`}
            onClick={() => handleTabClick('site-hero')}
          >
            <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
              <line x1="8" y1="21" x2="16" y2="21"></line>
              <line x1="12" y1="17" x2="12" y2="21"></line>
            </svg>
            <span className="adm-nav-text">Hero &amp; Showreel</span>
          </button>

          <button
            className={`adm-nav-item ${activeTab === 'site-services' ? 'active' : ''}`}
            onClick={() => handleTabClick('site-services')}
          >
            <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2"></rect>
              <path d="M3 9h18"></path>
              <path d="M9 21V9"></path>
            </svg>
            <span className="adm-nav-text">Services</span>
          </button>

          <button
            className={`adm-nav-item ${activeTab === 'site-work' ? 'active' : ''}`}
            onClick={() => handleTabClick('site-work')}
          >
            <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect>
              <line x1="7" y1="2" x2="7" y2="22"></line>
              <line x1="17" y1="2" x2="17" y2="22"></line>
              <line x1="2" y1="12" x2="22" y2="12"></line>
            </svg>
            <span className="adm-nav-text">Work / Portfolio</span>
          </button>

          <button
            className={`adm-nav-item ${activeTab === 'site-about' ? 'active' : ''}`}
            onClick={() => handleTabClick('site-about')}
          >
            <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="16" x2="12" y2="12"></line>
              <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>
            <span className="adm-nav-text">About / Ethos</span>
          </button>

          <button
            className={`adm-nav-item ${activeTab === 'site-studios' ? 'active' : ''}`}
            onClick={() => handleTabClick('site-studios')}
          >
            <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
              <circle cx="12" cy="13" r="4"></circle>
            </svg>
            <span className="adm-nav-text">Showcase Banner</span>
          </button>

          <button
            className={`adm-nav-item ${activeTab === 'site-footer' ? 'active' : ''}`}
            onClick={() => handleTabClick('site-footer')}
          >
            <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
              <circle cx="12" cy="10" r="3"></circle>
            </svg>
            <span className="adm-nav-text">Footer &amp; Contact</span>
          </button>

          <button
            className={`adm-nav-item ${activeTab === 'site-social' ? 'active' : ''}`}
            onClick={() => handleTabClick('site-social')}
          >
            <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="18" cy="5" r="3"></circle>
              <circle cx="6" cy="12" r="3"></circle>
              <circle cx="18" cy="19" r="3"></circle>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
            </svg>
            <span className="adm-nav-text">Social Media</span>
          </button>

          <button
            className={`adm-nav-item ${activeTab === 'ccm-studio' ? 'active' : ''}`}
            onClick={() => handleTabClick('ccm-studio')}
          >
            <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
              <polyline points="2 17 12 22 22 17"></polyline>
              <polyline points="2 12 12 17 22 12"></polyline>
            </svg>
            <span className="adm-nav-text">CCM Studio</span>
            <span className="adm-nav-badge">Theme</span>
          </button>

          {/* ============================================================== */}
          {/* HRONE WORKFORCE & EMPLOYER MANAGEMENT SUITE                    */}
          {/* ============================================================== */}
          <div className="adm-nav-label" style={{ marginTop: '10px' }}>HROne Workforce Suite</div>

          <button
            className={`adm-nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => handleTabClick('dashboard')}
          >
            <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="9"></rect>
              <rect x="14" y="3" width="7" height="5"></rect>
              <rect x="14" y="12" width="7" height="9"></rect>
              <rect x="3" y="16" width="7" height="5"></rect>
            </svg>
            <span className="adm-nav-text">HR Dashboard</span>
          </button>

          <button
            className={`adm-nav-item ${activeTab === 'workforce' ? 'active' : ''}`}
            onClick={() => handleTabClick('workforce')}
          >
            <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
            <span className="adm-nav-text">Workforce</span>
            <span className="adm-nav-badge">{hrData.employees.length}</span>
          </button>

          <button
            className={`adm-nav-item ${activeTab === 'attendance' ? 'active' : ''}`}
            onClick={() => handleTabClick('attendance')}
          >
            <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
            <span className="adm-nav-text">Attendance &amp; Shifts</span>
            {pendingRegCount > 0 && <span className="adm-nav-badge">{pendingRegCount}</span>}
          </button>

          <button
            className={`adm-nav-item ${activeTab === 'leaves' ? 'active' : ''}`}
            onClick={() => handleTabClick('leaves')}
          >
            <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="16" y1="2" x2="16" y2="6"></line>
              <line x1="8" y1="2" x2="8" y2="6"></line>
              <line x1="3" y1="10" x2="21" y2="10"></line>
            </svg>
            <span className="adm-nav-text">Leaves &amp; Holidays</span>
            {pendingLeavesCount > 0 && <span className="adm-nav-badge">{pendingLeavesCount}</span>}
          </button>

          <button
            className={`adm-nav-item ${activeTab === 'payroll' ? 'active' : ''}`}
            onClick={() => handleTabClick('payroll')}
          >
            <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="5" width="20" height="14" rx="2"></rect>
              <line x1="2" y1="10" x2="22" y2="10"></line>
            </svg>
            <span className="adm-nav-text">Payroll &amp; Claims</span>
          </button>

          <button
            className={`adm-nav-item ${activeTab === 'performance' ? 'active' : ''}`}
            onClick={() => handleTabClick('performance')}
          >
            <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
              <polyline points="17 6 23 6 23 12"></polyline>
            </svg>
            <span className="adm-nav-text">PMS &amp; Hiring</span>
          </button>

          <button
            className={`adm-nav-item ${activeTab === 'assets' ? 'active' : ''}`}
            onClick={() => handleTabClick('assets')}
          >
            <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
            </svg>
            <span className="adm-nav-text">Assets &amp; Helpdesk</span>
            {openTicketsCount > 0 && <span className="adm-nav-badge">{openTicketsCount}</span>}
          </button>

          <button
            className={`adm-nav-item ${activeTab === 'meetings' ? 'active' : ''}`}
            onClick={() => handleTabClick('meetings')}
          >
            <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="23 7 16 12 23 17 23 7"></polygon>
              <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
            </svg>
            <span className="adm-nav-text">Meetings</span>
          </button>

          {/* ============================================================== */}
          {/* CLIENT BUSINESS & BILLING                                      */}
          {/* ============================================================== */}
          <div className="adm-nav-label" style={{ marginTop: '10px' }}>Client Operations</div>

          <button
            className={`adm-nav-item ${activeTab === 'operations' ? 'active' : ''}`}
            onClick={() => handleTabClick('operations')}
          >
            <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
              <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
            </svg>
            <span className="adm-nav-text">Operations &amp; CRM</span>
          </button>
        </nav>

        {/* Sidebar Footer with Active Admin Account */}
        <div className="adm-sidebar-footer">
          {currentUser && (
            <div className="adm-user-mini">
              {currentUser.avatar ? (
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="adm-user-avatar"
                />
              ) : (
                <div className="adm-user-avatar-initials" title={currentUser.name}>
                  {userInitials}
                </div>
              )}
              <div className="adm-user-meta">
                <div className="adm-user-name">{currentUser.name}</div>
                <div className="adm-user-role">
                  {currentUser.role === 'superadmin' ? 'Super Admin' : currentUser.role}
                </div>
              </div>
            </div>
          )}

          <button
            className="adm-btn adm-btn-secondary"
            style={{ width: '100%' }}
            onClick={onBackToPublicSite}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            View Live Public Site
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="adm-main">
        {/* Top Header Bar */}
        <header className="adm-topbar">
          <div className="adm-breadcrumb">
            <span className="adm-breadcrumb-sec">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon>
              </svg>
              {TAB_CONFIG[activeTab].group}
            </span>
            <span>/</span>
            <span className="adm-breadcrumb-cur">{TAB_CONFIG[activeTab].title}</span>
          </div>

          <div className="adm-topbar-actions">
            <button
              className="adm-bell-btn"
              title="Notifications"
              aria-label="Notifications"
              onClick={handleOpenNotifications}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
              </svg>
              {hasUnread && <span className="adm-bell-badge"></span>}
            </button>

            <button
              className="adm-btn adm-btn-outline-danger"
              style={{ padding: '6px 14px', fontSize: '12px' }}
              onClick={handleLogout}
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Tab Body Router */}
        <div className="adm-content-body" ref={contentBodyRef}>
          {isPublicSectionTab(activeTab) && (
            <PublicPagesManager
              sectionKey={activeTab}
              onSwitchSection={(slug) => handleTabClick(slug)}
            />
          )}

          {activeTab === 'ccm-studio' && (
            <CmsStudioView
              theme={theme}
              sections={sections}
              assets={assets}
              onThemeUpdated={setTheme}
              onSectionsUpdated={setSections}
              onAssetsUpdated={setAssets}
            />
          )}

          {activeTab === 'dashboard' && (
            <HrDashboardView
              currentUser={currentUser}
              hrData={hrData}
              notifications={notifications}
              onRefreshHr={refreshHrData}
              onNavigateTab={handleTabClick}
              onApprovePortalAccess={handleApprove}
              onRejectPortalAccess={handleReject}
            />
          )}

          {activeTab === 'workforce' && (
            <WorkforceView hrData={hrData} onRefreshHr={refreshHrData} />
          )}

          {activeTab === 'attendance' && (
            <AttendanceView hrData={hrData} onRefreshHr={refreshHrData} />
          )}

          {activeTab === 'leaves' && (
            <LeaveView hrData={hrData} onRefreshHr={refreshHrData} />
          )}

          {activeTab === 'payroll' && (
            <PayrollView hrData={hrData} onRefreshHr={refreshHrData} />
          )}

          {activeTab === 'performance' && (
            <PerformanceHiringView hrData={hrData} onRefreshHr={refreshHrData} />
          )}

          {activeTab === 'assets' && (
            <AssetsHelpdeskView hrData={hrData} onRefreshHr={refreshHrData} />
          )}

          {activeTab === 'meetings' && (
            <MeetingsView hrData={hrData} onRefreshHr={refreshHrData} />
          )}

          {activeTab === 'operations' && <OperationsCrmView />}
        </div>

        {/* Floating Theme Toggle (Bottom Right) */}
        <button
          onClick={toggleTheme}
          className="adm-floating-theme-btn"
          title={`Switch to ${activeTheme === 'dark' ? 'Light' : 'Dark'} Mode`}
          aria-label={`Switch to ${activeTheme === 'dark' ? 'Light' : 'Dark'} Mode`}
        >
          {activeTheme === 'dark' ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="5"></circle>
              <line x1="12" y1="1" x2="12" y2="3"></line>
              <line x1="12" y1="21" x2="12" y2="23"></line>
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
              <line x1="1" y1="12" x2="3" y2="12"></line>
              <line x1="21" y1="12" x2="23" y2="12"></line>
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
            </svg>
          ) : (
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
            </svg>
          )}
        </button>
      </main>

      {/* Slide-over Notification Drawer from Right */}
      {isDrawerOpen && (
        <div className="adm-drawer-backdrop" onClick={() => setIsDrawerOpen(false)}>
          <aside
            className="adm-notification-drawer"
            onClick={(e) => e.stopPropagation()}
            aria-label="Notification Center"
          >
            <div className="adm-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div className="adm-drawer-bell-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                    <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                  </svg>
                </div>
                <div>
                  <h3 className="adm-drawer-title">Notifications</h3>
                  <div className="adm-drawer-subtitle">
                    {notifications.length === 0
                      ? 'All caught up'
                      : `${notifications.length} update${notifications.length === 1 ? '' : 's'}`}
                  </div>
                </div>
              </div>
              <button
                className="adm-drawer-close"
                onClick={() => setIsDrawerOpen(false)}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div className="adm-drawer-content">
              {approvalFeedback && (
                <div className={`adm-drawer-feedback ${approvalFeedback.type}`}>
                  {approvalFeedback.type === 'success' ? '✓' : '✕'} {approvalFeedback.msg}
                </div>
              )}

              {notifications.filter((n) => n.type === 'access_request' && n.status === 'pending').length > 0 && (
                <>
                  <div className="adm-drawer-section-title">
                    Access Requests ({notifications.filter((n) => n.type === 'access_request' && n.status === 'pending').length})
                  </div>
                  {notifications
                    .filter((n) => n.type === 'access_request' && n.status === 'pending')
                    .map((notif) => (
                      <div key={notif.id} className="adm-notif-card pending">
                        <div className="adm-notif-header">
                          <div className="adm-notif-avatar">
                            {notif.avatar ? (
                              <img src={notif.avatar} alt={notif.name} />
                            ) : (
                              <span>{(notif.name || notif.email || 'A').charAt(0).toUpperCase()}</span>
                            )}
                          </div>
                          <div className="adm-notif-meta">
                            <div className="adm-notif-name">{notif.name || 'New Admin Candidate'}</div>
                            <div className="adm-notif-email">{notif.email}</div>
                            <div className="adm-notif-time">
                              {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {notif.source || 'Login Request'}
                            </div>
                          </div>
                          <span className="adm-notif-badge status-pending">Pending</span>
                        </div>

                        <div className="adm-notif-actions">
                          <button
                            className="adm-btn-approve"
                            disabled={actionLoadingId === notif.id}
                            onClick={() => handleApprove(notif.id || notif.email)}
                          >
                            {actionLoadingId === notif.id ? 'Approving...' : '✓ Approve Access'}
                          </button>
                          <button
                            className="adm-btn-reject"
                            disabled={actionLoadingId === notif.id}
                            onClick={() => handleReject(notif.id || notif.email)}
                          >
                            {actionLoadingId === notif.id ? '...' : '✕ Reject'}
                          </button>
                        </div>
                      </div>
                    ))}
                </>
              )}

              {notifications.filter((n) => !(n.type === 'access_request' && n.status === 'pending')).length > 0 && (
                <>
                  <div
                    className="adm-drawer-section-title"
                    style={{
                      marginTop: notifications.some((n) => n.type === 'access_request' && n.status === 'pending') ? '20px' : '0',
                    }}
                  >
                    Activity & Updates
                  </div>
                  {notifications
                    .filter((n) => !(n.type === 'access_request' && n.status === 'pending'))
                    .map((notif) => (
                      <div key={notif.id} className={`adm-notif-card ${notif.status || 'info'}`}>
                        <div className="adm-notif-header">
                          <div className="adm-notif-avatar">
                            {notif.avatar ? (
                              <img src={notif.avatar} alt={notif.name} />
                            ) : (
                              <span>{(notif.name || notif.title || 'N').charAt(0).toUpperCase()}</span>
                            )}
                          </div>
                          <div className="adm-notif-meta">
                            <div className="adm-notif-name">{notif.title || notif.name || 'System Notification'}</div>
                            <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)', marginTop: '2px', lineHeight: '1.4' }}>
                              {notif.message}
                            </div>
                            <div className="adm-notif-time">
                              {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>
                          {notif.status && (
                            <span className={`adm-notif-badge status-${notif.status}`}>
                              {notif.status}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                </>
              )}

              {notifications.length === 0 && (
                <div className="adm-drawer-empty">
                  <div className="adm-drawer-empty-icon">✓</div>
                  <div className="adm-drawer-empty-text">No Notifications</div>
                  <div className="adm-drawer-empty-sub">
                    You&apos;re all caught up! System updates, HR approvals, and portal activity will appear here.
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Set Password Modal for First-time Google OAuth Admins */}
      {showSetPasswordModal && (
        <div className="adm-modal-backdrop" style={{ zIndex: 1300, padding: '20px', overflow: 'hidden' }}>
          <div
            className="adm-modal-panel adm-auth-modal-panel"
            style={{
              maxWidth: '420px',
              width: '100%',
              maxHeight: 'none',
              overflow: 'hidden',
              borderRadius: '16px',
              background: 'var(--adm-surface)',
              border: '1px solid var(--adm-border)',
              padding: '24px 26px',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.5)',
              textAlign: 'center',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '10px' }}>
              <CinecraftMediaLogo height={34} />
            </div>

            <h3 style={{ margin: '0 0 4px', fontSize: '16px', fontWeight: 700, color: 'var(--adm-text)' }}>
              Set Your Admin Password
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: '12.5px', color: 'var(--adm-text-muted)', lineHeight: '1.4' }}>
              Welcome! Since you logged in with Google, please configure an admin password to enable direct email &amp; password login.
            </p>

            {passwordStatus && (
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: '8px',
                  background: passwordStatus.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                  border: `1px solid ${passwordStatus.type === 'success' ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)'}`,
                  color: passwordStatus.type === 'success' ? '#10b981' : '#f87171',
                  fontSize: '13px',
                  marginBottom: '16px',
                  textAlign: 'left',
                }}
              >
                {passwordStatus.type === 'success' ? '✓' : '✕'} {passwordStatus.msg}
              </div>
            )}

            <form onSubmit={handleSavePassword}>
              <div className="adm-form-group" style={{ textAlign: 'left', marginBottom: '14px' }}>
                <label className="adm-form-label">New Password</label>
                <input
                  type="password"
                  className="adm-input"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  required
                />
              </div>

              <div className="adm-form-group" style={{ textAlign: 'left', marginBottom: '20px' }}>
                <label className="adm-form-label">Confirm Password</label>
                <input
                  type="password"
                  className="adm-input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  required
                />
              </div>

              <button
                type="submit"
                className="adm-btn adm-btn-primary"
                style={{ width: '100%', justifyContent: 'center', padding: '12px' }}
                disabled={isSavingPassword}
              >
                {isSavingPassword ? 'Saving Password...' : 'Save Admin Password'}
              </button>

              <button
                type="button"
                onClick={() => setShowSetPasswordModal(false)}
                style={{
                  marginTop: '14px',
                  background: 'none',
                  border: 'none',
                  color: 'var(--adm-text-subtle)',
                  fontSize: '12.5px',
                  cursor: 'pointer',
                }}
              >
                Remind Me Later
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
