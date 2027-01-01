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
  setStoredPermanentGrant,
  apiGetCurrentUser,
  apiLogout,
  apiSetPassword,
  getSocketUrl,
  apiGetNotifications,
  apiMarkNotificationsRead,
  apiApproveAdminRequest,
  apiRejectAdminRequest,
  apiDismissPasswordPrompt,
  apiUpdateUserProfile,
  apiUploadProfileAvatar,
  getAssetDisplayUrl,
  isAdminRole,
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
import { BannerPatternSvg, DockQuickIcon, EmptyResultState } from './hr/AdminVectors';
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

const MEMBER_ALLOWED_TABS: AdminTab[] = [
  'dashboard',
  'workforce',
  'attendance',
  'leaves',
  'payroll',
  'performance',
  'assets',
  'meetings',
];

const isTabAllowedForUser = (tab: AdminTab, user: AdminUser | null): boolean => {
  if (isAdminRole(user?.role)) return true;
  return MEMBER_ALLOWED_TABS.includes(tab);
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onBackToPublicSite }) => {
  const { theme: activeTheme, toggleTheme } = useTheme();

  // Active Admin Profile (starts as null, verified via backend JWT/OAuth session)
  const [currentUser, setCurrentUser] = useState<AdminUser | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true);
  const isAdmin = isAdminRole(currentUser?.role);

  const [activeTab, setActiveTab] = useState<AdminTab>(() => {
    if (typeof window !== 'undefined') {
      return parseTabFromPath(window.location.pathname);
    }
    return 'dashboard';
  });

  const contentBodyRef = useRef<HTMLDivElement>(null);
  const sidebarNavRef = useRef<HTMLElement>(null);

  // UI Shell State (HROne slim rail pin + global search + app launcher)
  const [sidebarPinned, setSidebarPinned] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSearchFocused, setIsSearchFocused] = useState<boolean>(false);
  const [appLauncherOpen, setAppLauncherOpen] = useState<boolean>(false);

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
  const [dontShowPwdAgain, setDontShowPwdAgain] = useState<boolean>(false);
  const [passwordStatus, setPasswordStatus] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [isSavingPassword, setIsSavingPassword] = useState<boolean>(false);

  // User Profile Management Modal (name, photo upload, role info, password shortcut)
  const [showProfileModal, setShowProfileModal] = useState<boolean>(false);
  const [profileName, setProfileName] = useState<string>('');
  const [profilePhone, setProfilePhone] = useState<string>('');
  const [profileDesignation, setProfileDesignation] = useState<string>('');
  const [profileAvatarUrl, setProfileAvatarUrl] = useState<string>('');
  const [isSavingProfile, setIsSavingProfile] = useState<boolean>(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState<boolean>(false);
  const [globalToast, setGlobalToast] = useState<string | null>(null);

  const showGlobalToast = useCallback((msg: string) => {
    setGlobalToast(msg);
    setTimeout(() => setGlobalToast(null), 1800);
  }, []);

  // 1. Initial Authentication & Session Verification
  useEffect(() => {
    let isMounted = true;

    const verifySession = async () => {
      setIsAuthChecking(true);
      const params = new URLSearchParams(window.location.search);
      const urlToken = params.get('token');
      const urlGrant = params.get('grant');
      const needsPasswordParam = params.get('needs_password') === 'true';
      if (urlToken) {
        setStoredToken(urlToken);
        window.history.replaceState({}, document.title, window.location.pathname);
      }

      const verifiedUser = await apiGetCurrentUser();
      if (isMounted) {
        if (verifiedUser) {
          if (urlGrant && verifiedUser.email) {
            setStoredPermanentGrant(verifiedUser.email, urlGrant);
          }
          setCurrentUser(verifiedUser);
          const hideKey = `ccm_hide_pwd_prompt_${(verifiedUser.email || '').toLowerCase().trim()}`;
          const dismissedLocally = Boolean(localStorage.getItem(hideKey));
          const alreadyConfigured = Boolean(verifiedUser.passwordSet || verifiedUser.dontShowPasswordPrompt || dismissedLocally);
          if (!alreadyConfigured && (needsPasswordParam || verifiedUser.passwordSet === false)) {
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

  // Auto-scroll left sidebar so active Website CMS button / section appears cleanly at top
  useEffect(() => {
    if (!currentUser) return;
    const navEl = sidebarNavRef.current;
    if (!navEl) return;
    const isCms = isPublicSectionTab(activeTab) || activeTab === 'ccm-studio';
    const targetEl = isCms
      ? ((navEl.querySelector('#cms-nav-start') as HTMLElement | null) ||
         (navEl.querySelector(`[data-tab="${activeTab}"]`) as HTMLElement | null))
      : (navEl.querySelector(`[data-tab="${activeTab}"]`) as HTMLElement | null);
    if (targetEl) {
      requestAnimationFrame(() => {
        if (isCms) {
          navEl.scrollTo({ top: Math.max(0, targetEl.offsetTop - 8), behavior: 'smooth' });
        } else {
          targetEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      });
    }
  }, [activeTab, currentUser]);

  // Load HROne Workforce data once authenticated
  useEffect(() => {
    if (currentUser) {
      refreshHrData();
    }
  }, [currentUser, refreshHrData]);

  // 2. Real-time WebSocket connection for active admin to receive live candidate requests
  useEffect(() => {
    if (!currentUser || !isAdmin) return;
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
  }, [currentUser, isAdmin]);

  // Initial scroll-to-top on entering admin
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    contentBodyRef.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  // Polling notifications every 8 seconds once authenticated as admin (never wipe state on transient failure)
  useEffect(() => {
    if (!currentUser || !isAdmin) {
      if (currentUser && !isAdmin) setNotifications([]);
      return;
    }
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
  }, [currentUser, isAdmin]);

  // URL synchronization & popstate handling + Member role route guard
  useEffect(() => {
    if (!currentUser) return;
    if (!isTabAllowedForUser(activeTab, currentUser)) {
      setActiveTab('dashboard');
      window.history.replaceState({}, '', TAB_CONFIG.dashboard.path);
      return;
    }
    const clean = window.location.pathname.toLowerCase().replace(/\/+$/, '');
    if (clean === '/admin' || clean === '/admin/login' || clean === '') {
      window.history.replaceState({}, '', TAB_CONFIG[activeTab].path);
    }

    const handlePopState = () => {
      if (window.location.pathname.startsWith('/admin')) {
        const parsed = parseTabFromPath(window.location.pathname);
        const target = isTabAllowedForUser(parsed, currentUser) ? parsed : 'dashboard';
        setActiveTab(target);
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
    const targetTab = isTabAllowedForUser(tab, currentUser) ? tab : 'dashboard';
    setActiveTab(targetTab);
    const targetPath = TAB_CONFIG[targetTab].path;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    contentBodyRef.current?.scrollTo({ top: 0, behavior: 'instant' });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleOpenNotifications = async () => {
    setIsDrawerOpen(true);
    setHasUnread(false);
    if (isAdmin) {
      try {
        await apiMarkNotificationsRead();
      } catch {}
    }
  };

  const handleApprove = async (idOrEmail: string, role: 'member' | 'admin' = 'member') => {
    if (!isAdmin) return;
    setActionLoadingId(idOrEmail);
    setApprovalFeedback(null);
    try {
      const res = await apiApproveAdminRequest(idOrEmail, role);
      if (res.success) {
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === idOrEmail || n.email === idOrEmail ? { ...n, status: 'approved' } : n
          )
        );
        setApprovalFeedback({
          id: idOrEmail,
          msg: role === 'admin' ? 'Admin access approved!' : 'Member access approved!',
          type: 'success',
        });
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
      const res = await apiSetPassword(newPassword, dontShowPwdAgain);
      if (res.success) {
        if (dontShowPwdAgain && currentUser?.email) {
          localStorage.setItem(`ccm_hide_pwd_prompt_${currentUser.email.toLowerCase().trim()}`, '1');
        }
        setPasswordStatus({ msg: 'Password saved! You can log in directly with email & password.', type: 'success' });
        setCurrentUser((prev) =>
          prev
            ? {
                ...prev,
                passwordSet: true,
                dontShowPasswordPrompt: dontShowPwdAgain ? true : prev.dontShowPasswordPrompt,
              }
            : prev
        );
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => {
          setShowSetPasswordModal(false);
          setPasswordStatus(null);
        }, 1100);
        showGlobalToast('Account password saved');
      } else {
        setPasswordStatus({ msg: res.message || 'Failed to set password.', type: 'error' });
      }
    } catch (err: any) {
      setPasswordStatus({ msg: err.message || 'Failed to set password.', type: 'error' });
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleCloseSetPasswordModal = async () => {
    if (dontShowPwdAgain && currentUser?.email) {
      localStorage.setItem(`ccm_hide_pwd_prompt_${currentUser.email.toLowerCase().trim()}`, '1');
      await apiDismissPasswordPrompt();
      setCurrentUser((prev) => (prev ? { ...prev, dontShowPasswordPrompt: true } : prev));
    }
    setShowSetPasswordModal(false);
    setPasswordStatus(null);
  };

  const openProfileModal = () => {
    if (!currentUser) return;
    setProfileName(currentUser.name || '');
    setProfilePhone(currentUser.phone || '');
    setProfileDesignation(currentUser.designation || '');
    setProfileAvatarUrl(currentUser.avatar || '');
    setShowProfileModal(true);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingAvatar(true);
    const res = await apiUploadProfileAvatar(file);
    setIsUploadingAvatar(false);
    e.target.value = '';
    if (res.success && res.avatar) {
      setProfileAvatarUrl(res.avatar);
      setCurrentUser((prev) => (prev ? { ...prev, avatar: res.avatar } : prev));
      await refreshHrData();
      showGlobalToast('Profile photo updated');
    } else {
      showGlobalToast(res.message || 'Photo upload failed');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    const res = await apiUpdateUserProfile({
      name: profileName.trim(),
      avatar: profileAvatarUrl.trim(),
      phone: profilePhone.trim(),
      designation: profileDesignation.trim(),
    });
    setIsSavingProfile(false);
    if (res.success && res.user) {
      setCurrentUser(res.user);
      await refreshHrData();
      setShowProfileModal(false);
      showGlobalToast('Profile updated');
    } else {
      showGlobalToast(res.message || 'Failed to update profile');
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

  const pendingLeavesCount = isAdmin ? hrData.leaves.filter((l) => l.status === 'Pending').length : 0;
  const pendingRegCount = isAdmin ? hrData.attendance.filter((a) => a.regularizationRequest?.status === 'Pending').length : 0;
  const openTicketsCount = isAdmin ? hrData.tickets.filter((t) => t.status === 'Open' || t.status === 'In Progress').length : 0;
  const pendingAccessCount = isAdmin ? notifications.filter((n) => n.type === 'access_request' && n.status === 'pending').length : 0;
  const unreadNotifCount = isAdmin ? notifications.filter((n) => !n.read).length : 0;
  const totalBellCount = Math.max(unreadNotifCount, pendingAccessCount + pendingLeavesCount + pendingRegCount);

  const userInitials = (currentUser.name || 'User')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const cleanSearch = searchQuery.trim().toLowerCase();
  const matchingTabs = cleanSearch
    ? (Object.keys(TAB_CONFIG) as AdminTab[])
        .filter((k) => isTabAllowedForUser(k, currentUser))
        .filter(
          (k) =>
            TAB_CONFIG[k].label.toLowerCase().includes(cleanSearch) ||
            TAB_CONFIG[k].title.toLowerCase().includes(cleanSearch) ||
            TAB_CONFIG[k].group.toLowerCase().includes(cleanSearch)
        )
        .slice(0, 6)
    : [];
  const matchingEmployees = cleanSearch
    ? hrData.employees
        .filter(
          (emp) =>
            emp.fullName.toLowerCase().includes(cleanSearch) ||
            emp.department.toLowerCase().includes(cleanSearch) ||
            emp.designation.toLowerCase().includes(cleanSearch)
        )
        .slice(0, 4)
    : [];

  return (
    <div className="adm-root">
      {/* HROne Top Deep Brand Utility Bar */}
      <header className="hr-top-utility-bar">
        <div className="hr-top-brand-wrap">
          <div
            onClick={() => handleTabClick('dashboard')}
            style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
          >
            <CinecraftMediaLogo height={24} />
            <span className="hr-top-org-name">CineCraft</span>
          </div>

          <div className="hr-top-mode-pills">
            <button
              type="button"
              className={`hr-top-mode-pill ${TAB_CONFIG[activeTab].group === 'HROne Suite' || activeTab === 'operations' ? 'active' : ''}`}
              onClick={() => handleTabClick('dashboard')}
            >
              HR Suite
            </button>
            {isAdmin ? (
              <button
                type="button"
                className={`hr-top-mode-pill ${TAB_CONFIG[activeTab].group === 'Public Website' ? 'active' : ''}`}
                onClick={() => handleTabClick('site-hero')}
              >
                Website CMS
              </button>
            ) : (
              <span className="hr-top-mode-pill" style={{ opacity: 0.9, cursor: 'default' }}>
                Member Portal
              </span>
            )}
          </div>
        </div>

        {/* Center Command Search Bar */}
        <div className="hr-top-search-center">
          <div className="hr-top-search-box">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ff5121" strokeWidth="2.4">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setTimeout(() => setIsSearchFocused(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for actions, pages, requests, people..."
              aria-label="Global admin search"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{ border: 'none', background: 'none', color: '#71717a', cursor: 'pointer', fontSize: '12px' }}
              >
                ✕
              </button>
            )}
          </div>

          <button
            type="button"
            className="hr-top-org-btn"
            title="Open Workforce & Org Chart"
            onClick={() => handleTabClick('workforce')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
              <rect x="9" y="3" width="6" height="4" rx="1"></rect>
              <rect x="3" y="17" width="6" height="4" rx="1"></rect>
              <rect x="15" y="17" width="6" height="4" rx="1"></rect>
              <path d="M12 7v5M6 17v-5h12v5"></path>
            </svg>
          </button>

          {isSearchFocused && cleanSearch.length > 0 && (
            <div className="hr-search-dropdown">
              {matchingTabs.map((tabKey) => (
                <button
                  key={tabKey}
                  type="button"
                  className="hr-search-item"
                  onMouseDown={() => {
                    handleTabClick(tabKey);
                    setSearchQuery('');
                  }}
                >
                  <span style={{ fontWeight: 600 }}>{TAB_CONFIG[tabKey].title}</span>
                  <span className="hr-kpi-pill blue">{TAB_CONFIG[tabKey].group}</span>
                </button>
              ))}
              {matchingEmployees.map((emp) => (
                <button
                  key={emp.id}
                  type="button"
                  className="hr-search-item"
                  onMouseDown={() => {
                    handleTabClick('workforce');
                    setSearchQuery('');
                  }}
                >
                  <span>
                    <strong>{emp.fullName}</strong> &bull; <span style={{ color: 'var(--adm-text-muted)' }}>{emp.designation}</span>
                  </span>
                  <span className="hr-kpi-pill amber">{emp.department}</span>
                </button>
              ))}
              {matchingTabs.length === 0 && matchingEmployees.length === 0 && (
                <EmptyResultState
                  compact
                  title="No matching results"
                  subtitle={`Nothing in your workspace matches "${searchQuery}"`}
                />
              )}
            </div>
          )}
        </div>

        {/* Top Right Action Icons (Live Site, Notification Bell, Profile, Sign Out) */}
        <div className="hr-top-actions-right">
          <button
            type="button"
            className="hr-top-icon-btn"
            title="View Live Public Website"
            onClick={onBackToPublicSite}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="2" y1="12" x2="22" y2="12"></line>
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
            </svg>
          </button>

          <button
            type="button"
            className="hr-top-icon-btn"
            title="Notifications"
            aria-label="Notifications"
            onClick={handleOpenNotifications}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
            {totalBellCount > 0 ? (
              <span className="hr-top-notif-pill">{totalBellCount}</span>
            ) : hasUnread ? (
              <span className="hr-top-notif-pill">New</span>
            ) : null}
          </button>

          <button
            type="button"
            className="hr-top-icon-btn"
            title={`Manage My Profile (${currentUser.name})`}
            aria-label="My Profile"
            onClick={openProfileModal}
            style={{ padding: 0, overflow: 'hidden' }}
          >
            {currentUser.avatar ? (
              <img
                src={getAssetDisplayUrl(currentUser.avatar)}
                alt={currentUser.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px' }}
              />
            ) : (
              <span style={{ fontSize: '11px', fontWeight: 700 }}>{userInitials}</span>
            )}
          </button>

          <button
            type="button"
            className="adm-btn adm-btn-secondary"
            style={{ padding: '5px 12px', fontSize: '12px' }}
            onClick={handleLogout}
          >
            Sign Out
          </button>
        </div>
      </header>

      {globalToast && <div className="hr-toast-banner">✓ {globalToast}</div>}

      {/* Main HROne Workspace Body */}
      <div className="hr-workspace-shell">
        {/* Slim HROne Icon Rail (Expandable / Pinnable) */}
        <aside className={`adm-sidebar ${sidebarPinned ? 'pinned-expanded' : ''}`}>
          <nav ref={sidebarNavRef} className="adm-nav-group">
            {/* Primary HROne Suite Icons */}
            <div className="adm-nav-label">{sidebarPinned ? 'HROne Suite' : 'HR'}</div>

            <button
              title="HR Home Dashboard"
              className={`adm-nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => handleTabClick('dashboard')}
            >
              <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff5121" strokeWidth="1.9">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                <polyline points="9 22 9 12 15 12 15 22"></polyline>
              </svg>
              <span className="adm-nav-text">Home</span>
            </button>

            <button
              title="Workforce Directory & Org"
              className={`adm-nav-item ${activeTab === 'workforce' ? 'active' : ''}`}
              onClick={() => handleTabClick('workforce')}
            >
              <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#055dff" strokeWidth="1.9">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              </svg>
              <span className="adm-nav-text">Team</span>
              <span className="adm-nav-badge">{hrData.employees.length}</span>
            </button>

            <button
              title="Attendance & Shifts"
              className={`adm-nav-item ${activeTab === 'attendance' ? 'active' : ''}`}
              onClick={() => handleTabClick('attendance')}
            >
              <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="1.9">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
              <span className="adm-nav-text">Attendance</span>
              {pendingRegCount > 0 && <span className="adm-nav-badge">{pendingRegCount}</span>}
            </button>

            <button
              title="Leaves & Studio Holidays"
              className={`adm-nav-item ${activeTab === 'leaves' ? 'active' : ''}`}
              onClick={() => handleTabClick('leaves')}
            >
              <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="1.9">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
              </svg>
              <span className="adm-nav-text">Leaves</span>
              {pendingLeavesCount > 0 && <span className="adm-nav-badge">{pendingLeavesCount}</span>}
            </button>

            <button
              title="Payroll & Expense Claims"
              className={`adm-nav-item ${activeTab === 'payroll' ? 'active' : ''}`}
              onClick={() => handleTabClick('payroll')}
            >
              <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="1.9">
                <rect x="2" y="5" width="20" height="14" rx="2"></rect>
                <line x1="2" y1="10" x2="22" y2="10"></line>
              </svg>
              <span className="adm-nav-text">Payroll</span>
            </button>

            <button
              title="Performance & Hiring ATS"
              className={`adm-nav-item ${activeTab === 'performance' ? 'active' : ''}`}
              onClick={() => handleTabClick('performance')}
            >
              <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#e11d48" strokeWidth="1.9">
                <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
                <polyline points="17 6 23 6 23 12"></polyline>
              </svg>
              <span className="adm-nav-text">Growth</span>
            </button>

            <button
              title="Assets, Policies & Helpdesk"
              className={`adm-nav-item ${activeTab === 'assets' ? 'active' : ''}`}
              onClick={() => handleTabClick('assets')}
            >
              <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9f1239" strokeWidth="1.9">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
              </svg>
              <span className="adm-nav-text">Desk</span>
              {openTicketsCount > 0 && <span className="adm-nav-badge">{openTicketsCount}</span>}
            </button>

            <button
              title="Meetings & 1-on-1s"
              className={`adm-nav-item ${activeTab === 'meetings' ? 'active' : ''}`}
              onClick={() => handleTabClick('meetings')}
            >
              <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="1.9">
                <polygon points="23 7 16 12 23 17 23 7"></polygon>
                <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
              </svg>
              <span className="adm-nav-text">Meetings</span>
            </button>

            {isAdmin && (
              <>
                <button
                  title="Client Operations & CRM"
                  className={`adm-nav-item ${activeTab === 'operations' ? 'active' : ''}`}
                  onClick={() => handleTabClick('operations')}
                >
                  <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="1.9">
                    <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
                    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
                  </svg>
                  <span className="adm-nav-text">CXO / CRM</span>
                </button>

                <div className="adm-nav-divider" />

                {/* Public Website CMS Icons */}
                <div id="cms-nav-start" className="adm-nav-label" style={{ color: 'var(--adm-primary)' }}>
                  {sidebarPinned ? 'Website CMS' : 'CMS'}
                </div>

                <button
                  data-tab="site-hero"
                  title="Hero & Showreel Manager"
                  className={`adm-nav-item ${activeTab === 'site-hero' ? 'active' : ''}`}
                  onClick={() => handleTabClick('site-hero')}
                >
                  <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff5121" strokeWidth="1.9">
                    <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                    <line x1="8" y1="21" x2="16" y2="21"></line>
                    <line x1="12" y1="17" x2="12" y2="21"></line>
                  </svg>
                  <span className="adm-nav-text">Hero CMS</span>
                </button>

                <button
                  title="Services Deck Manager"
                  className={`adm-nav-item ${activeTab === 'site-services' ? 'active' : ''}`}
                  onClick={() => handleTabClick('site-services')}
                >
                  <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#055dff" strokeWidth="1.9">
                    <rect x="3" y="3" width="18" height="18" rx="2"></rect>
                    <path d="M3 9h18"></path>
                    <path d="M9 21V9"></path>
                  </svg>
                  <span className="adm-nav-text">Services</span>
                </button>

                <button
                  title="Work & Events Gallery Manager"
                  className={`adm-nav-item ${activeTab === 'site-work' ? 'active' : ''}`}
                  onClick={() => handleTabClick('site-work')}
                >
                  <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="1.9">
                    <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect>
                    <line x1="7" y1="2" x2="7" y2="22"></line>
                    <line x1="17" y1="2" x2="17" y2="22"></line>
                    <line x1="2" y1="12" x2="22" y2="12"></line>
                  </svg>
                  <span className="adm-nav-text">Work</span>
                </button>

                <button
                  title="About / Ethos Manager"
                  className={`adm-nav-item ${activeTab === 'site-about' ? 'active' : ''}`}
                  onClick={() => handleTabClick('site-about')}
                >
                  <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="1.9">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="16" x2="12" y2="12"></line>
                    <line x1="12" y1="8" x2="12.01" y2="8"></line>
                  </svg>
                  <span className="adm-nav-text">About</span>
                </button>

                <button
                  title="Showcase Banner Manager"
                  className={`adm-nav-item ${activeTab === 'site-studios' ? 'active' : ''}`}
                  onClick={() => handleTabClick('site-studios')}
                >
                  <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="1.9">
                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                    <circle cx="12" cy="13" r="4"></circle>
                  </svg>
                  <span className="adm-nav-text">Banner</span>
                </button>

                <button
                  title="Footer & Contact Info"
                  className={`adm-nav-item ${activeTab === 'site-footer' ? 'active' : ''}`}
                  onClick={() => handleTabClick('site-footer')}
                >
                  <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9f1239" strokeWidth="1.9">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                  </svg>
                  <span className="adm-nav-text">Footer</span>
                </button>

                <button
                  title="Social Media Links"
                  className={`adm-nav-item ${activeTab === 'site-social' ? 'active' : ''}`}
                  onClick={() => handleTabClick('site-social')}
                >
                  <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#e11d48" strokeWidth="1.9">
                    <circle cx="18" cy="5" r="3"></circle>
                    <circle cx="6" cy="12" r="3"></circle>
                    <circle cx="18" cy="19" r="3"></circle>
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
                  </svg>
                  <span className="adm-nav-text">Social</span>
                </button>

                <button
                  title="CCM Studio Theme"
                  className={`adm-nav-item ${activeTab === 'ccm-studio' ? 'active' : ''}`}
                  onClick={() => handleTabClick('ccm-studio')}
                >
                  <svg className="adm-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff5121" strokeWidth="1.9">
                    <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                    <polyline points="2 17 12 22 22 17"></polyline>
                    <polyline points="2 12 12 17 22 12"></polyline>
                  </svg>
                  <span className="adm-nav-text">Theme</span>
                </button>
              </>
            )}
          </nav>

          {/* Bottom Pin, All Apps & User Avatar Cluster (HROne Signature) */}
          <div className="adm-sidebar-footer">
            <button
              type="button"
              className={`adm-rail-action-btn ${sidebarPinned ? 'is-pinned' : ''}`}
              onClick={() => setSidebarPinned((p) => !p)}
              title={sidebarPinned ? 'Collapse to compact rail' : 'Pin sidebar labels open'}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 17v5"></path>
                <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"></path>
              </svg>
              {sidebarPinned && <span>Unpin Sidebar</span>}
            </button>

            <button
              type="button"
              className="adm-rail-action-btn"
              onClick={() => setAppLauncherOpen((prev) => !prev)}
              title="All Modules Switcher"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7" rx="1"></rect>
                <rect x="14" y="3" width="7" height="7" rx="1"></rect>
                <rect x="3" y="14" width="7" height="7" rx="1"></rect>
                <rect x="14" y="14" width="7" height="7" rx="1"></rect>
              </svg>
              {sidebarPinned && <span>All Modules</span>}
            </button>

            {currentUser && (
              <div
                className="adm-user-mini"
                style={{ cursor: 'pointer' }}
                onClick={openProfileModal}
                title={`Manage Profile: ${currentUser.name} (${currentUser.email})`}
              >
                {currentUser.avatar ? (
                  <img src={getAssetDisplayUrl(currentUser.avatar)} alt={currentUser.name} className="adm-user-avatar" />
                ) : (
                  <div className="adm-user-avatar-initials">{userInitials}</div>
                )}
                <div className="adm-user-meta">
                  <div className="adm-user-name">{currentUser.name}</div>
                  <div className="adm-user-role">
                    {isAdmin
                      ? currentUser.role === 'superadmin'
                        ? 'Super Admin'
                        : 'Administrator'
                      : 'Studio Member'}
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Main Content Workspace */}
        <main className="adm-main">
          <div
            className={`adm-content-body ${activeTab === 'dashboard' ? 'is-hr-home' : ''}`}
            ref={contentBodyRef}
          >
            {/* Unified HROne Contextual Textured Banner & Floating Dock across all sub-pages */}
            {activeTab !== 'dashboard' && (
              <>
                <div className="hr-hero-banner compact">
                  <BannerPatternSvg />
                  <div className="hr-hero-left">
                    <h2 className="hr-hero-greeting">
                      <span>{TAB_CONFIG[activeTab].title}</span>
                    </h2>
                    <p className="hr-hero-subtitle" style={{ marginBottom: 0 }}>
                      {TAB_CONFIG[activeTab].group} &bull; Managing CineCraft Studio operations &amp; live web experience
                    </p>
                  </div>

                  <div className="hr-hero-right">
                    <div className="hr-hero-date">
                      {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                    </div>
                    <div className="hr-hero-cta-row">
                      <button
                        type="button"
                        className="hr-hero-cta-btn"
                        onClick={() => handleTabClick('dashboard')}
                      >
                        HR Home
                      </button>
                      <button
                        type="button"
                        className="hr-hero-gear-btn"
                        title="Open Public Website"
                        onClick={onBackToPublicSite}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                          <polyline points="15 3 21 3 21 9"></polyline>
                          <line x1="10" y1="14" x2="21" y2="3"></line>
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Floating Subpage Quick-Action Dock */}
                <div className="hr-floating-dock-wrap">
                  <div className="hr-floating-dock">
                    {isAdmin && TAB_CONFIG[activeTab].group === 'Public Website' ? (
                      <>
                        {(['site-hero', 'site-services', 'site-work', 'site-about', 'site-studios', 'site-footer', 'site-social', 'ccm-studio'] as AdminTab[]).map(
                          (cmsTab) => (
                            <button
                              key={cmsTab}
                              type="button"
                              className={`hr-dock-btn ${activeTab === cmsTab ? 'active' : ''}`}
                              onClick={() => handleTabClick(cmsTab)}
                            >
                              <DockQuickIcon kind={cmsTab === 'ccm-studio' ? 'badge' : 'cms'} />
                              <span>{TAB_CONFIG[cmsTab].label}</span>
                            </button>
                          )
                        )}
                      </>
                    ) : (
                      <>
                        {(isAdmin
                          ? (['dashboard', 'workforce', 'attendance', 'leaves', 'payroll', 'performance', 'assets', 'meetings', 'operations'] as AdminTab[])
                          : MEMBER_ALLOWED_TABS
                        ).map((hrTab) => (
                          <button
                            key={hrTab}
                            type="button"
                            className={`hr-dock-btn ${activeTab === hrTab ? 'active' : ''}`}
                            onClick={() => handleTabClick(hrTab)}
                          >
                            <DockQuickIcon
                              kind={
                                hrTab === 'workforce'
                                  ? 'team'
                                  : hrTab === 'payroll'
                                  ? 'reward'
                                  : hrTab === 'performance'
                                  ? 'badge'
                                  : 'post'
                              }
                            />
                            <span>{TAB_CONFIG[hrTab].label}</span>
                          </button>
                        ))}
                      </>
                    )}
                  </div>
                </div>
              </>
            )}

            {isAdmin && isPublicSectionTab(activeTab) && (
              <PublicPagesManager
                sectionKey={activeTab}
                onSwitchSection={(slug) => handleTabClick(slug)}
              />
            )}

            {isAdmin && activeTab === 'ccm-studio' && (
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
                isAdmin={isAdmin}
                hrData={hrData}
                notifications={notifications}
                onRefreshHr={refreshHrData}
                onNavigateTab={handleTabClick}
                onApprovePortalAccess={handleApprove}
                onRejectPortalAccess={handleReject}
              />
            )}

            {activeTab === 'workforce' && (
              <WorkforceView hrData={hrData} isAdmin={isAdmin} currentUser={currentUser} onRefreshHr={refreshHrData} />
            )}

            {activeTab === 'attendance' && (
              <AttendanceView hrData={hrData} isAdmin={isAdmin} currentUser={currentUser} onRefreshHr={refreshHrData} />
            )}

            {activeTab === 'leaves' && (
              <LeaveView hrData={hrData} isAdmin={isAdmin} currentUser={currentUser} onRefreshHr={refreshHrData} />
            )}

            {activeTab === 'payroll' && (
              <PayrollView hrData={hrData} isAdmin={isAdmin} currentUser={currentUser} onRefreshHr={refreshHrData} />
            )}

            {activeTab === 'performance' && (
              <PerformanceHiringView hrData={hrData} isAdmin={isAdmin} currentUser={currentUser} onRefreshHr={refreshHrData} />
            )}

            {activeTab === 'assets' && (
              <AssetsHelpdeskView hrData={hrData} isAdmin={isAdmin} currentUser={currentUser} onRefreshHr={refreshHrData} />
            )}

            {activeTab === 'meetings' && (
              <MeetingsView hrData={hrData} isAdmin={isAdmin} currentUser={currentUser} onRefreshHr={refreshHrData} />
            )}

            {isAdmin && activeTab === 'operations' && <OperationsCrmView />}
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
      </div>

      {/* Quick All-Modules App Launcher Popover */}
      {appLauncherOpen && (
        <div
          className="adm-modal-backdrop"
          style={{ zIndex: 120 }}
          onClick={() => setAppLauncherOpen(false)}
        >
          <div
            className="adm-modal-panel"
            style={{ maxWidth: '680px', padding: '24px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '18px', fontFamily: 'var(--adm-font-display)' }}>CineCraft Modules &amp; Website Studio</h2>
                <span style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>Jump cleanly to any HR tool or Website CMS section</span>
              </div>
              <button
                type="button"
                className="adm-drawer-close"
                onClick={() => setAppLauncherOpen(false)}
              >
                ✕
              </button>
            </div>

            {isAdmin && (
              <div style={{ marginBottom: '18px' }}>
                <div className="adm-drawer-section-title" style={{ marginBottom: '10px', color: '#ff5121' }}>
                  Public Website CMS
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))', gap: '10px' }}>
                  {(['site-hero', 'site-services', 'site-work', 'site-about', 'site-studios', 'site-footer', 'site-social', 'ccm-studio'] as AdminTab[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      className={`adm-btn ${activeTab === k ? 'adm-btn-primary' : 'adm-btn-secondary'}`}
                      style={{ justifyContent: 'flex-start', padding: '10px 12px', fontSize: '12.5px' }}
                      onClick={() => {
                        handleTabClick(k);
                        setAppLauncherOpen(false);
                      }}
                    >
                      <DockQuickIcon kind={k === 'ccm-studio' ? 'badge' : 'cms'} />
                      <span>{TAB_CONFIG[k].label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div className="adm-drawer-section-title" style={{ marginBottom: '10px', color: '#055dff' }}>
                HROne Workforce &amp; Operations Suite
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))', gap: '10px' }}>
                {(isAdmin
                  ? (['dashboard', 'workforce', 'attendance', 'leaves', 'payroll', 'performance', 'assets', 'meetings', 'operations'] as AdminTab[])
                  : MEMBER_ALLOWED_TABS
                ).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={`adm-btn ${activeTab === k ? 'adm-btn-primary' : 'adm-btn-secondary'}`}
                    style={{ justifyContent: 'flex-start', padding: '10px 12px', fontSize: '12.5px' }}
                    onClick={() => {
                      handleTabClick(k);
                      setAppLauncherOpen(false);
                    }}
                  >
                    <DockQuickIcon kind={k === 'workforce' ? 'team' : k === 'payroll' ? 'reward' : 'post'} />
                    <span>{TAB_CONFIG[k].label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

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

              {isAdmin && notifications.filter((n) => n.type === 'access_request' && n.status === 'pending').length > 0 && (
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
                            <div className="adm-notif-name">{notif.name || 'New Portal Request'}</div>
                            <div className="adm-notif-email">{notif.email}</div>
                            <div className="adm-notif-time">
                              {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {notif.source || 'Login Request'}
                            </div>
                          </div>
                          <span className="adm-notif-badge status-pending">Pending</span>
                        </div>

                        <div className="adm-notif-actions" style={{ flexWrap: 'wrap' }}>
                          <button
                            className="adm-btn-approve"
                            disabled={actionLoadingId === notif.id}
                            onClick={() => handleApprove(notif.id || notif.email, 'member')}
                          >
                            {actionLoadingId === notif.id ? 'Approving...' : 'Approve Member'}
                          </button>
                          <button
                            className="adm-btn adm-btn-primary"
                            style={{ padding: '7px 11px', fontSize: '12px' }}
                            disabled={actionLoadingId === notif.id}
                            onClick={() => handleApprove(notif.id || notif.email, 'admin')}
                          >
                            Approve Admin
                          </button>
                          <button
                            className="adm-btn-reject"
                            disabled={actionLoadingId === notif.id}
                            onClick={() => handleReject(notif.id || notif.email)}
                          >
                            {actionLoadingId === notif.id ? '...' : 'Reject'}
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
                <div className="adm-drawer-empty" style={{ padding: '24px 12px' }}>
                  <EmptyResultState
                    compact
                    title="No Notifications"
                    subtitle="You're all caught up! System updates, HR approvals, and portal activity appear here."
                  />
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
                  background: passwordStatus.type === 'success' ? 'rgba(5, 93, 255, 0.14)' : 'rgba(225, 29, 72, 0.14)',
                  border: `1px solid ${passwordStatus.type === 'success' ? 'rgba(5, 93, 255, 0.35)' : 'rgba(225, 29, 72, 0.35)'}`,
                  color: passwordStatus.type === 'success' ? '#055dff' : '#e11d48',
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

              <div className="adm-form-group" style={{ textAlign: 'left', marginBottom: '14px' }}>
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

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '12px',
                  color: 'var(--adm-text-muted)',
                  marginBottom: '18px',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <input
                  type="checkbox"
                  checked={dontShowPwdAgain}
                  onChange={(e) => setDontShowPwdAgain(e.target.checked)}
                />
                <span>Don&apos;t show this popup again for my account</span>
              </label>

              <button
                type="submit"
                className="adm-btn adm-btn-primary"
                style={{ width: '100%', justifyContent: 'center', padding: '12px' }}
                disabled={isSavingPassword}
              >
                {isSavingPassword ? 'Saving Password...' : 'Save Account Password'}
              </button>

              <button
                type="button"
                onClick={handleCloseSetPasswordModal}
                style={{
                  marginTop: '14px',
                  background: 'none',
                  border: 'none',
                  color: 'var(--adm-text-subtle)',
                  fontSize: '12.5px',
                  cursor: 'pointer',
                }}
              >
                {dontShowPwdAgain ? 'Skip & Close' : 'Remind Me Later'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* User Profile & Photo Management Modal */}
      {showProfileModal && currentUser && (
        <div
          className="adm-modal-backdrop"
          style={{ zIndex: 1250 }}
          onClick={() => setShowProfileModal(false)}
        >
          <div
            className="adm-modal-panel"
            style={{ maxWidth: '480px', width: '100%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="adm-modal-header">
              <h2>My Profile &amp; Photo</h2>
              <button type="button" className="adm-drawer-close" onClick={() => setShowProfileModal(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSaveProfile}>
              <div className="adm-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  {profileAvatarUrl ? (
                    <img
                      src={getAssetDisplayUrl(profileAvatarUrl)}
                      alt={profileName || currentUser.name}
                      style={{
                        width: '68px',
                        height: '68px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: '2px solid var(--adm-border)',
                      }}
                    />
                  ) : (
                    <div
                      className="hr-avatar-circle"
                      style={{ width: '68px', height: '68px', fontSize: '20px', background: '#ff5121' }}
                    >
                      {userInitials}
                    </div>
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--adm-text)' }}>
                      {currentUser.email}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)', marginBottom: '8px' }}>
                      Role: {isAdmin ? 'Administrator' : 'Studio Member'}
                    </div>
                    <label
                      className="adm-btn adm-btn-secondary"
                      style={{ padding: '6px 12px', fontSize: '12px', cursor: 'pointer', display: 'inline-flex' }}
                    >
                      <span>{isUploadingAvatar ? 'Uploading Photo...' : 'Upload Profile Image'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        disabled={isUploadingAvatar}
                        onChange={handleAvatarUpload}
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="adm-form-label">Display Name</label>
                  <input
                    className="adm-input"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder="Your display name"
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="adm-form-label">Phone Number</label>
                    <input
                      className="adm-input"
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      placeholder="+91 98..."
                    />
                  </div>
                  <div>
                    <label className="adm-form-label">Role / Title</label>
                    <input
                      className="adm-input"
                      value={profileDesignation}
                      onChange={(e) => setProfileDesignation(e.target.value)}
                      placeholder="e.g. Colorist / Producer"
                    />
                  </div>
                </div>

                <div>
                  <label className="adm-form-label">Or Profile Image URL</label>
                  <input
                    className="adm-input"
                    value={profileAvatarUrl}
                    onChange={(e) => setProfileAvatarUrl(e.target.value)}
                    placeholder="https://... or /uploads/..."
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '6px', borderTop: '1px solid var(--adm-border)' }}>
                  <button
                    type="button"
                    className="hr-link-action"
                    onClick={() => {
                      setShowProfileModal(false);
                      setShowSetPasswordModal(true);
                    }}
                  >
                    {currentUser.passwordSet ? 'Change Login Password' : 'Set Login Password'}
                  </button>
                  <span style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>
                    {currentUser.passwordSet ? 'Email + password enabled' : 'Google sign-in active'}
                  </span>
                </div>
              </div>
              <div className="adm-modal-footer">
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setShowProfileModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="adm-btn adm-btn-primary" disabled={isSavingProfile}>
                  {isSavingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
