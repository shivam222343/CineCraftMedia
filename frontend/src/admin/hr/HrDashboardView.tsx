import React, { useState, useEffect } from 'react';
import type { AdminUser, AdminNotification } from '../types';
import type { HrmsStoreSnapshot, HrAnnouncement } from '../hrTypes';
import { hrApi } from '../hrApi';

interface HrDashboardViewProps {
  currentUser: AdminUser;
  hrData: HrmsStoreSnapshot;
  notifications: AdminNotification[];
  onRefreshHr: () => Promise<void>;
  onNavigateTab: (tab: any) => void;
  onApprovePortalAccess: (idOrEmail: string) => void;
  onRejectPortalAccess: (idOrEmail: string) => void;
}

const formatInr = (val: number) => `₹${Math.round(val).toLocaleString('en-IN')}`;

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
  const [workMode, setWorkMode] = useState<'Mumbai Studio HQ' | 'On-Set Shoot' | 'Remote WFH'>('Mumbai Studio HQ');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Quick Post / Announcement / Kudos state
  const [postType, setPostType] = useState<'announcement' | 'kudos'>('announcement');
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [kudosTarget, setKudosTarget] = useState(hrData.employees[0]?.fullName || '');
  const [kudosBadge, setKudosBadge] = useState('Cinema Excellence');
  const [isPosting, setIsPosting] = useState(false);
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
    const adminEmp =
      hrData.employees.find((e) => e.email.toLowerCase() === currentUser.email.toLowerCase()) ||
      hrData.employees[0];

    if (!clockedIn) {
      setClockedIn(true);
      setClockInTime(nowTime);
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
      showToast(`Clocked in at ${nowTime} (${workMode})`);
    } else {
      setClockedIn(false);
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

  // KPI Metrics
  const activeEmployees = hrData.employees.filter((e) => e.status !== 'Separated');
  const todayStr = new Date().toISOString().split('T')[0];
  const todayAttendance = hrData.attendance.filter((a) => a.date === todayStr);
  const presentCount = todayAttendance.filter((a) =>
    ['Present', 'On-Set', 'WFH', 'Late', 'Regularized'].includes(a.status)
  ).length;
  const pendingLeaves = hrData.leaves.filter((l) => l.status === 'Pending');
  const pendingRegs = hrData.attendance.filter((a) => a.regularizationRequest?.status === 'Pending');
  const pendingExpenses = hrData.expenses.filter((e) => e.status === 'Pending');
  const pendingPortalReqs = notifications.filter((n) => n.type === 'access_request' && n.status === 'pending');
  const totalInboxPending =
    pendingLeaves.length + pendingRegs.length + pendingExpenses.length + pendingPortalReqs.length;
  const openReqs = hrData.jobs.filter((j) => j.status === 'Open').length;
  const latestRun = hrData.payrollRuns[0];

  // Department Breakdown
  const deptCounts: Record<string, number> = {};
  activeEmployees.forEach((e) => {
    deptCounts[e.department] = (deptCounts[e.department] || 0) + 1;
  });

  // Greeting
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim() || !postContent.trim()) return;
    setIsPosting(true);
    await hrApi.createAnnouncement({
      type: postType,
      title: postTitle.trim(),
      content: postContent.trim(),
      authorName: currentUser.name,
      authorRole: currentUser.role === 'superadmin' ? 'Super Admin' : 'HR Admin',
      targetEmployeeName: postType === 'kudos' ? kudosTarget : '',
      badge: postType === 'kudos' ? kudosBadge : 'Studio Update',
      pinned: postType === 'announcement',
    });
    await onRefreshHr();
    setPostTitle('');
    setPostContent('');
    setIsPosting(false);
    showToast(postType === 'kudos' ? `Sent Kudos to ${kudosTarget}!` : 'Announcement published to Company Wall!');
  };

  const handlePostInteract = async (post: HrAnnouncement, action: 'like' | 'vote', optionId?: string) => {
    await hrApi.interactAnnouncement(post.id, action, optionId);
    await onRefreshHr();
  };

  return (
    <div className="adm-view-container">
      {/* Header + Web Clock-In Bar */}
      <div className="adm-view-header" style={{ alignItems: 'center', marginBottom: '24px' }}>
        <div className="adm-view-title">
          <h1>
            {greeting}, {currentUser.name?.split(' ')[0] || 'Admin'}
          </h1>
          <p>
            HROne Workforce & Studio Control Center •{' '}
            {new Date().toLocaleDateString('en-IN', {
              weekday: 'long',
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </p>
        </div>

        {/* Live Web Clock-In Widget (Signature HROne Feature) */}
        <div className="hr-clock-widget">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--adm-text-muted)' }}>
              {clockedIn ? `On Duty (${clockInTime})` : 'Web Attendance'}
            </span>
            <select
              className="adm-select"
              style={{ padding: '4px 10px', fontSize: '12px', minWidth: '150px' }}
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value as any)}
              disabled={clockedIn}
            >
              <option value="Mumbai Studio HQ">Mumbai Studio HQ</option>
              <option value="On-Set Shoot">On-Set Outdoor Shoot</option>
              <option value="Remote WFH">Remote / WFH</option>
            </select>
          </div>

          <div style={{ textAlign: 'right', minWidth: '76px' }}>
            <div style={{ fontFamily: 'monospace', fontSize: '16px', fontWeight: 700, color: clockedIn ? '#10b981' : 'var(--adm-text)' }}>
              {clockedIn ? formatTimer(elapsedSeconds) : '00:00:00'}
            </div>
            <div style={{ fontSize: '10.5px', color: 'var(--adm-text-subtle)' }}>
              {clockedIn ? 'Active Shift' : 'Not Punched'}
            </div>
          </div>

          <button
            className={`adm-btn ${clockedIn ? 'adm-btn-outline-danger' : 'adm-btn-primary'}`}
            onClick={handleClockToggle}
          >
            {clockedIn ? 'Clock Out' : 'Clock In Now'}
          </button>
        </div>
      </div>

      {toastMsg && (
        <div className="hr-toast-banner">
          <span>✓ {toastMsg}</span>
        </div>
      )}

      {/* Executive KPI Strip */}
      <div className="adm-kpi-grid" style={{ marginBottom: '24px' }}>
        <div className="adm-kpi-card" onClick={() => onNavigateTab('workforce')} style={{ cursor: 'pointer' }}>
          <div className="adm-kpi-glow" />
          <div className="adm-kpi-label">
            <span>Total Workforce</span>
            <span className="hr-kpi-pill blue">Active</span>
          </div>
          <div className="adm-kpi-value">{activeEmployees.length}</div>
          <div className="adm-kpi-delta">
            <span>
              {activeEmployees.filter((e) => e.status === 'Probation').length} on Probation •{' '}
              {activeEmployees.filter((e) => e.status === 'Notice Period').length} Notice
            </span>
          </div>
        </div>

        <div className="adm-kpi-card" onClick={() => onNavigateTab('attendance')} style={{ cursor: 'pointer' }}>
          <div className="adm-kpi-glow" style={{ background: 'linear-gradient(90deg, #10b981, #055dff)' }} />
          <div className="adm-kpi-label">
            <span>Present / On-Set Today</span>
            <span className="hr-kpi-pill green">Live</span>
          </div>
          <div className="adm-kpi-value">
            {presentCount} <span style={{ fontSize: '15px', color: 'var(--adm-text-muted)', fontWeight: 500 }}>/ {activeEmployees.length}</span>
          </div>
          <div className="adm-kpi-delta">
            <span>{Math.round((presentCount / Math.max(1, activeEmployees.length)) * 100)}% Attendance Rate</span>
          </div>
        </div>

        <div className="adm-kpi-card">
          <div className="adm-kpi-glow" style={{ background: 'linear-gradient(90deg, #f59e0b, #ef4444)' }} />
          <div className="adm-kpi-label">
            <span>Pending Inbox Approvals</span>
            <span className="hr-kpi-pill amber">Action</span>
          </div>
          <div className="adm-kpi-value">{totalInboxPending}</div>
          <div className="adm-kpi-delta" style={{ color: '#f59e0b' }}>
            <span>
              {pendingLeaves.length} Leaves • {pendingRegs.length} Reg • {pendingExpenses.length} Claims
            </span>
          </div>
        </div>

        <div className="adm-kpi-card" onClick={() => onNavigateTab('payroll')} style={{ cursor: 'pointer' }}>
          <div className="adm-kpi-glow" style={{ background: 'linear-gradient(90deg, #a855f7, #ff5121)' }} />
          <div className="adm-kpi-label">
            <span>Last Monthly Payroll</span>
            <span className="hr-kpi-pill green">{latestRun?.status || 'Paid'}</span>
          </div>
          <div className="adm-kpi-value">{latestRun ? formatInr(latestRun.totalNetPay) : '₹0'}</div>
          <div className="adm-kpi-delta">
            <span>
              {latestRun?.label || 'No Cycle'} • {latestRun?.employeeCount || 0} Payslips
            </span>
          </div>
        </div>

        <div className="adm-kpi-card" onClick={() => onNavigateTab('performance')} style={{ cursor: 'pointer' }}>
          <div className="adm-kpi-glow" style={{ background: 'linear-gradient(90deg, #06b6d4, #055dff)' }} />
          <div className="adm-kpi-label">
            <span>Hiring Requisitions</span>
            <span className="hr-kpi-pill blue">ATS</span>
          </div>
          <div className="adm-kpi-value">{openReqs} Open</div>
          <div className="adm-kpi-delta">
            <span>{hrData.candidates.length} Active Candidates in Pipeline</span>
          </div>
        </div>
      </div>

      {/* Main 2-Column HROne Workspace Grid */}
      <div className="hr-dashboard-grid">
        {/* LEFT COLUMN: Unified Action Inbox + Engagement Social Wall */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* HROne Unified Action Inbox */}
          <div className="adm-card" style={{ marginBottom: 0 }}>
            <div className="adm-card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h3>Workforce Action Inbox</h3>
                <span className="adm-badge adm-badge-sent">{totalInboxPending} Pending</span>
              </div>
              <span style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>Approve or decline in 1 click</span>
            </div>

            <div style={{ padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {totalInboxPending === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px', color: 'var(--adm-text-muted)' }}>
                  <div style={{ fontSize: '22px', marginBottom: '6px' }}>✓</div>
                  <div style={{ fontWeight: 600, color: 'var(--adm-text)' }}>All caught up!</div>
                  <div style={{ fontSize: '12.5px' }}>No pending leave, regularization, or expense approvals right now.</div>
                </div>
              ) : (
                <>
                  {/* Portal Access Requests */}
                  {pendingPortalReqs.map((req) => (
                    <div key={req.id} className="hr-inbox-row">
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span className="hr-kpi-pill amber">Admin Access</span>
                          <strong style={{ fontSize: '13.5px' }}>{req.name || req.email}</strong>
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)', marginTop: '4px' }}>
                          Requesting Admin Portal clearance ({req.email})
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          className="adm-btn-approve"
                          style={{ padding: '6px 12px' }}
                          onClick={() => onApprovePortalAccess(req.id || req.email)}
                        >
                          Approve
                        </button>
                        <button
                          className="adm-btn-reject"
                          style={{ padding: '6px 12px' }}
                          onClick={() => onRejectPortalAccess(req.id || req.email)}
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}

                  {/* Leave Requests */}
                  {pendingLeaves.map((lv) => (
                    <div key={lv.id} className="hr-inbox-row">
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span className="hr-kpi-pill blue">Leave • {lv.days}d</span>
                          <strong style={{ fontSize: '13.5px' }}>{lv.employeeName}</strong>
                          <span style={{ fontSize: '12px', color: 'var(--adm-text-subtle)' }}>({lv.leaveType})</span>
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)', marginTop: '4px' }}>
                          {lv.fromDate} → {lv.toDate} • "{lv.reason}"
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          className="adm-btn-approve"
                          style={{ padding: '6px 12px' }}
                          onClick={async () => {
                            await hrApi.decideLeave(lv.id, 'Approved', 'Approved via Inbox');
                            await onRefreshHr();
                            showToast(`Approved ${lv.days}d ${lv.leaveType} for ${lv.employeeName}`);
                          }}
                        >
                          ✓ Approve
                        </button>
                        <button
                          className="adm-btn-reject"
                          style={{ padding: '6px 12px' }}
                          onClick={async () => {
                            await hrApi.decideLeave(lv.id, 'Rejected', 'Declined via Inbox');
                            await onRefreshHr();
                            showToast(`Rejected leave request from ${lv.employeeName}`);
                          }}
                        >
                          ✕ Reject
                        </button>
                      </div>
                    </div>
                  ))}

                  {/* Attendance Regularizations */}
                  {pendingRegs.map((att) => (
                    <div key={att.id} className="hr-inbox-row">
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span className="hr-kpi-pill amber">Regularization</span>
                          <strong style={{ fontSize: '13.5px' }}>{att.employeeName}</strong>
                          <span style={{ fontSize: '12px', color: 'var(--adm-text-subtle)' }}>{att.date}</span>
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)', marginTop: '4px' }}>
                          Req: {att.regularizationRequest?.requestedClockIn} - {att.regularizationRequest?.requestedClockOut} • "{att.regularizationRequest?.reason}"
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          className="adm-btn-approve"
                          style={{ padding: '6px 12px' }}
                          onClick={async () => {
                            await hrApi.decideRegularization(att.id, 'Approved');
                            await onRefreshHr();
                            showToast(`Regularized attendance for ${att.employeeName}`);
                          }}
                        >
                          ✓ Regularize
                        </button>
                        <button
                          className="adm-btn-reject"
                          style={{ padding: '6px 12px' }}
                          onClick={async () => {
                            await hrApi.decideRegularization(att.id, 'Rejected');
                            await onRefreshHr();
                            showToast(`Declined regularization for ${att.employeeName}`);
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}

                  {/* Pending Expense Claims */}
                  {pendingExpenses.map((exp) => (
                    <div key={exp.id} className="hr-inbox-row">
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span className="hr-kpi-pill green">Expense {formatInr(exp.amount)}</span>
                          <strong style={{ fontSize: '13.5px' }}>{exp.employeeName}</strong>
                          <span style={{ fontSize: '12px', color: 'var(--adm-text-subtle)' }}>{exp.category}</span>
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)', marginTop: '4px' }}>
                          {exp.title} (Ref: {exp.receiptRef})
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          className="adm-btn-approve"
                          style={{ padding: '6px 12px' }}
                          onClick={async () => {
                            await hrApi.decideExpense(exp.id, 'Approved', 'Approved for Payroll settlement');
                            await onRefreshHr();
                            showToast(`Approved ${formatInr(exp.amount)} expense claim`);
                          }}
                        >
                          ✓ Approve
                        </button>
                        <button
                          className="adm-btn-reject"
                          style={{ padding: '6px 12px' }}
                          onClick={async () => {
                            await hrApi.decideExpense(exp.id, 'Rejected', 'Receipt mismatch');
                            await onRefreshHr();
                            showToast(`Rejected expense claim`);
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>

          {/* HROne Engagement Social Wall & Kudos Composer */}
          <div className="adm-card" style={{ marginBottom: 0 }}>
            <div className="adm-card-header">
              <h3>Studio Pulse, Announcements & Kudos Wall</h3>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  className={`adm-btn ${postType === 'announcement' ? 'adm-btn-primary' : 'adm-btn-secondary'}`}
                  style={{ padding: '5px 12px', fontSize: '12px' }}
                  onClick={() => setPostType('announcement')}
                >
                  Announcement
                </button>
                <button
                  type="button"
                  className={`adm-btn ${postType === 'kudos' ? 'adm-btn-primary' : 'adm-btn-secondary'}`}
                  style={{ padding: '5px 12px', fontSize: '12px' }}
                  onClick={() => setPostType('kudos')}
                >
                  Give Kudos
                </button>
              </div>
            </div>

            <div style={{ padding: '20px 22px' }}>
              <form onSubmit={handlePublishPost} style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
                {postType === 'kudos' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <select
                      className="adm-select"
                      value={kudosTarget}
                      onChange={(e) => setKudosTarget(e.target.value)}
                    >
                      {hrData.employees.map((e) => (
                        <option key={e.id} value={e.fullName}>
                          Recognize: {e.fullName}
                        </option>
                      ))}
                    </select>
                    <select
                      className="adm-select"
                      value={kudosBadge}
                      onChange={(e) => setKudosBadge(e.target.value)}
                    >
                      <option value="Cinema Excellence">Badge: Cinema Excellence</option>
                      <option value="Zero-Defect Delivery">Badge: Zero-Defect Delivery</option>
                      <option value="Team Rockstar">Badge: Team Rockstar</option>
                      <option value="Ownership & Grit">Badge: Ownership & Grit</option>
                    </select>
                  </div>
                )}

                <input
                  type="text"
                  className="adm-input"
                  placeholder={postType === 'kudos' ? 'Headline (e.g. Incredible Shoot Execution!)' : 'Announcement Title...'}
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  required
                />
                <textarea
                  rows={2}
                  className="adm-textarea"
                  placeholder="Share updates, shoot schedules, or team appreciation..."
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  required
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="adm-btn adm-btn-primary" disabled={isPosting}>
                    {isPosting ? 'Posting...' : postType === 'kudos' ? 'Send Kudos Badge' : 'Publish Announcement'}
                  </button>
                </div>
              </form>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {hrData.announcements.map((post) => (
                  <div key={post.id} className="hr-feed-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span
                            className={`hr-kpi-pill ${
                              post.type === 'kudos' ? 'amber' : post.type === 'poll' ? 'blue' : 'green'
                            }`}
                          >
                            {post.badge || post.type}
                          </span>
                          <strong style={{ fontSize: '14px', color: 'var(--adm-text)' }}>{post.title}</strong>
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--adm-text-subtle)', marginTop: '4px' }}>
                          By {post.authorName} ({post.authorRole})
                          {post.targetEmployeeName ? ` • To ${post.targetEmployeeName}` : ''}
                        </div>
                      </div>

                      <button
                        type="button"
                        className="adm-btn adm-btn-secondary"
                        style={{ padding: '4px 10px', fontSize: '12px' }}
                        onClick={() => handlePostInteract(post, 'like')}
                      >
                        ♥ {post.likes}
                      </button>
                    </div>

                    <p style={{ margin: '10px 0 0', fontSize: '13px', color: 'var(--adm-text-muted)', lineHeight: 1.5 }}>
                      {post.content}
                    </p>

                    {post.type === 'poll' && post.pollOptions?.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
                        {(() => {
                          const totalVotes = post.pollOptions.reduce((acc, o) => acc + o.votes, 0) || 1;
                          return post.pollOptions.map((opt) => {
                            const pct = Math.round((opt.votes / totalVotes) * 100);
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => handlePostInteract(post, 'vote', opt.id)}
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
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Department Breakdown + Celebrations + Quick Shortcuts */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Quick Employer Actions */}
          <div className="adm-card" style={{ marginBottom: 0 }}>
            <div className="adm-card-header">
              <h3>Quick HROne Shortcuts</h3>
            </div>
            <div style={{ padding: '16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <button className="adm-btn adm-btn-secondary" style={{ justifyContent: 'center' }} onClick={() => onNavigateTab('workforce')}>
                + Add Employee
              </button>
              <button className="adm-btn adm-btn-secondary" style={{ justifyContent: 'center' }} onClick={() => onNavigateTab('payroll')}>
                Run Payroll
              </button>
              <button className="adm-btn adm-btn-secondary" style={{ justifyContent: 'center' }} onClick={() => onNavigateTab('leaves')}>
                Leave Ledger
              </button>
              <button className="adm-btn adm-btn-secondary" style={{ justifyContent: 'center' }} onClick={() => onNavigateTab('performance')}>
                Hire Candidates
              </button>
              <button className="adm-btn adm-btn-secondary" style={{ justifyContent: 'center' }} onClick={() => onNavigateTab('assets')}>
                Assign Gear
              </button>
              <button className="adm-btn adm-btn-secondary" style={{ justifyContent: 'center' }} onClick={() => onNavigateTab('meetings')}>
                Schedule 1:1
              </button>
            </div>
          </div>

          {/* Department Headcount */}
          <div className="adm-card" style={{ marginBottom: 0 }}>
            <div className="adm-card-header">
              <h3>Department Headcount</h3>
              <span style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>{activeEmployees.length} Total</span>
            </div>
            <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {Object.entries(deptCounts).map(([dept, count]) => {
                const pct = Math.round((count / Math.max(1, activeEmployees.length)) * 100);
                return (
                  <div key={dept} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px' }}>
                      <span style={{ fontWeight: 600 }}>{dept}</span>
                      <span style={{ color: 'var(--adm-text-muted)' }}>
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="hr-progress-track">
                      <div className="hr-progress-bar" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Celebrations & Milestones (HROne signature card) */}
          <div className="adm-card" style={{ marginBottom: 0 }}>
            <div className="adm-card-header">
              <h3>Celebrations & Milestones</h3>
              <span style={{ fontSize: '11px', color: '#ff5121', fontWeight: 700 }}>This Month</span>
            </div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {hrData.employees.slice(0, 3).map((emp, idx) => (
                <div
                  key={emp.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '10px',
                    borderRadius: '10px',
                    background: 'var(--adm-surface-light)',
                    border: '1px solid var(--adm-border)',
                  }}
                >
                  <div
                    className="hr-avatar-circle"
                    style={{ background: emp.avatarColor, width: '36px', height: '36px', fontSize: '13px' }}
                  >
                    {emp.firstName[0]}
                    {emp.lastName?.[0] || ''}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '13px', fontWeight: 600 }}>{emp.fullName}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>
                      {idx === 0
                        ? `🎂 Birthday Today (${emp.dob.slice(5)})`
                        : idx === 1
                        ? `🎉 Work Anniversary (${emp.dateOfJoining.slice(0, 4)})`
                        : `🚀 Probation Milestone Check`}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Holidays */}
          <div className="adm-card" style={{ marginBottom: 0 }}>
            <div className="adm-card-header">
              <h3>Upcoming Studio Holidays</h3>
              <button
                type="button"
                onClick={() => onNavigateTab('leaves')}
                style={{ background: 'none', border: 'none', color: 'var(--adm-primary)', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
              >
                View All →
              </button>
            </div>
            <div style={{ padding: '14px 20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {hrData.holidays.slice(-3).map((hol) => (
                <div
                  key={hol.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '12.5px',
                    paddingBottom: '8px',
                    borderBottom: '1px solid var(--adm-border)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{hol.name}</div>
                    <div style={{ fontSize: '11px', color: 'var(--adm-text-muted)' }}>{hol.type}</div>
                  </div>
                  <span className="hr-kpi-pill blue">{hol.date}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
