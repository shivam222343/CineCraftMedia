import React, { useState, useEffect, useCallback } from 'react';
import type { AdminUser, PortalUserRecord } from '../types';
import type {
  HrEmployee,
  HrmsStoreSnapshot,
  EmployeeStatus,
  EmploymentType,
} from '../hrTypes';
import {
  apiGetPortalUsers,
  apiCreatePortalUser,
  apiUpdatePortalUserRole,
  apiDeletePortalUser,
  getAssetDisplayUrl,
} from '../api';
import { hrApi, buildSalaryBreakdown } from '../hrApi';
import { Trash2 } from 'lucide-react';
import { EmptyResultState } from './AdminVectors';

interface WorkforceViewProps {
  hrData: HrmsStoreSnapshot;
  isAdmin?: boolean;
  currentUser?: AdminUser | null;
  onRefreshHr: () => Promise<void>;
}

const DEPARTMENTS = [
  'Direction & Production',
  'Camera & Optics',
  'Post-Production & VFX',
  'Studio & Grip Operations',
  'People & Culture (HR)',
  'Finance & Accounts',
  'Leadership & Administration',
];

const formatInr = (val: number) => `₹${Math.round(val).toLocaleString('en-IN')}`;

export const WorkforceView: React.FC<WorkforceViewProps> = ({
  hrData,
  isAdmin = true,
  currentUser,
  onRefreshHr,
}) => {
  const [subTab, setSubTab] = useState<'directory' | 'org-chart' | 'onboarding' | 'separations' | 'roles'>('directory');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Admin Portal User & Role Management
  const [portalUsers, setPortalUsers] = useState<PortalUserRecord[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [newPortalUser, setNewPortalUser] = useState({
    name: '',
    email: '',
    role: 'member' as 'member' | 'admin',
    password: '',
  });
  const [savingUser, setSavingUser] = useState(false);

  const loadPortalUsers = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingUsers(true);
    const res = await apiGetPortalUsers();
    if (res.success) {
      setPortalUsers(res.users);
    }
    setLoadingUsers(false);
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      loadPortalUsers();
    }
  }, [isAdmin, loadPortalUsers]);

  // Selected Employee 360 Profile Modal
  const [selectedEmp, setSelectedEmp] = useState<HrEmployee | null>(null);
  const [profileTab, setProfileTab] = useState<'overview' | 'salary' | 'onboarding' | 'lifecycle'>('overview');
  const [promoteRole, setPromoteRole] = useState('');
  const [promoteCtc, setPromoteCtc] = useState(0);
  const [exitReason, setExitReason] = useState('');
  const [exitLastDay, setExitLastDay] = useState('');

  // Add Employee Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newEmp, setNewEmp] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    department: DEPARTMENTS[0],
    designation: '',
    workLocation: 'Mumbai Studio HQ',
    employmentType: 'Full-Time' as EmploymentType,
    status: 'Probation' as EmployeeStatus,
    dateOfJoining: new Date().toISOString().split('T')[0],
    reportingManagerId: hrData.employees[0]?.id || '',
    shiftId: hrData.shifts[0]?.id || 'shift-general',
    annualCtc: 1200000,
    bankName: 'HDFC Bank',
    accountNumber: '',
    ifsc: '',
    pan: '',
    portalRole: 'member' as 'member' | 'admin',
    portalPassword: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1800);
  };

  // Merge portal users with any employee emails if backend portal-users list hasn't returned them yet
  const mergedPortalUsers: PortalUserRecord[] = React.useMemo(() => {
    const byEmail = new Map<string, PortalUserRecord>();
    for (const pu of portalUsers) {
      if (pu?.email) byEmail.set(pu.email.toLowerCase(), pu);
    }
    for (const emp of hrData.employees) {
      const clean = (emp.email || '').toLowerCase().trim();
      if (!clean || byEmail.has(clean)) continue;
      byEmail.set(clean, {
        id: emp.id,
        email: clean,
        name: emp.fullName,
        role: emp.portalRole || 'member',
        isActive: emp.portalActive !== false && emp.status !== 'Separated',
        passwordSet: Boolean(emp.passwordSet),
        isOwner: Boolean(emp.isOwner),
        avatar: emp.avatarUrl || '',
        employeeCode: emp.employeeCode,
        department: emp.department,
        designation: emp.designation,
      });
    }
    return Array.from(byEmail.values()).sort((a, b) => {
      if (a.role !== b.role) return a.role === 'admin' ? -1 : 1;
      if (Boolean(a.isOwner) !== Boolean(b.isOwner)) return a.isOwner ? -1 : 1;
      return (a.name || a.email).localeCompare(b.name || b.email);
    });
  }, [portalUsers, hrData.employees]);

  const handleRoleChangeByEmail = async (email: string, nextRole: 'member' | 'admin') => {
    const res = await apiUpdatePortalUserRole({ email, role: nextRole });
    if (res.success) {
      await Promise.all([loadPortalUsers(), onRefreshHr()]);
      if (selectedEmp && selectedEmp.email.toLowerCase() === email.toLowerCase()) {
        setSelectedEmp((prev) => (prev ? { ...prev, portalRole: nextRole } : prev));
      }
      notify(`Updated ${email} portal role to ${nextRole === 'admin' ? 'Admin' : 'Member'}`);
    } else {
      notify(res.message || 'Could not update role');
    }
  };

  const handleTogglePortalActive = async (email: string, currentActive: boolean) => {
    const res = await apiUpdatePortalUserRole({ email, isActive: !currentActive });
    if (res.success) {
      await Promise.all([loadPortalUsers(), onRefreshHr()]);
      notify(currentActive ? `Suspended ${email}` : `Reactivated ${email}`);
    } else {
      notify(res.message || 'Action failed');
    }
  };

  // Delete User Account Confirmation State (Admin Only)
  const [deleteTarget, setDeleteTarget] = useState<{
    email: string;
    name: string;
    role: string;
    employeeId?: string;
  } | null>(null);
  const [isDeletingUser, setIsDeletingUser] = useState(false);

  const canDeleteTarget = (email: string, isOwnerFlag?: boolean) => {
    if (!isAdmin || isOwnerFlag) return false;
    const cleanTarget = (email || '').toLowerCase().trim();
    const cleanSelf = (currentUser?.email || '').toLowerCase().trim();
    return Boolean(cleanTarget && cleanTarget !== cleanSelf);
  };

  useEffect(() => {
    if (!deleteTarget || isDeletingUser) return;
    const handleKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setDeleteTarget(null);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [deleteTarget, isDeletingUser]);

  const handleConfirmDeleteUser = async () => {
    if (!isAdmin || !deleteTarget) return;
    setIsDeletingUser(true);
    const res = await apiDeletePortalUser(deleteTarget.email);
    setIsDeletingUser(false);
    if (res.success) {
      const deletedEmail = deleteTarget.email;
      const deletedName = deleteTarget.name;
      hrApi.removeEmployeeLocalByEmail(deletedEmail);
      if (selectedEmp && selectedEmp.email.toLowerCase() === deletedEmail.toLowerCase()) {
        setSelectedEmp(null);
      }
      setDeleteTarget(null);
      await Promise.all([loadPortalUsers(), onRefreshHr()]);
      notify(`Deleted account ${deletedName} (${deletedEmail})`);
    } else {
      notify(res.message || 'Could not delete user account');
    }
  };

  const filteredEmployees = hrData.employees.filter((e) => {
    const q = searchQuery.toLowerCase();
    const matchSearch =
      !q ||
      e.fullName.toLowerCase().includes(q) ||
      e.employeeCode.toLowerCase().includes(q) ||
      e.email.toLowerCase().includes(q) ||
      e.designation.toLowerCase().includes(q);
    const matchDept = deptFilter === 'All' || e.department === deptFilter;
    const matchStatus = statusFilter === 'All' || e.status === statusFilter;
    return matchSearch && matchDept && matchStatus;
  });

  const handleOpenProfile = (emp: HrEmployee) => {
    setSelectedEmp(emp);
    setProfileTab('overview');
    setPromoteRole(emp.designation);
    setPromoteCtc(emp.salaryStructure?.annualCtc || 0);
    setExitReason(emp.separation?.reason || '');
    setExitLastDay(emp.separation?.lastWorkingDay || '');
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmp.firstName || !newEmp.email || !newEmp.designation) return;
    setIsSubmitting(true);
    const mgr = hrData.employees.find((m) => m.id === newEmp.reportingManagerId);
    const shift = hrData.shifts.find((s) => s.id === newEmp.shiftId);

    await hrApi.createEmployee({
      firstName: newEmp.firstName,
      lastName: newEmp.lastName,
      email: newEmp.email,
      phone: newEmp.phone,
      department: newEmp.department,
      designation: newEmp.designation,
      workLocation: newEmp.workLocation,
      employmentType: newEmp.employmentType,
      status: newEmp.status,
      dateOfJoining: newEmp.dateOfJoining,
      reportingManagerId: newEmp.reportingManagerId,
      reportingManagerName: mgr?.fullName || 'Board of Directors',
      shiftId: newEmp.shiftId,
      shiftName: shift?.name || 'Studio General Shift',
      annualCtc: Number(newEmp.annualCtc),
      portalRole: newEmp.portalRole,
      portalPassword: newEmp.portalPassword.trim() || undefined,
      bankDetails: {
        bankName: newEmp.bankName,
        accountNumber: newEmp.accountNumber,
        ifsc: newEmp.ifsc,
        pan: newEmp.pan,
        uan: `101${Math.floor(100000000 + Math.random() * 899999999)}`,
      },
    });
    await Promise.all([onRefreshHr(), loadPortalUsers()]);
    setIsSubmitting(false);
    setShowAddModal(false);
    setNewEmp({
      ...newEmp,
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      designation: '',
      portalRole: 'member',
      portalPassword: '',
    });
    notify(`Onboarded ${newEmp.firstName} with ${newEmp.portalRole === 'admin' ? 'Admin' : 'Member'} portal access!`);
  };

  const handleExportCsv = () => {
    const header = isAdmin
      ? ['Code', 'Name', 'Email', 'Department', 'Designation', 'Location', 'Status', 'Annual CTC']
      : ['Code', 'Name', 'Email', 'Department', 'Designation', 'Location', 'Status'];
    const rows = filteredEmployees.map((e) =>
      isAdmin
        ? [
            e.employeeCode,
            `"${e.fullName}"`,
            e.email,
            `"${e.department}"`,
            `"${e.designation}"`,
            `"${e.workLocation}"`,
            e.status,
            e.salaryStructure?.annualCtc || 0,
          ]
        : [
            e.employeeCode,
            `"${e.fullName}"`,
            e.email,
            `"${e.department}"`,
            `"${e.designation}"`,
            `"${e.workLocation}"`,
            e.status,
          ]
    );
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cinecraft_workforce_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Exported workforce directory CSV');
  };

  const getStatusClass = (st: EmployeeStatus) => {
    if (st === 'Active') return 'green';
    if (st === 'Probation') return 'blue';
    if (st === 'Notice Period') return 'amber';
    if (st === 'Separated') return 'red';
    return 'blue';
  };

  const previewSalary = buildSalaryBreakdown(newEmp.annualCtc);

  // Org tree roots (top managers with no reportingManagerId or invalid parent)
  const employeeIds = new Set(hrData.employees.map((e) => e.id));
  const orgRoots = hrData.employees.filter((e) => !e.reportingManagerId || !employeeIds.has(e.reportingManagerId));

  const renderOrgBranch = (manager: HrEmployee, depth = 0): React.ReactNode => {
    const reports = hrData.employees.filter((e) => e.reportingManagerId === manager.id);
    return (
      <div key={manager.id} style={{ marginLeft: depth > 0 ? '28px' : '0', marginTop: '12px' }}>
        <div
          className="hr-org-node"
          onClick={() => handleOpenProfile(manager)}
          style={{ borderLeft: `3px solid ${manager.avatarColor}` }}
        >
          <div className="hr-avatar-circle" style={{ background: manager.avatarColor, width: '36px', height: '36px', fontSize: '13px' }}>
            {manager.firstName[0]}
            {manager.lastName?.[0] || ''}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: '13.5px' }}>
              {manager.fullName}{' '}
              <span style={{ fontSize: '11px', color: 'var(--adm-text-subtle)', fontWeight: 500 }}>({manager.employeeCode})</span>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
              {manager.designation} • {manager.department}
            </div>
          </div>
          <span className={`hr-kpi-pill ${getStatusClass(manager.status)}`}>
            {reports.length} Report{reports.length === 1 ? '' : 's'}
          </span>
        </div>
        {reports.length > 0 && (
          <div style={{ borderLeft: '1px dashed var(--adm-border)', paddingLeft: '4px', marginLeft: '18px' }}>
            {reports.map((r) => renderOrgBranch(r, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="adm-view-container">
      {/* Header */}
      <div className="adm-view-header">
        <div className="adm-view-title">
          <h1>{isAdmin ? 'Workforce, Directory & Access Roles' : 'Team Directory & Org Chart'}</h1>
          <p>
            {isAdmin
              ? 'HROne One Directory — manage employee lifecycles, compensation, reporting hierarchy & portal member/admin roles.'
              : 'Browse CineCraft studio crew members, reporting hierarchy, and team contacts.'}
          </p>
        </div>
        <div className="adm-topbar-actions">
          <button className="adm-btn adm-btn-secondary" onClick={handleExportCsv}>
            ⬇ Export CSV
          </button>
          {isAdmin && (
            <button className="adm-btn adm-btn-primary" onClick={() => setShowAddModal(true)}>
              + Add / Onboard Employee
            </button>
          )}
        </div>
      </div>

      {toast && <div className="hr-toast-banner">✓ {toast}</div>}

      {/* Subtabs */}
      <div className="adm-tabs">
        <button className={`adm-tab-btn ${subTab === 'directory' ? 'active' : ''}`} onClick={() => setSubTab('directory')}>
          One Directory ({hrData.employees.length})
        </button>
        <button className={`adm-tab-btn ${subTab === 'org-chart' ? 'active' : ''}`} onClick={() => setSubTab('org-chart')}>
          Org Chart & Reporting Tree
        </button>
        {isAdmin && (
          <>
            <button className={`adm-tab-btn ${subTab === 'onboarding' ? 'active' : ''}`} onClick={() => setSubTab('onboarding')}>
              Onboarding & Probation ({hrData.employees.filter((e) => e.status === 'Probation').length})
            </button>
            <button className={`adm-tab-btn ${subTab === 'separations' ? 'active' : ''}`} onClick={() => setSubTab('separations')}>
              Separations & Exit ({hrData.employees.filter((e) => e.status === 'Notice Period' || e.status === 'Separated').length})
            </button>
            <button
              className={`adm-tab-btn ${subTab === 'roles' ? 'active' : ''}`}
              onClick={() => {
                setSubTab('roles');
                loadPortalUsers();
              }}
            >
              Portal Users & Roles ({mergedPortalUsers.length})
            </button>
          </>
        )}
      </div>

      {/* TAB 1: ONE DIRECTORY */}
      {subTab === 'directory' && (
        <>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '20px', alignItems: 'center' }}>
            <input
              type="text"
              className="adm-input"
              placeholder="Search by employee ID, name, email, role..."
              style={{ flex: 2, minWidth: '240px' }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <select
              className="adm-select"
              style={{ flex: 1, minWidth: '180px' }}
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
            >
              <option value="All">All Departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              className="adm-select"
              style={{ flex: 1, minWidth: '150px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Probation">Probation</option>
              <option value="Notice Period">Notice Period</option>
              <option value="Separated">Separated</option>
            </select>

            <div style={{ display: 'flex', gap: '4px' }}>
              <button
                className={`adm-btn ${viewMode === 'table' ? 'adm-btn-primary' : 'adm-btn-secondary'}`}
                style={{ padding: '8px 12px' }}
                onClick={() => setViewMode('table')}
              >
                Table
              </button>
              <button
                className={`adm-btn ${viewMode === 'grid' ? 'adm-btn-primary' : 'adm-btn-secondary'}`}
                style={{ padding: '8px 12px' }}
                onClick={() => setViewMode('grid')}
              >
                Cards
              </button>
            </div>
          </div>

          {filteredEmployees.length === 0 ? (
            <div className="adm-card" style={{ padding: '24px' }}>
              <EmptyResultState
                title="No crew members found"
                subtitle="Try adjusting your search query, department, or status filters."
              />
            </div>
          ) : viewMode === 'table' ? (
            <div className="adm-card">
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Employee / User</th>
                      <th>Role & Department</th>
                      <th>Manager & Location</th>
                      <th>Type & Joined</th>
                      {isAdmin && <th>Portal Access & Role</th>}
                      {isAdmin && <th>Annual CTC</th>}
                      <th>Status</th>
                      <th>Profile 360°</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEmployees.map((emp) => {
                      const canViewSalary =
                        isAdmin ||
                        (currentUser?.email && emp.email.toLowerCase() === currentUser.email.toLowerCase());
                      const effectiveRole = emp.portalRole || 'member';
                      const effectiveActive = emp.portalActive !== false && emp.status !== 'Separated';
                      return (
                        <tr key={emp.id}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div className="hr-avatar-circle" style={{ background: emp.avatarColor, overflow: 'hidden' }}>
                                {emp.avatarUrl ? (
                                  <img src={getAssetDisplayUrl(emp.avatarUrl)} alt={emp.fullName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                  <>
                                    {emp.firstName[0]}
                                    {emp.lastName?.[0] || ''}
                                  </>
                                )}
                              </div>
                              <div>
                                <div style={{ fontWeight: 700, fontSize: '13.5px' }}>{emp.fullName}</div>
                                <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>
                                  {emp.employeeCode} • {emp.email}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{emp.designation}</div>
                            <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>{emp.department}</div>
                          </td>
                          <td>
                            <div>{emp.reportingManagerName}</div>
                            <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>{emp.workLocation}</div>
                          </td>
                          <td>
                            <div>{emp.employmentType}</div>
                            <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>{emp.dateOfJoining}</div>
                          </td>
                          {isAdmin && (
                            <td>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', alignItems: 'flex-start' }}>
                                <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                                  <select
                                    className="adm-select"
                                    style={{ padding: '4px 8px', fontSize: '12px', width: '108px' }}
                                    value={effectiveRole}
                                    onChange={(ev) =>
                                      handleRoleChangeByEmail(emp.email, ev.target.value as 'member' | 'admin')
                                    }
                                  >
                                    <option value="member">Member</option>
                                    <option value="admin">Admin</option>
                                  </select>
                                  {!effectiveActive && (
                                    <span className="hr-kpi-pill red" style={{ fontSize: '10px' }}>Suspended</span>
                                  )}
                                </div>
                              </div>
                            </td>
                          )}
                          {isAdmin && (
                            <td style={{ fontWeight: 700 }}>
                              {canViewSalary && emp.salaryStructure && emp.salaryStructure.annualCtc > 0
                                ? formatInr(emp.salaryStructure.annualCtc)
                                : '—'}
                            </td>
                          )}
                          <td>
                            <span className={`hr-kpi-pill ${getStatusClass(emp.status)}`}>{emp.status}</span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                              <button
                                className="adm-btn adm-btn-secondary"
                                style={{ padding: '6px 12px', fontSize: '12px' }}
                                onClick={() => handleOpenProfile(emp)}
                              >
                                {isAdmin ? 'Manage 360°' : 'View Profile'}
                              </button>
                              {canDeleteTarget(emp.email, emp.isOwner) && (
                                <button
                                  type="button"
                                  className="adm-btn adm-btn-outline-danger"
                                  style={{ padding: '6px 9px', fontSize: '12px' }}
                                  title={`Delete user ${emp.fullName}`}
                                  aria-label={`Delete ${emp.fullName}`}
                                  onClick={() =>
                                    setDeleteTarget({
                                      email: emp.email,
                                      name: emp.fullName,
                                      role: effectiveRole === 'admin' ? 'Admin' : 'Member',
                                      employeeId: emp.id,
                                    })
                                  }
                                >
                                  <Trash2 size={14} strokeWidth={2} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '18px' }}>
              {filteredEmployees.map((emp) => (
                <div
                  key={emp.id}
                  className="adm-card"
                  style={{ padding: '20px', marginBottom: 0, cursor: 'pointer' }}
                  onClick={() => handleOpenProfile(emp)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                      <div className="hr-avatar-circle" style={{ background: emp.avatarColor, width: '44px', height: '44px', fontSize: '15px', overflow: 'hidden' }}>
                        {emp.avatarUrl ? (
                          <img src={getAssetDisplayUrl(emp.avatarUrl)} alt={emp.fullName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <>
                            {emp.firstName[0]}
                            {emp.lastName?.[0] || ''}
                          </>
                        )}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '14.5px' }}>{emp.fullName}</div>
                        <div style={{ fontSize: '11.5px', color: 'var(--adm-primary)', fontWeight: 600 }}>{emp.employeeCode}</div>
                      </div>
                    </div>
                    <span className={`hr-kpi-pill ${getStatusClass(emp.status)}`}>{emp.status}</span>
                  </div>
                  <div style={{ marginTop: '14px', fontSize: '13px', fontWeight: 600 }}>{emp.designation}</div>
                  <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                    {emp.department} • {emp.workLocation}
                  </div>
                  <div style={{ display: 'flex', gap: '6px', marginTop: '8px', flexWrap: 'wrap' }}>
                    <span className={`hr-kpi-pill ${emp.portalRole === 'admin' ? 'amber' : 'blue'}`}>
                      {emp.portalRole === 'admin' ? 'Portal Admin' : 'Portal Member'}
                    </span>
                    {emp.isOwner && <span className="hr-kpi-pill green">Owner</span>}
                  </div>
                  <div
                    style={{
                      marginTop: '14px',
                      paddingTop: '12px',
                      borderTop: '1px solid var(--adm-border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '12px',
                      color: 'var(--adm-text-muted)',
                    }}
                  >
                    <span>
                      {isAdmin && emp.salaryStructure && emp.salaryStructure.annualCtc > 0
                        ? `CTC: ${formatInr(emp.salaryStructure.annualCtc)}`
                        : `Shift: ${emp.shiftName}`}
                    </span>
                    <span style={{ color: 'var(--adm-primary)', fontWeight: 600 }}>Open Profile</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* TAB 2: ORG CHART */}
      {subTab === 'org-chart' && (
        <div className="adm-card" style={{ padding: '24px' }}>
          <div style={{ marginBottom: '16px' }}>
            <h3 style={{ margin: '0 0 4px' }}>Organization Hierarchy & Reporting Tree</h3>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--adm-text-muted)' }}>
              Click any team member node to open their 360° Profile, change reporting manager, or inspect direct reports.
            </p>
          </div>
          {orgRoots.map((root) => renderOrgBranch(root, 0))}
        </div>
      )}

      {/* TAB 3: ONBOARDING & PROBATION */}
      {subTab === 'onboarding' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '20px' }}>
          {hrData.employees
            .filter((e) => e.status === 'Probation' || e.onboardingChecklist.some((t) => !t.completed))
            .map((emp) => {
              const done = emp.onboardingChecklist.filter((c) => c.completed).length;
              const total = Math.max(1, emp.onboardingChecklist.length);
              const pct = Math.round((done / total) * 100);
              return (
                <div key={emp.id} className="adm-card" style={{ padding: '20px', marginBottom: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <div>
                      <strong style={{ fontSize: '15px' }}>{emp.fullName}</strong>
                      <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                        {emp.designation} • Joined {emp.dateOfJoining}
                      </div>
                    </div>
                    <span className="hr-kpi-pill blue">{pct}% Complete</span>
                  </div>

                  <div className="hr-progress-track" style={{ marginBottom: '14px' }}>
                    <div className="hr-progress-bar" style={{ width: `${pct}%` }} />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
                    {emp.onboardingChecklist.map((task) => (
                      <label
                        key={task.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          fontSize: '12.5px',
                          cursor: 'pointer',
                          padding: '6px 8px',
                          borderRadius: '6px',
                          background: 'var(--adm-surface-light)',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={task.completed}
                          onChange={async () => {
                            await hrApi.lifecycleAction(emp.id, 'toggle_checklist', { itemId: task.id });
                            await onRefreshHr();
                          }}
                        />
                        <span style={{ textDecoration: task.completed ? 'line-through' : 'none', opacity: task.completed ? 0.65 : 1 }}>
                          {task.label}
                        </span>
                      </label>
                    ))}
                  </div>

                  {emp.status === 'Probation' && (
                    <button
                      className="adm-btn adm-btn-primary"
                      style={{ width: '100%', justifyContent: 'center' }}
                      onClick={async () => {
                        await hrApi.lifecycleAction(emp.id, 'confirm_probation');
                        await onRefreshHr();
                        notify(`Confirmed ${emp.fullName} to Full-Time Active status!`);
                      }}
                    >
                      ✓ Confirm Probation & Activate
                    </button>
                  )}
                </div>
              );
            })}
          {hrData.employees.filter((e) => e.status === 'Probation' || e.onboardingChecklist.some((t) => !t.completed)).length === 0 && (
            <div className="adm-card" style={{ padding: '40px', textAlign: 'center', gridColumn: '1 / -1' }}>
              All active employees have completed their onboarding checklists and probation confirmations.
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SEPARATIONS & EXIT */}
      {isAdmin && subTab === 'separations' && (
        <div className="adm-card">
          <div className="adm-card-header">
            <h3>Exit & Offboarding Clearance Tracker</h3>
          </div>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Status</th>
                  <th>Resignation / Reason</th>
                  <th>Last Working Day</th>
                  <th>Clearance</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {hrData.employees
                  .filter((e) => e.status === 'Notice Period' || e.status === 'Separated')
                  .map((emp) => (
                    <tr key={emp.id}>
                      <td>
                        <strong>{emp.fullName}</strong>
                        <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>
                          {emp.employeeCode} • {emp.department}
                        </div>
                      </td>
                      <td>
                        <span className={`hr-kpi-pill ${getStatusClass(emp.status)}`}>{emp.status}</span>
                      </td>
                      <td>{emp.separation?.reason || 'Resignation'}</td>
                      <td>{emp.separation?.lastWorkingDay || 'TBD'}</td>
                      <td>
                        <span className="hr-kpi-pill amber">{emp.separation?.clearanceStatus || 'In Progress'}</span>
                      </td>
                      <td>
                        {emp.status === 'Notice Period' ? (
                          <button
                            className="adm-btn adm-btn-outline-danger"
                            style={{ padding: '6px 12px', fontSize: '12px' }}
                            onClick={async () => {
                              await hrApi.lifecycleAction(emp.id, 'complete_separation');
                              await onRefreshHr();
                              notify(`Completed full & final exit clearance for ${emp.fullName}`);
                            }}
                          >
                            Mark Exit Cleared
                          </button>
                        ) : (
                          <span style={{ fontSize: '12px', color: 'var(--adm-accent-blue, #055dff)', fontWeight: 600 }}>F&F Closed ✓</span>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: PORTAL USERS & ROLE PERMISSIONS (ADMIN ONLY) */}
      {isAdmin && subTab === 'roles' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="adm-card" style={{ padding: '20px' }}>
            <h3 style={{ margin: '0 0 6px', fontSize: '16px' }}>Create New Portal Member or Admin</h3>
            <p style={{ margin: '0 0 14px', fontSize: '12.5px', color: 'var(--adm-text-muted)' }}>
              Provision new studio accounts immediately. Members get HROne self-service portal access (Feed, Attendance, Leaves, Own Payslips, OKRs, Assets &amp; Helpdesk), while Admins get full control including Website CMS &amp; Role Management.
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newPortalUser.email.trim()) return;
                setSavingUser(true);
                const res = await apiCreatePortalUser({
                  name: newPortalUser.name.trim(),
                  email: newPortalUser.email.trim(),
                  role: newPortalUser.role,
                  password: newPortalUser.password.trim() || undefined,
                });
                setSavingUser(false);
                if (res.success) {
                  setNewPortalUser({ name: '', email: '', role: 'member', password: '' });
                  await Promise.all([loadPortalUsers(), onRefreshHr()]);
                  notify(res.message || 'Portal account saved & added to directory!');
                } else {
                  notify(res.message || 'Failed to save account');
                }
              }}
              style={{ display: 'grid', gridTemplateColumns: '1.1fr 1.4fr 0.9fr 1fr auto', gap: '10px', alignItems: 'end' }}
            >
              <div>
                <label className="adm-form-label">Full Name</label>
                <input
                  className="adm-input"
                  placeholder="Riya Kapoor"
                  value={newPortalUser.name}
                  onChange={(e) => setNewPortalUser({ ...newPortalUser, name: e.target.value })}
                />
              </div>
              <div>
                <label className="adm-form-label">Work / Google Email *</label>
                <input
                  type="email"
                  className="adm-input"
                  placeholder="riya@cinecraftmedia.in"
                  value={newPortalUser.email}
                  onChange={(e) => setNewPortalUser({ ...newPortalUser, email: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="adm-form-label">Portal Role</label>
                <select
                  className="adm-select"
                  value={newPortalUser.role}
                  onChange={(e) => setNewPortalUser({ ...newPortalUser, role: e.target.value as 'member' | 'admin' })}
                >
                  <option value="member">Member (Standard)</option>
                  <option value="admin">Admin (Full Access)</option>
                </select>
              </div>
              <div>
                <label className="adm-form-label">Password (optional)</label>
                <input
                  type="password"
                  className="adm-input"
                  placeholder="Min 6 chars or default"
                  value={newPortalUser.password}
                  onChange={(e) => setNewPortalUser({ ...newPortalUser, password: e.target.value })}
                />
              </div>
              <button type="submit" className="adm-btn adm-btn-primary" disabled={savingUser}>
                {savingUser ? 'Saving...' : '+ Add User'}
              </button>
            </form>
          </div>

          <div className="adm-card">
            <div className="adm-card-header">
              <h3>Authorized Portal Accounts ({mergedPortalUsers.length})</h3>
              <button
                type="button"
                className="adm-btn adm-btn-secondary"
                onClick={async () => {
                  await Promise.all([loadPortalUsers(), onRefreshHr()]);
                }}
              >
                {loadingUsers ? 'Refreshing...' : 'Refresh List'}
              </button>
            </div>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Current Role</th>
                    <th>Account Status</th>
                    <th>Password</th>
                    <th>Change Role / Status</th>
                  </tr>
                </thead>
                <tbody>
                  {mergedPortalUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5}>
                        <EmptyResultState compact title="No portal accounts" subtitle="Create a Member or Admin account above." />
                      </td>
                    </tr>
                  ) : (
                    mergedPortalUsers.map((pu) => (
                      <tr key={pu.email}>
                        <td>
                          <strong>{pu.name}</strong>
                          <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>
                            {pu.email}
                            {pu.isOwner && ' • Studio Owner'}
                            {pu.designation ? ` • ${pu.designation}` : ''}
                          </div>
                        </td>
                        <td>
                          <span className={`hr-kpi-pill ${pu.role === 'admin' ? 'amber' : 'blue'}`}>
                            {pu.role === 'admin' ? 'Admin' : 'Member'}
                          </span>
                        </td>
                        <td>
                          <span className={`hr-kpi-pill ${pu.isActive ? 'green' : 'red'}`}>
                            {pu.isActive ? 'Active' : 'Suspended'}
                          </span>
                        </td>
                        <td style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                          {pu.passwordSet ? 'Custom Set' : 'Default / Google'}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                            <select
                              className="adm-select"
                              style={{ padding: '5px 8px', fontSize: '12px', width: '120px' }}
                              value={pu.role}
                              onChange={async (e) => {
                                const nextRole = e.target.value as 'member' | 'admin';
                                await handleRoleChangeByEmail(pu.email, nextRole);
                              }}
                            >
                              <option value="member">Member</option>
                              <option value="admin">Admin</option>
                            </select>
                            {pu.isOwner ? (
                              <span style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>Owner</span>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  className={pu.isActive ? 'adm-btn adm-btn-outline-danger' : 'adm-btn-approve'}
                                  style={{ padding: '5px 10px', fontSize: '11.5px' }}
                                  onClick={() => handleTogglePortalActive(pu.email, pu.isActive)}
                                >
                                  {pu.isActive ? 'Suspend' : 'Activate'}
                                </button>
                                {canDeleteTarget(pu.email, pu.isOwner) && (
                                  <button
                                    type="button"
                                    className="adm-btn adm-btn-danger"
                                    style={{ padding: '5px 10px', fontSize: '11.5px' }}
                                    onClick={() =>
                                      setDeleteTarget({
                                        email: pu.email,
                                        name: pu.name,
                                        role: pu.role === 'admin' ? 'Admin' : 'Member',
                                      })
                                    }
                                  >
                                    <Trash2 size={13} strokeWidth={2} />
                                    <span>Delete</span>
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ADD / ONBOARD EMPLOYEE MODAL */}
      {isAdmin && showAddModal && (
        <div className="adm-modal-backdrop" onClick={() => setShowAddModal(false)}>
          <div className="adm-modal-panel" style={{ maxWidth: '720px' }} onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h2>Onboard New Employee</h2>
              <button className="adm-drawer-close" onClick={() => setShowAddModal(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateEmployee}>
              <div className="adm-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label className="adm-form-label">First Name *</label>
                    <input
                      className="adm-input"
                      value={newEmp.firstName}
                      onChange={(e) => setNewEmp({ ...newEmp, firstName: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="adm-form-label">Last Name</label>
                    <input
                      className="adm-input"
                      value={newEmp.lastName}
                      onChange={(e) => setNewEmp({ ...newEmp, lastName: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label className="adm-form-label">Work Email *</label>
                    <input
                      type="email"
                      className="adm-input"
                      value={newEmp.email}
                      onChange={(e) => setNewEmp({ ...newEmp, email: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="adm-form-label">Phone</label>
                    <input
                      className="adm-input"
                      value={newEmp.phone}
                      onChange={(e) => setNewEmp({ ...newEmp, phone: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label className="adm-form-label">Department</label>
                    <select
                      className="adm-select"
                      value={newEmp.department}
                      onChange={(e) => setNewEmp({ ...newEmp, department: e.target.value })}
                    >
                      {DEPARTMENTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="adm-form-label">Designation / Title *</label>
                    <input
                      className="adm-input"
                      placeholder="e.g. Gaffer / Cinematographer"
                      value={newEmp.designation}
                      onChange={(e) => setNewEmp({ ...newEmp, designation: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                  <div>
                    <label className="adm-form-label">Reporting Manager</label>
                    <select
                      className="adm-select"
                      value={newEmp.reportingManagerId}
                      onChange={(e) => setNewEmp({ ...newEmp, reportingManagerId: e.target.value })}
                    >
                      <option value="">Board / Independent</option>
                      {hrData.employees.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.fullName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="adm-form-label">Employment Type</label>
                    <select
                      className="adm-select"
                      value={newEmp.employmentType}
                      onChange={(e) => setNewEmp({ ...newEmp, employmentType: e.target.value as EmploymentType })}
                    >
                      <option value="Full-Time">Full-Time</option>
                      <option value="Contract">Contract</option>
                      <option value="Freelance Crew">Freelance Crew</option>
                      <option value="Intern">Intern</option>
                    </select>
                  </div>
                  <div>
                    <label className="adm-form-label">Joining Date</label>
                    <input
                      type="date"
                      className="adm-input"
                      value={newEmp.dateOfJoining}
                      onChange={(e) => setNewEmp({ ...newEmp, dateOfJoining: e.target.value })}
                    />
                  </div>
                </div>

                {/* Live Salary Auto-Calculator */}
                <div
                  style={{
                    padding: '14px',
                    borderRadius: '10px',
                    background: 'var(--adm-surface-light)',
                    border: '1px solid var(--adm-border)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <label className="adm-form-label" style={{ margin: 0 }}>
                      Annual CTC Package (INR)
                    </label>
                    <strong style={{ color: 'var(--adm-primary)' }}>{formatInr(newEmp.annualCtc)} / yr</strong>
                  </div>
                  <input
                    type="number"
                    className="adm-input"
                    value={newEmp.annualCtc}
                    onChange={(e) => setNewEmp({ ...newEmp, annualCtc: Number(e.target.value) })}
                    step={50000}
                  />
                  <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginTop: '10px', fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                    <span>Basic: {formatInr(previewSalary.basicMonthly)}/mo</span>
                    <span>HRA: {formatInr(previewSalary.hraMonthly)}/mo</span>
                    <span>Special: {formatInr(previewSalary.specialAllowance)}/mo</span>
                    <span>TDS Est: {formatInr(previewSalary.tdsMonthly)}/mo</span>
                  </div>
                </div>

                {/* Portal Login Access & Role Provisioning */}
                <div
                  style={{
                    padding: '14px',
                    borderRadius: '10px',
                    background: 'var(--adm-surface-light)',
                    border: '1px solid var(--adm-border)',
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '12px',
                  }}
                >
                  <div>
                    <label className="adm-form-label">Portal Access Role</label>
                    <select
                      className="adm-select"
                      value={newEmp.portalRole}
                      onChange={(e) => setNewEmp({ ...newEmp, portalRole: e.target.value as 'member' | 'admin' })}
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
                      value={newEmp.portalPassword}
                      onChange={(e) => setNewEmp({ ...newEmp, portalPassword: e.target.value })}
                    />
                  </div>
                  <div style={{ gridColumn: '1 / -1', fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>
                    Registered work email will immediately be authorized for direct Google Sign-In and email login.
                  </div>
                </div>
              </div>

              <div className="adm-modal-footer">
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="adm-btn adm-btn-primary" disabled={isSubmitting}>
                  {isSubmitting ? 'Onboarding...' : 'Create Employee & Generate Offer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EMPLOYEE 360 PROFILE MODAL */}
      {selectedEmp && (
        <div className="adm-modal-backdrop" onClick={() => setSelectedEmp(null)}>
          <div
            className="adm-modal-panel"
            style={{
              maxWidth: '760px',
              width: '100%',
              height: '580px',
              maxHeight: '88vh',
              display: 'flex',
              flexDirection: 'column',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="adm-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div className="hr-avatar-circle" style={{ background: selectedEmp.avatarColor, width: '42px', height: '42px' }}>
                  {selectedEmp.firstName[0]}
                  {selectedEmp.lastName?.[0] || ''}
                </div>
                <div>
                  <h2 style={{ fontSize: '17px' }}>
                    {selectedEmp.fullName} ({selectedEmp.employeeCode})
                  </h2>
                  <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                    {selectedEmp.designation} • {selectedEmp.department}
                  </div>
                </div>
              </div>
              <button className="adm-drawer-close" onClick={() => setSelectedEmp(null)}>
                ✕
              </button>
            </div>

            <div style={{ padding: '0 24px', borderBottom: '1px solid var(--adm-border)', display: 'flex', gap: '12px' }}>
              {(isAdmin
                ? (['overview', 'salary', 'onboarding', 'lifecycle'] as const)
                : currentUser?.email && selectedEmp.email.toLowerCase() === currentUser.email.toLowerCase()
                ? (['overview', 'salary', 'onboarding'] as const)
                : (['overview'] as const)
              ).map((t) => (
                <button
                  key={t}
                  className={`adm-tab-btn ${profileTab === t ? 'active' : ''}`}
                  style={{ padding: '12px 10px', textTransform: 'capitalize' }}
                  onClick={() => setProfileTab(t)}
                >
                  {t === 'salary' ? 'Compensation & Bank' : t === 'lifecycle' ? 'Promotion & Exit' : t}
                </button>
              ))}
            </div>

            <div className="adm-modal-body" style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
              {profileTab === 'overview' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '13px' }}>
                  <div>
                    <div className="adm-form-label">Work Email</div>
                    <div>{selectedEmp.email}</div>
                  </div>
                  <div>
                    <div className="adm-form-label">Phone</div>
                    <div>{selectedEmp.phone}</div>
                  </div>
                  <div>
                    <div className="adm-form-label">Reporting Manager</div>
                    <div>{selectedEmp.reportingManagerName}</div>
                  </div>
                  <div>
                    <div className="adm-form-label">Work Location & Shift</div>
                    <div>
                      {selectedEmp.workLocation} • {selectedEmp.shiftName}
                    </div>
                  </div>
                  <div>
                    <div className="adm-form-label">Date of Joining & Status</div>
                    <div>
                      {selectedEmp.dateOfJoining} ({selectedEmp.status})
                    </div>
                  </div>
                  {(isAdmin || (currentUser?.email && selectedEmp.email.toLowerCase() === currentUser.email.toLowerCase())) &&
                    selectedEmp.leaveBalances && (
                      <div>
                        <div className="adm-form-label">Leave Balances</div>
                        <div>
                          CL: {selectedEmp.leaveBalances.casual} • SL: {selectedEmp.leaveBalances.sick} • EL:{' '}
                          {selectedEmp.leaveBalances.earned} • CO: {selectedEmp.leaveBalances.compOff}
                        </div>
                      </div>
                    )}
                  {isAdmin && (
                    <div style={{ gridColumn: '1 / -1', paddingTop: '10px', borderTop: '1px solid var(--adm-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                      <div>
                        <div className="adm-form-label">Portal Access &amp; Role</div>
                        <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                          Current Portal Access: {(selectedEmp.portalRole || 'member') === 'admin' ? 'Administrator' : 'Member'}
                          {selectedEmp.isOwner ? ' (Owner)' : ''}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <select
                          className="adm-select"
                          style={{ padding: '6px 10px', fontSize: '12.5px', width: '140px' }}
                          value={selectedEmp.portalRole || 'member'}
                          onChange={(ev) =>
                            handleRoleChangeByEmail(selectedEmp.email, ev.target.value as 'member' | 'admin')
                          }
                        >
                          <option value="member">Member</option>
                          <option value="admin">Admin</option>
                        </select>
                        {!selectedEmp.isOwner && (
                          <>
                            <button
                              type="button"
                              className={selectedEmp.portalActive !== false ? 'adm-btn adm-btn-outline-danger' : 'adm-btn-approve'}
                              style={{ padding: '6px 10px', fontSize: '12px' }}
                              onClick={() => handleTogglePortalActive(selectedEmp.email, selectedEmp.portalActive !== false)}
                            >
                              {selectedEmp.portalActive !== false ? 'Suspend Login' : 'Activate Login'}
                            </button>
                            {canDeleteTarget(selectedEmp.email, selectedEmp.isOwner) && (
                              <button
                                type="button"
                                className="adm-btn adm-btn-danger"
                                style={{ padding: '6px 10px', fontSize: '12px' }}
                                onClick={() =>
                                  setDeleteTarget({
                                    email: selectedEmp.email,
                                    name: selectedEmp.fullName,
                                    role: (selectedEmp.portalRole || 'member') === 'admin' ? 'Admin' : 'Member',
                                    employeeId: selectedEmp.id,
                                  })
                                }
                              >
                                <Trash2 size={14} strokeWidth={2} />
                                <span>Delete User</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {profileTab === 'salary' && selectedEmp.salaryStructure && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px', fontSize: '13px' }}>
                  <div style={{ padding: '14px', borderRadius: '10px', background: 'var(--adm-surface-light)', border: '1px solid var(--adm-border)' }}>
                    <h4 style={{ margin: '0 0 10px' }}>Monthly Earnings Structure</h4>
                    <div>Annual CTC: <strong>{formatInr(selectedEmp.salaryStructure.annualCtc)}</strong></div>
                    <div>Basic Pay: {formatInr(selectedEmp.salaryStructure.basicMonthly)}</div>
                    <div>HRA: {formatInr(selectedEmp.salaryStructure.hraMonthly)}</div>
                    <div>Special Allowance: {formatInr(selectedEmp.salaryStructure.specialAllowance)}</div>
                    <hr style={{ borderColor: 'var(--adm-border)', margin: '10px 0' }} />
                    <div>EPF Deduction: {formatInr(selectedEmp.salaryStructure.pfDeduction)}</div>
                    <div>Prof. Tax: {formatInr(selectedEmp.salaryStructure.professionalTax)}</div>
                    <div>Monthly TDS: {formatInr(selectedEmp.salaryStructure.tdsMonthly)}</div>
                  </div>

                  <div style={{ padding: '14px', borderRadius: '10px', background: 'var(--adm-surface-light)', border: '1px solid var(--adm-border)' }}>
                    <h4 style={{ margin: '0 0 10px' }}>Statutory & Bank KYC</h4>
                    <div>Bank: {selectedEmp.bankDetails?.bankName || 'HDFC Bank'}</div>
                    <div>Account: {selectedEmp.bankDetails?.accountNumber || 'On File'}</div>
                    <div>IFSC: {selectedEmp.bankDetails?.ifsc || 'Verified'}</div>
                    <div>PAN: {selectedEmp.bankDetails?.pan || 'Verified'}</div>
                    <div>UAN: {selectedEmp.bankDetails?.uan || 'Active'}</div>
                  </div>
                </div>
              )}

              {profileTab === 'onboarding' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {(selectedEmp.onboardingChecklist || []).map((item) => (
                    <label
                      key={item.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '10px',
                        borderRadius: '8px',
                        background: 'var(--adm-surface-light)',
                        cursor: isAdmin ? 'pointer' : 'default',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={item.completed}
                        disabled={!isAdmin}
                        onChange={async () => {
                          if (!isAdmin) return;
                          const updated = await hrApi.lifecycleAction(selectedEmp.id, 'toggle_checklist', { itemId: item.id });
                          if (updated) setSelectedEmp(updated);
                          await onRefreshHr();
                        }}
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              )}

              {isAdmin && profileTab === 'lifecycle' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  {selectedEmp.status === 'Probation' && (
                    <div style={{ padding: '14px', borderRadius: '10px', border: '1px solid rgba(5,93,255,0.35)', background: 'rgba(5,93,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <strong>Confirm Probation Period</strong>
                        <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>Transition employee to permanent Full-Time active status.</div>
                      </div>
                      <button
                        className="adm-btn-approve"
                        onClick={async () => {
                          const updated = await hrApi.lifecycleAction(selectedEmp.id, 'confirm_probation');
                          if (updated) setSelectedEmp(updated);
                          await onRefreshHr();
                          notify(`${selectedEmp.fullName} confirmed!`);
                        }}
                      >
                        ✓ Confirm Now
                      </button>
                    </div>
                  )}

                  <div style={{ padding: '14px', borderRadius: '10px', background: 'var(--adm-surface-light)', border: '1px solid var(--adm-border)' }}>
                    <h4 style={{ margin: '0 0 10px' }}>Promote / Revise Compensation</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                      <input
                        className="adm-input"
                        value={promoteRole}
                        onChange={(e) => setPromoteRole(e.target.value)}
                        placeholder="New Designation"
                      />
                      <input
                        type="number"
                        className="adm-input"
                        value={promoteCtc}
                        onChange={(e) => setPromoteCtc(Number(e.target.value))}
                        placeholder="Revised Annual CTC"
                      />
                    </div>
                    <button
                      className="adm-btn adm-btn-primary"
                      onClick={async () => {
                        const updated = await hrApi.lifecycleAction(selectedEmp.id, 'promote', {
                          designation: promoteRole,
                          annualCtc: promoteCtc,
                        });
                        if (updated) setSelectedEmp(updated);
                        await onRefreshHr();
                        notify(`Promotion & CTC revision saved for ${selectedEmp.fullName}!`);
                      }}
                    >
                      Save Promotion & Increment
                    </button>
                  </div>

                  {selectedEmp.status !== 'Separated' && (
                    <div style={{ padding: '14px', borderRadius: '10px', background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.25)' }}>
                      <h4 style={{ margin: '0 0 10px', color: '#ef4444' }}>Initiate Separation / Notice Period</h4>
                      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '10px', marginBottom: '10px' }}>
                        <input
                          className="adm-input"
                          placeholder="Reason for exit"
                          value={exitReason}
                          onChange={(e) => setExitReason(e.target.value)}
                        />
                        <input
                          type="date"
                          className="adm-input"
                          value={exitLastDay}
                          onChange={(e) => setExitLastDay(e.target.value)}
                        />
                      </div>
                      <button
                        className="adm-btn adm-btn-outline-danger"
                        onClick={async () => {
                          const updated = await hrApi.lifecycleAction(selectedEmp.id, 'initiate_separation', {
                            reason: exitReason || 'Voluntary Resignation',
                            lastWorkingDay: exitLastDay,
                          });
                          if (updated) setSelectedEmp(updated);
                          await onRefreshHr();
                          notify(`Moved ${selectedEmp.fullName} to Notice Period offboarding`);
                        }}
                      >
                        Put Employee on Notice Period
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ADMIN-ONLY DELETE USER CONFIRMATION POPUP */}
      {isAdmin && deleteTarget && (
        <div
          className="adm-modal-backdrop"
          style={{ zIndex: 1350 }}
          onClick={() => {
            if (!isDeletingUser) setDeleteTarget(null);
          }}
        >
          <div
            className="adm-modal-panel"
            style={{ maxWidth: '440px', width: '100%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="adm-modal-header">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '17px' }}>
                <Trash2 size={18} strokeWidth={2} color="#e11d48" />
                <span>Delete User Account</span>
              </h2>
              <button
                type="button"
                className="adm-drawer-close"
                disabled={isDeletingUser}
                onClick={() => setDeleteTarget(null)}
              >
                ✕
              </button>
            </div>
            <div className="adm-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.5, color: 'var(--adm-text)' }}>
                Are you sure you want to permanently delete this account?
              </p>
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '10px',
                  background: 'rgba(225, 29, 72, 0.08)',
                  border: '1px solid rgba(225, 29, 72, 0.25)',
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--adm-text)' }}>
                  {deleteTarget.name}
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--adm-text-muted)', marginTop: '2px' }}>
                  {deleteTarget.email} &bull; {deleteTarget.role}
                </div>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)', lineHeight: 1.45 }}>
                This will immediately revoke their portal login, delete their user account, and remove them from the Workforce Directory.
              </div>
            </div>
            <div className="adm-modal-footer">
              <button
                type="button"
                className="adm-btn adm-btn-secondary"
                disabled={isDeletingUser}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="adm-btn adm-btn-danger"
                disabled={isDeletingUser}
                onClick={handleConfirmDeleteUser}
              >
                {isDeletingUser ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
