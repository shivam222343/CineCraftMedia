import React, { useState, useEffect } from 'react';
import type { AdminUser, AdminNotification } from '../types';
import type { HrmsStoreSnapshot, HrAnnouncement } from '../hrTypes';
import { hrApi } from '../hrApi';
import {
  BannerPatternSvg,
  GreetingWaveVector,
  InboxTrayVector,
  CelebrationConfettiIcon,
  ReferralMegaphoneIcon,
  CalendarRibbonIcon,
  AwardLaurelBadge,
  DockQuickIcon,
} from './AdminVectors';

interface HrDashboardViewProps {
  currentUser: AdminUser;
  hrData: HrmsStoreSnapshot;
  notifications: AdminNotification[];
  onRefreshHr: () => Promise<void>;
  onNavigateTab: (tab: any) => void;
  onApprovePortalAccess: (idOrEmail: string) => void;
  onRejectPortalAccess: (idOrEmail: string) => void;
}

const AVATAR_BG_CYCLE = ['#ff5121', '#055dff', '#7c3aed', '#d97706', '#e11d48', '#0284c7'];

export const HrDashboardView: React.FC<HrDashboardViewProps> = ({
  currentUser,
  hrData,
  notifications,
  onRefreshHr,
  onNavigateTab,
  onApprovePortalAccess,
  onRejectPortalAccess,
}) => {
  const [clockedIn, setClockedIn] = useState(false);
  const [clockInTime, setClockInTime] = useState<string>('');
  const [lastPunchStr, setLastPunchStr] = useState<string>('Ready for check-in');
  const [workMode, setWorkMode] = useState<'Mumbai Studio HQ' | 'On-Set Shoot' | 'Remote WFH'>('Mumbai Studio HQ');
  const [showShiftPicker, setShowShiftPicker] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Accordions (Left Highlights column)
  const [openCelebrations, setOpenCelebrations] = useState(true);
  const [openReferrals, setOpenReferrals] = useState(true);
  const [openPlannedLeaves, setOpenPlannedLeaves] = useState(true);
  const [wishedIds, setWishedIds] = useState<Record<string, boolean>>({});

  // Center Feed Composer & Filters
  const [composerOpen, setComposerOpen] = useState(false);
  const [postType, setPostType] = useState<'announcement' | 'kudos'>('kudos');
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [kudosTarget, setKudosTarget] = useState(hrData.employees[0]?.fullName || '');
  const [kudosBadge, setKudosBadge] = useState('MAKING WORK FUN');
  const [feedFilter, setFeedFilter] = useState<'all' | 'kudos' | 'announcement' | 'poll'>('all');
  const [isPosting, setIsPosting] = useState(false);
  const [cheeredPostId, setCheeredPostId] = useState<string | null>(null);
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [postComments, setPostComments] = useState<Record<string, Array<{ author: string; text: string }>>>({});

  // Right Inbox Expand & Interactive Calendar Month
  const [inboxExpanded, setInboxExpanded] = useState(false);
  const [calCursor, setCalCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!clockedIn) return;
    const t = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [clockedIn]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const formatTimer = (sec: number) => {
    const h = String(Math.floor(sec / 3600)).padStart(2, '0');
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  const handleClockToggle = async () => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const nowDate = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    const adminEmp =
      hrData.employees.find((e) => e.email.toLowerCase() === currentUser.email.toLowerCase()) ||
      hrData.employees[0];

    if (!clockedIn) {
      setClockedIn(true);
      setClockInTime(nowTime);
      setLastPunchStr(`${nowDate} (${nowTime})`);
      setElapsedSeconds(0);
      if (adminEmp) {
        await hrApi.markAttendance({
          employeeId: adminEmp.id,
          employeeName: currentUser.name || adminEmp.fullName,
          employeeCode: adminEmp.employeeCode,
          department: adminEmp.department,
          clockIn: nowTime,
          status: workMode === 'On-Set Shoot' ? 'On-Set' : workMode === 'Remote WFH' ? 'WFH' : 'Present',
          location: workMode,
          shiftName: adminEmp.shiftName,
        });
        await onRefreshHr();
      }
      showToast(`Attendance marked at ${nowTime} (${workMode})`);
    } else {
      setClockedIn(false);
      setLastPunchStr(`Clocked out at ${nowTime}`);
      if (adminEmp) {
        await hrApi.markAttendance({
          employeeId: adminEmp.id,
          employeeName: currentUser.name || adminEmp.fullName,
          employeeCode: adminEmp.employeeCode,
          department: adminEmp.department,
          clockIn: clockInTime || '09:30 AM',
          clockOut: nowTime,
          workHours: Number((Math.max(1, elapsedSeconds) / 3600).toFixed(2)),
          status: workMode === 'On-Set Shoot' ? 'On-Set' : workMode === 'Remote WFH' ? 'WFH' : 'Present',
          location: workMode,
        });
        await onRefreshHr();
      }
      showToast(`Clocked out at ${nowTime}`);
    }
  };

  // Live HR Data Slices
  const activeEmployees = hrData.employees.filter((e) => e.status !== 'Separated');
  const pendingLeaves = hrData.leaves.filter((l) => l.status === 'Pending');
  const approvedLeaves = hrData.leaves.filter((l) => l.status === 'Approved');
  const pendingRegs = hrData.attendance.filter((a) => a.regularizationRequest?.status === 'Pending');
  const pendingExpenses = hrData.expenses.filter((e) => e.status === 'Pending');
  const pendingPortalReqs = notifications.filter((n) => n.type === 'access_request' && n.status === 'pending');
  const totalInboxPending =
    pendingLeaves.length + pendingRegs.length + pendingExpenses.length + pendingPortalReqs.length;
  const openJobs = hrData.jobs.filter((j) => j.status === 'Open');

  // Primary user's leave balance summary for right widget
  const myEmp =
    hrData.employees.find((e) => e.email.toLowerCase() === currentUser.email.toLowerCase()) ||
    hrData.employees[0];
  const leaveBal = myEmp?.leaveBalances || { earned: 18, casual: 6, sick: 8 };

  // Feed Filter
  const visibleFeed = hrData.announcements.filter((p) => {
    if (feedFilter === 'all') return true;
    return p.type === feedFilter;
  });

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim() || !postContent.trim()) return;
    setIsPosting(true);
    await hrApi.createAnnouncement({
      type: postType,
      title: postTitle.trim(),
      content: postContent.trim(),
      authorName: currentUser.name,
      authorRole: currentUser.role === 'superadmin' ? 'Super Admin' : 'Admin',
      targetEmployeeName: postType === 'kudos' ? kudosTarget : '',
      badge: postType === 'kudos' ? kudosBadge : 'STUDIO UPDATE',
      pinned: postType === 'announcement',
    });
    await onRefreshHr();
    setPostTitle('');
    setPostContent('');
    setComposerOpen(false);
    setIsPosting(false);
    showToast(postType === 'kudos' ? `Badge awarded to ${kudosTarget}!` : 'Post published to Studio Feed!');
  };

  const handleCheer = async (post: HrAnnouncement) => {
    setCheeredPostId(post.id);
    setTimeout(() => setCheeredPostId(null), 380);
    await hrApi.interactAnnouncement(post.id, 'like');
    await onRefreshHr();
  };

  const handleAddComment = (postId: string, e: React.FormEvent) => {
    e.preventDefault();
    const txt = (commentInputs[postId] || '').trim();
    if (!txt) return;
    setPostComments((prev) => ({
      ...prev,
      [postId]: [...(prev[postId] || []), { author: currentUser.name || 'Admin', text: txt }],
    }));
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
  };

  // Interactive Monthly Calendar Data Builder
  const year = calCursor.getFullYear();
  const month = calCursor.getMonth();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();
  const now = new Date();

  const calendarCells: Array<{
    day: number;
    muted?: boolean;
    tone: 'today' | 'present' | 'leave' | 'absent' | 'holiday' | 'normal';
  }> = [];

  for (let i = firstDayOfMonth - 1; i >= 0; i--) {
    calendarCells.push({ day: prevMonthDays - i, muted: true, tone: 'normal' });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const isToday = year === now.getFullYear() && month === now.getMonth() && d === now.getDate();
    const dateIso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dow = new Date(year, month, d).getDay();
    const hasHoliday = hrData.holidays.some((h) => h.date === dateIso);
    const hasLeave = approvedLeaves.some((l) => dateIso >= l.fromDate && dateIso <= l.toDate);
    const hasAtt = hrData.attendance.some((a) => a.date === dateIso);

    let tone: 'today' | 'present' | 'leave' | 'absent' | 'holiday' | 'normal' = 'normal';
    if (isToday) tone = 'today';
    else if (hasHoliday || dow === 0) tone = 'holiday';
    else if (hasLeave) tone = 'leave';
    else if (hasAtt || (year <= now.getFullYear() && month === now.getMonth() && d < now.getDate() && dow !== 6)) {
      tone = d === 24 ? 'absent' : 'present';
    }
    calendarCells.push({ day: d, tone });
  }
  while (calendarCells.length % 7 !== 0) {
    calendarCells.push({
      day: (calendarCells.length % 7) + 1,
      muted: true,
      tone: 'normal',
    });
  }

  const firstName = currentUser.name?.split(' ')[0] || 'Admin';

  return (
    <div>
      {/* 1. SIGNATURE HRONE TEXTURED HERO BANNER (CineCraft Burgundy-Terracotta Theme) */}
      <div className="hr-hero-banner">
        <BannerPatternSvg />

        <div className="hr-hero-left">
          <h1 className="hr-hero-greeting">
            <span>Hello, {firstName} !</span>
            <GreetingWaveVector size={24} />
          </h1>
          <p className="hr-hero-subtitle">Hope you are having a great day</p>

          <div className="hr-hero-progress-row">
            <span>Profile &bull; 92% Completed</span>
            <div className="hr-hero-progress-track">
              <div className="hr-hero-progress-fill" style={{ width: '92%' }} />
            </div>
            <span style={{ opacity: 0.78, fontSize: '11px' }}>
              {activeEmployees.length} Active Crew &bull; {workMode}
            </span>
          </div>
        </div>

        <div className="hr-hero-right">
          <div className="hr-hero-date">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </div>

          <div className="hr-hero-cta-row">
            <button
              type="button"
              className={`hr-hero-cta-btn ${clockedIn ? 'clocked' : ''}`}
              onClick={handleClockToggle}
            >
              {clockedIn ? `Clock out (${formatTimer(elapsedSeconds)})` : 'Mark attendance'}
            </button>

            <button
              type="button"
              className="hr-hero-gear-btn"
              title="Change Shift / Work Location"
              onClick={() => setShowShiftPicker((s) => !s)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
              </svg>
            </button>
          </div>

          <div className="hr-hero-last-punch">Last punch - {lastPunchStr}</div>

          {showShiftPicker && (
            <div
              style={{
                background: 'var(--adm-surface)',
                border: '1px solid var(--adm-border)',
                borderRadius: '10px',
                padding: '8px',
                display: 'flex',
                gap: '6px',
                boxShadow: '0 12px 30px rgba(0,0,0,0.35)',
              }}
            >
              {(['Mumbai Studio HQ', 'On-Set Shoot', 'Remote WFH'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={`adm-btn ${workMode === mode ? 'adm-btn-primary' : 'adm-btn-secondary'}`}
                  style={{ padding: '5px 10px', fontSize: '11px' }}
                  onClick={() => {
                    setWorkMode(mode);
                    setShowShiftPicker(false);
                    showToast(`Shift mode switched to ${mode}`);
                  }}
                >
                  {mode}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 2. FLOATING QUICK-ACTION DOCK (Post | Badge | Reward | Endorse | Website) */}
      <div className="hr-floating-dock-wrap">
        <div className="hr-floating-dock">
          <button
            type="button"
            className={`hr-dock-btn ${composerOpen && postType === 'announcement' ? 'active' : ''}`}
            onClick={() => {
              setPostType('announcement');
              setComposerOpen(true);
            }}
          >
            <DockQuickIcon kind="post" />
            <span>Post</span>
          </button>
          <div className="hr-dock-divider" />
          <button
            type="button"
            className={`hr-dock-btn ${composerOpen && postType === 'kudos' && kudosBadge === 'MAKING WORK FUN' ? 'active' : ''}`}
            onClick={() => {
              setPostType('kudos');
              setKudosBadge('MAKING WORK FUN');
              setComposerOpen(true);
            }}
          >
            <DockQuickIcon kind="badge" />
            <span>Badge</span>
          </button>
          <div className="hr-dock-divider" />
          <button
            type="button"
            className={`hr-dock-btn ${composerOpen && postType === 'kudos' && kudosBadge === 'TEAM PLAYER' ? 'active' : ''}`}
            onClick={() => {
              setPostType('kudos');
              setKudosBadge('TEAM PLAYER');
              setComposerOpen(true);
            }}
          >
            <DockQuickIcon kind="reward" />
            <span>Reward</span>
          </button>
          <div className="hr-dock-divider" />
          <button
            type="button"
            className="hr-dock-btn"
            onClick={() => {
              setPostType('kudos');
              setKudosBadge('CINEMA CRAFT PRO');
              setComposerOpen(true);
            }}
          >
            <DockQuickIcon kind="endorse" />
            <span>Endorse skill</span>
          </button>
          <div className="hr-dock-divider" />
          <button
            type="button"
            className="hr-dock-btn"
            onClick={() => onNavigateTab('site-hero')}
            title="Manage Public Website CMS"
          >
            <DockQuickIcon kind="cms" />
            <span>Website CMS</span>
          </button>
        </div>

        {/* Compact Metric Chips */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="hr-kpi-pill blue"
            style={{ cursor: 'pointer', padding: '6px 12px' }}
            onClick={() => onNavigateTab('workforce')}
          >
            {activeEmployees.length} Crew Members
          </button>
          <button
            type="button"
            className="hr-kpi-pill amber"
            style={{ cursor: 'pointer', padding: '6px 12px' }}
            onClick={() => onNavigateTab('payroll')}
          >
            Payroll &amp; Payslips &rarr;
          </button>
        </div>
      </div>

      {toastMsg && (
        <div style={{ padding: '0 32px' }}>
          <div className="hr-toast-banner">✓ {toastMsg}</div>
        </div>
      )}

      {/* 3. EXACT 3-COLUMN HRONE LAYOUT (Highlights | Feed | Inbox + Calendar + Leave Balance) */}
      <div className="hr-three-col-grid">
        {/* LEFT COLUMN: HIGHLIGHTS */}
        <div>
          <div className="hr-col-heading-row">
            <h2 className="hr-col-title">Highlights</h2>
          </div>

          <div className="hr-col-stack">
            {/* Widget 1: Today's celebration */}
            <div className="hr-card">
              <div
                className="hr-widget-head"
                style={{ cursor: 'pointer' }}
                onClick={() => setOpenCelebrations((v) => !v)}
              >
                <div className="hr-widget-head-left">
                  <CelebrationConfettiIcon size={34} />
                  <div>
                    <div className="hr-widget-title">Today&apos;s celebration</div>
                    <div className="hr-widget-sub">{Math.min(2, activeEmployees.length)} celebrations</div>
                  </div>
                </div>
                <span style={{ fontSize: '12px', color: 'var(--adm-text-subtle)', transform: openCelebrations ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease' }}>
                  ▾
                </span>
              </div>

              {openCelebrations && (
                <div style={{ padding: '0 16px 16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {activeEmployees.slice(0, 2).map((emp, idx) => {
                    const isWished = Boolean(wishedIds[emp.id]);
                    return (
                      <div key={emp.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                          <div
                            className="hr-avatar-circle"
                            style={{
                              background: AVATAR_BG_CYCLE[idx % AVATAR_BG_CYCLE.length],
                              width: '32px',
                              height: '32px',
                              opacity: 0.9,
                            }}
                          >
                            {emp.firstName[0]}
                            {emp.lastName?.[0] || ''}
                          </div>
                          <div style={{ fontSize: '12.5px', color: 'var(--adm-text-muted)', lineHeight: 1.35 }}>
                            <strong style={{ color: 'var(--adm-text)' }}>{emp.fullName}</strong>{' '}
                            {idx === 0 ? 'birthday is today' : 'work anniversary is today'}
                          </div>
                        </div>

                        <button
                          type="button"
                          className="hr-wish-btn"
                          onClick={() => {
                            setWishedIds((prev) => ({ ...prev, [emp.id]: true }));
                            showToast(`Sent warm wishes to ${emp.fullName}!`);
                          }}
                        >
                          {isWished ? 'Wished ✓' : 'Wish'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Widget 2: Referrals / Open Roles */}
            <div className="hr-card">
              <div
                className="hr-widget-head"
                style={{ cursor: 'pointer' }}
                onClick={() => setOpenReferrals((v) => !v)}
              >
                <div className="hr-widget-head-left">
                  <ReferralMegaphoneIcon size={34} />
                  <div>
                    <div className="hr-widget-title">Referrals / Hiring</div>
                    <div className="hr-widget-sub">{openJobs.length} open roles</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    className="adm-btn adm-btn-secondary"
                    style={{ padding: '4px 10px', fontSize: '11.5px', borderRadius: '7px' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigateTab('performance');
                    }}
                  >
                    Refer Talent
                  </button>
                  <span style={{ fontSize: '12px', color: 'var(--adm-text-subtle)', transform: openReferrals ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease' }}>
                    ▾
                  </span>
                </div>
              </div>

              {openReferrals && (
                <div style={{ padding: '0 16px 16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {openJobs.slice(0, 3).map((job, idx) => (
                    <div key={job.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                        <span
                          style={{
                            fontSize: '12.5px',
                            fontWeight: 500,
                            color: 'var(--adm-text)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {job.title}
                        </span>
                        <span className={`hr-kpi-pill ${idx % 2 === 0 ? 'blue' : 'amber'}`}>
                          Open
                        </span>
                      </div>
                      <button
                        type="button"
                        className="hr-wish-btn"
                        onClick={() => onNavigateTab('performance')}
                      >
                        Refer
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="hr-link-action"
                    style={{ textAlign: 'left', marginTop: '2px' }}
                    onClick={() => onNavigateTab('performance')}
                  >
                    All Referrals &amp; ATS Roles
                  </button>
                </div>
              )}
            </div>

            {/* Widget 3: Team planned leaves */}
            <div className="hr-card">
              <div
                className="hr-widget-head"
                style={{ cursor: 'pointer' }}
                onClick={() => setOpenPlannedLeaves((v) => !v)}
              >
                <div className="hr-widget-head-left">
                  <CalendarRibbonIcon size={34} />
                  <div>
                    <div className="hr-widget-title">Team planned leaves</div>
                    <div className="hr-widget-sub">{pendingLeaves.length + approvedLeaves.length} Members</div>
                  </div>
                </div>
                <span style={{ fontSize: '12px', color: 'var(--adm-text-subtle)', transform: openPlannedLeaves ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease' }}>
                  ▾
                </span>
              </div>

              {openPlannedLeaves && (
                <div style={{ padding: '0 16px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {[...pendingLeaves, ...approvedLeaves].slice(0, 3).map((lv) => (
                    <div key={lv.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px' }}>
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--adm-text)' }}>{lv.employeeName}</div>
                        <div style={{ color: 'var(--adm-text-muted)', fontSize: '11px' }}>
                          {lv.fromDate} ({lv.days}d {lv.leaveType})
                        </div>
                      </div>
                      <span className={`hr-kpi-pill ${lv.status === 'Approved' ? 'blue' : 'amber'}`}>
                        {lv.status}
                      </span>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="hr-link-action"
                    style={{ textAlign: 'left' }}
                    onClick={() => onNavigateTab('leaves')}
                  >
                    Open Leave Tracker
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* CENTER COLUMN: RECOGNITION & STUDIO PULSE FEED */}
        <div>
          <div className="hr-col-heading-row">
            <h2 className="hr-col-title">Feed</h2>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              {(['all', 'kudos', 'announcement'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFeedFilter(f)}
                  style={{
                    border: '1px solid var(--adm-border)',
                    borderRadius: '999px',
                    padding: '3px 10px',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: feedFilter === f ? '#ff5121' : 'var(--adm-surface)',
                    color: feedFilter === f ? '#ffffff' : 'var(--adm-text-muted)',
                  }}
                >
                  {f === 'all' ? 'All' : f === 'kudos' ? 'Badges' : 'Updates'}
                </button>
              ))}
            </div>
          </div>

          <div className="hr-col-stack">
            {/* Inline Dock Composer when opened */}
            {composerOpen && (
              <div className="hr-card" style={{ padding: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <strong style={{ fontSize: '14px' }}>
                    {postType === 'kudos' ? `Award Appreciation Badge` : `Publish Studio Announcement`}
                  </strong>
                  <button
                    type="button"
                    className="adm-drawer-close"
                    onClick={() => setComposerOpen(false)}
                  >
                    ✕
                  </button>
                </div>

                <form onSubmit={handlePublishPost} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {postType === 'kudos' && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <select
                        className="adm-select"
                        value={kudosTarget}
                        onChange={(e) => setKudosTarget(e.target.value)}
                      >
                        {hrData.employees.map((emp) => (
                          <option key={emp.id} value={emp.fullName}>
                            To: {emp.fullName}
                          </option>
                        ))}
                      </select>
                      <select
                        className="adm-select"
                        value={kudosBadge}
                        onChange={(e) => setKudosBadge(e.target.value)}
                      >
                        <option value="MAKING WORK FUN">MAKING WORK FUN</option>
                        <option value="TEAM PLAYER">TEAM PLAYER</option>
                        <option value="CINEMA CRAFT PRO">CINEMA CRAFT PRO</option>
                        <option value="ON-SET HERO">ON-SET HERO</option>
                      </select>
                    </div>
                  )}

                  <input
                    className="adm-input"
                    placeholder={postType === 'kudos' ? 'Headline (e.g. Outstanding Shoot Coordination)' : 'Announcement headline...'}
                    value={postTitle}
                    onChange={(e) => setPostTitle(e.target.value)}
                    required
                  />
                  <textarea
                    rows={2}
                    className="adm-textarea"
                    placeholder="Write recognition message or studio update..."
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    required
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                    <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setComposerOpen(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="adm-btn adm-btn-primary" disabled={isPosting}>
                      {isPosting ? 'Publishing...' : 'Publish to Feed'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Feed Cards with Award Laurel Wreath Badges & Cheer Strip */}
            {visibleFeed.map((post, idx) => {
              const targetEmp = hrData.employees.find(
                (e) => e.fullName.toLowerCase() === (post.targetEmployeeName || '').toLowerCase()
              );
              const displayPerson = post.targetEmployeeName || post.authorName;
              const initials = displayPerson
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();
              const badgeVariant =
                idx % 4 === 0 ? 'gold' : idx % 4 === 1 ? 'crimson' : idx % 4 === 2 ? 'coral' : 'blue';
              const localComments = postComments[post.id] || [];

              return (
                <div key={post.id} className="hr-post-card">
                  <div className="hr-post-header">
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center', minWidth: 0 }}>
                      <div
                        className="hr-avatar-circle"
                        style={{
                          width: '42px',
                          height: '42px',
                          background: targetEmp?.avatarColor || AVATAR_BG_CYCLE[idx % AVATAR_BG_CYCLE.length],
                          fontSize: '14px',
                        }}
                      >
                        {initials}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--adm-text)' }}>
                          {displayPerson}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                          {targetEmp?.department || post.authorRole} &bull; {targetEmp?.designation || post.title}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--adm-text-subtle)', marginTop: '2px' }}>
                          {post.createdAt
                            ? new Date(post.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                            : post.pinned
                            ? 'Pinned Update'
                            : `${idx + 2} days ago`}
                        </div>
                      </div>
                    </div>

                    <AwardLaurelBadge
                      label={post.badge || (post.type === 'kudos' ? 'TEAM PLAYER' : 'STUDIO NEWS')}
                      variant={badgeVariant}
                    />
                  </div>

                  <div style={{ fontSize: '13.5px', lineHeight: 1.55, color: 'var(--adm-text)' }}>
                    {post.content}
                  </div>

                  {post.type === 'poll' && post.pollOptions?.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {(() => {
                        const totalVotes = post.pollOptions.reduce((acc, o) => acc + o.votes, 0) || 1;
                        return post.pollOptions.map((opt) => {
                          const pct = Math.round((opt.votes / totalVotes) * 100);
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={async () => {
                                await hrApi.interactAnnouncement(post.id, 'vote', opt.id);
                                await onRefreshHr();
                              }}
                              className="hr-poll-option"
                            >
                              <div className="hr-poll-fill" style={{ width: `${pct}%` }} />
                              <span style={{ position: 'relative', zIndex: 1, fontWeight: 500 }}>{opt.label}</span>
                              <span style={{ position: 'relative', zIndex: 1, fontSize: '12px', fontWeight: 700 }}>
                                {pct}% ({opt.votes})
                              </span>
                            </button>
                          );
                        });
                      })()}
                    </div>
                  )}

                  <div className="hr-received-from">
                    <div
                      className="hr-avatar-circle"
                      style={{
                        width: '24px',
                        height: '24px',
                        fontSize: '10px',
                        background: 'linear-gradient(135deg, #ff5121 0%, #670b22 100%)',
                      }}
                    >
                      {post.authorName.slice(0, 1).toUpperCase()}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>
                      Posted by <strong style={{ color: 'var(--adm-text)' }}>{post.authorName}</strong>
                    </div>
                  </div>

                  <div style={{ fontSize: '11.5px', color: 'var(--adm-text-subtle)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>👏 {post.likes}</span>
                    <span>&bull;</span>
                    <span>{localComments.length} Comments</span>
                  </div>

                  {/* Action Bar Strip (Cheer + Comment) */}
                  <div className="hr-cheer-strip">
                    <button
                      type="button"
                      className={`hr-cheer-btn ${cheeredPostId === post.id ? 'popped' : ''}`}
                      onClick={() => handleCheer(post)}
                    >
                      <span>👏</span>
                      <span>Cheer</span>
                    </button>
                    <button
                      type="button"
                      className="hr-cheer-btn"
                      onClick={() => setOpenCommentsPostId(openCommentsPostId === post.id ? null : post.id)}
                    >
                      <span>💬</span>
                      <span>Comment</span>
                    </button>
                  </div>

                  {openCommentsPostId === post.id && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '4px' }}>
                      {localComments.map((c, ci) => (
                        <div key={ci} style={{ fontSize: '12px', padding: '6px 10px', borderRadius: '8px', background: 'var(--adm-surface-light)' }}>
                          <strong>{c.author}:</strong> {c.text}
                        </div>
                      ))}
                      <form onSubmit={(e) => handleAddComment(post.id, e)} style={{ display: 'flex', gap: '8px' }}>
                        <input
                          className="adm-input"
                          style={{ padding: '6px 10px', fontSize: '12px' }}
                          placeholder="Write an encouraging comment..."
                          value={commentInputs[post.id] || ''}
                          onChange={(e) => setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))}
                        />
                        <button type="submit" className="adm-btn adm-btn-primary" style={{ padding: '6px 12px', fontSize: '12px' }}>
                          Send
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: INBOX + CALENDAR + LEAVE BALANCE */}
        <div>
          <div className="hr-col-heading-row">
            <h2 className="hr-col-title">Inbox</h2>
          </div>

          <div className="hr-col-stack">
            {/* Widget 1: Pending Tasks Inbox Card */}
            <div className="hr-card">
              <div
                style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', cursor: 'pointer' }}
                onClick={() => setInboxExpanded((v) => !v)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <InboxTrayVector size={42} />
                  <div>
                    <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--adm-text)', lineHeight: 1.1 }}>
                      {totalInboxPending}
                    </div>
                    <div style={{ fontSize: '12.5px', color: 'var(--adm-text-muted)' }}>
                      Pending tasks {totalInboxPending > 0 ? '(Click to review)' : '(All caught up)'}
                    </div>
                  </div>
                </div>
                <span style={{ fontSize: '12px', color: 'var(--adm-primary)', fontWeight: 700 }}>
                  {inboxExpanded ? 'Hide' : 'Review'}
                </span>
              </div>

              {inboxExpanded && (
                <div style={{ padding: '0 14px 14px', display: 'flex', flexDirection: 'column', gap: '8px', borderTop: '1px solid var(--adm-border)', paddingTop: '12px' }}>
                  {totalInboxPending === 0 && (
                    <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)', textAlign: 'center', padding: '10px 0' }}>
                      No pending approvals or requests.
                    </div>
                  )}

                  {pendingPortalReqs.map((req) => (
                    <div key={req.id} className="hr-inbox-row" style={{ padding: '8px 10px' }}>
                      <div style={{ fontSize: '12px' }}>
                        <strong>{req.name || req.email}</strong>
                        <div style={{ color: 'var(--adm-text-muted)', fontSize: '11px' }}>Admin Access Request</div>
                      </div>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button className="adm-btn-approve" style={{ padding: '4px 9px', fontSize: '11px' }} onClick={() => onApprovePortalAccess(req.id || req.email)}>
                          ✓
                        </button>
                        <button className="adm-btn-reject" style={{ padding: '4px 9px', fontSize: '11px' }} onClick={() => onRejectPortalAccess(req.id || req.email)}>
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}

                  {pendingLeaves.map((lv) => (
                    <div key={lv.id} className="hr-inbox-row" style={{ padding: '8px 10px' }}>
                      <div style={{ fontSize: '12px' }}>
                        <strong>{lv.employeeName}</strong>
                        <div style={{ color: 'var(--adm-text-muted)', fontSize: '11px' }}>
                          {lv.days}d {lv.leaveType} ({lv.fromDate})
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          className="adm-btn-approve"
                          style={{ padding: '4px 9px', fontSize: '11px' }}
                          onClick={async () => {
                            await hrApi.decideLeave(lv.id, 'Approved', 'Approved via Inbox');
                            await onRefreshHr();
                            showToast(`Approved leave for ${lv.employeeName}`);
                          }}
                        >
                          ✓
                        </button>
                        <button
                          className="adm-btn-reject"
                          style={{ padding: '4px 9px', fontSize: '11px' }}
                          onClick={async () => {
                            await hrApi.decideLeave(lv.id, 'Rejected', 'Declined via Inbox');
                            await onRefreshHr();
                            showToast(`Declined leave for ${lv.employeeName}`);
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}

                  {pendingRegs.map((att) => (
                    <div key={att.id} className="hr-inbox-row" style={{ padding: '8px 10px' }}>
                      <div style={{ fontSize: '12px' }}>
                        <strong>{att.employeeName}</strong>
                        <div style={{ color: 'var(--adm-text-muted)', fontSize: '11px' }}>Regularization ({att.date})</div>
                      </div>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          className="adm-btn-approve"
                          style={{ padding: '4px 9px', fontSize: '11px' }}
                          onClick={async () => {
                            await hrApi.decideRegularization(att.id, 'Approved');
                            await onRefreshHr();
                            showToast(`Regularized ${att.employeeName}`);
                          }}
                        >
                          ✓
                        </button>
                        <button
                          className="adm-btn-reject"
                          style={{ padding: '4px 9px', fontSize: '11px' }}
                          onClick={async () => {
                            await hrApi.decideRegularization(att.id, 'Rejected');
                            await onRefreshHr();
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}

                  {pendingExpenses.map((exp) => (
                    <div key={exp.id} className="hr-inbox-row" style={{ padding: '8px 10px' }}>
                      <div style={{ fontSize: '12px' }}>
                        <strong>{exp.employeeName}</strong>
                        <div style={{ color: 'var(--adm-text-muted)', fontSize: '11px' }}>
                          Claim ₹{Math.round(exp.amount).toLocaleString('en-IN')}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          className="adm-btn-approve"
                          style={{ padding: '4px 9px', fontSize: '11px' }}
                          onClick={async () => {
                            await hrApi.decideExpense(exp.id, 'Approved', 'Approved via Inbox');
                            await onRefreshHr();
                            showToast(`Approved claim`);
                          }}
                        >
                          ✓
                        </button>
                        <button
                          className="adm-btn-reject"
                          style={{ padding: '4px 9px', fontSize: '11px' }}
                          onClick={async () => {
                            await hrApi.decideExpense(exp.id, 'Rejected', 'Declined via Inbox');
                            await onRefreshHr();
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Widget 2: Attendance & Schedule Calendar */}
            <div>
              <div className="hr-col-heading-row" style={{ marginBottom: '8px' }}>
                <h2 className="hr-col-title">Calendar</h2>
                <button type="button" className="hr-link-action" onClick={() => onNavigateTab('attendance')}>
                  Go to calendar
                </button>
              </div>

              <div className="hr-card" style={{ padding: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <button
                    type="button"
                    className="adm-btn adm-btn-secondary"
                    style={{ padding: '4px 9px', fontSize: '12px' }}
                    onClick={() => setCalCursor(new Date(year, month - 1, 1))}
                  >
                    &lt;
                  </button>
                  <strong style={{ fontSize: '13.5px', color: 'var(--adm-text)' }}>
                    {calCursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                  </strong>
                  <button
                    type="button"
                    className="adm-btn adm-btn-secondary"
                    style={{ padding: '4px 9px', fontSize: '12px' }}
                    onClick={() => setCalCursor(new Date(year, month + 1, 1))}
                  >
                    &gt;
                  </button>
                </div>

                <div className="hr-cal-grid">
                  {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                    <div key={d} className="hr-cal-dayname">
                      {d}
                    </div>
                  ))}
                  {calendarCells.map((cell, idx) => (
                    <div
                      key={idx}
                      className={`hr-cal-cell ${cell.muted ? 'muted' : cell.tone}`}
                    >
                      {cell.day}
                    </div>
                  ))}
                </div>

                <div className="hr-cal-legend">
                  <span>
                    <i style={{ background: '#ff5121' }} /> Today
                  </span>
                  <span>
                    <i style={{ background: '#055dff' }} /> Present
                  </span>
                  <span>
                    <i style={{ background: '#f59e0b' }} /> Leave
                  </span>
                  <span>
                    <i style={{ background: '#e11d48' }} /> Absent
                  </span>
                  <span>
                    <i style={{ background: '#7c3aed' }} /> Holiday
                  </span>
                </div>
              </div>
            </div>

            {/* Widget 3: Leave Balance Card */}
            <div>
              <div className="hr-col-heading-row" style={{ marginBottom: '8px' }}>
                <h2 className="hr-col-title">Leave balance</h2>
                <button type="button" className="hr-link-action" onClick={() => onNavigateTab('leaves')}>
                  Apply leave &rarr;
                </button>
              </div>

              <div className="hr-card">
                <div className="hr-balance-grid">
                  <div className="hr-balance-cell">
                    <div className="hr-balance-num">{leaveBal.earned}</div>
                    <div className="hr-balance-label">Earned Leave</div>
                  </div>
                  <div className="hr-balance-cell">
                    <div className="hr-balance-num">{leaveBal.casual}</div>
                    <div className="hr-balance-label">Casual Leave</div>
                  </div>
                  <div className="hr-balance-cell">
                    <div className="hr-balance-num">{leaveBal.sick}</div>
                    <div className="hr-balance-label">Sick / Comp</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
