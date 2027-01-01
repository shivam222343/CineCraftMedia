import React, { useEffect, useMemo, useState } from 'react';
import type { AdminUser } from './types';
import type { HrmsStoreSnapshot } from './hrTypes';
import type { AdminTab } from './AdminDashboard';
import {
  apiSetPassword,
  apiUpdateUserProfile,
  apiUploadProfileAvatar,
  getAssetDisplayUrl,
  isAdminRole,
} from './api';
import { Mail, Phone, MapPin, Camera, Save, FileText, Lock } from 'lucide-react';
import { EmptyResultState } from './hr/AdminVectors';

interface ProfileViewProps {
  currentUser: AdminUser;
  isAdmin: boolean;
  hrData: HrmsStoreSnapshot;
  onUserUpdated: (user: AdminUser) => void;
  onRefreshHr: () => Promise<void>;
  onNotify: (msg: string) => void;
  onNavigateTab?: (tab: AdminTab) => void;
}

const formatInr = (val: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    Math.round(val || 0)
  );

export const ProfileView: React.FC<ProfileViewProps> = ({
  currentUser,
  isAdmin,
  hrData,
  onUserUpdated,
  onRefreshHr,
  onNotify,
  onNavigateTab,
}) => {
  const [subTab, setSubTab] = useState<'personal' | 'work' | 'security'>('personal');

  // Personal & Contact Form State
  const [profileName, setProfileName] = useState(currentUser.name || '');
  const [profilePhone, setProfilePhone] = useState(currentUser.phone || '');
  const [profileDesignation, setProfileDesignation] = useState(currentUser.designation || '');
  const [profileAvatarUrl, setProfileAvatarUrl] = useState(currentUser.avatar || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  // Security / Password Form State
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    setProfileName(currentUser.name || '');
    setProfilePhone(currentUser.phone || '');
    setProfileDesignation(currentUser.designation || '');
    setProfileAvatarUrl(currentUser.avatar || '');
  }, [currentUser]);

  const linkedEmployee = useMemo(() => {
    const email = (currentUser.email || '').toLowerCase().trim();
    return hrData.employees.find((emp) => (emp.email || '').toLowerCase().trim() === email) || null;
  }, [hrData.employees, currentUser.email]);

  const userInitials = (profileName || currentUser.name || 'User')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const roleLabel = isAdminRole(currentUser.role)
    ? currentUser.role === 'superadmin'
      ? 'Super Admin'
      : 'Administrator'
    : 'Studio Member';

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingAvatar(true);
    setProfileFeedback(null);
    const res = await apiUploadProfileAvatar(file);
    setIsUploadingAvatar(false);
    e.target.value = '';
    if (res.success && res.avatar) {
      setProfileAvatarUrl(res.avatar);
      onUserUpdated({ ...currentUser, avatar: res.avatar });
      await onRefreshHr();
      onNotify('Profile photo updated');
    } else {
      const errMsg = res.message || 'Photo upload failed';
      setProfileFeedback({ msg: errMsg, type: 'error' });
      onNotify(errMsg);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim()) {
      setProfileFeedback({ msg: 'Display name cannot be empty.', type: 'error' });
      return;
    }
    setIsSavingProfile(true);
    setProfileFeedback(null);
    const res = await apiUpdateUserProfile({
      name: profileName.trim(),
      avatar: profileAvatarUrl.trim(),
      phone: profilePhone.trim(),
      designation: profileDesignation.trim(),
    });
    setIsSavingProfile(false);
    if (res.success && res.user) {
      onUserUpdated(res.user);
      await onRefreshHr();
      setProfileFeedback({ msg: 'Your profile details have been updated.', type: 'success' });
      onNotify('Profile updated');
    } else {
      const errMsg = res.message || 'Failed to update profile.';
      setProfileFeedback({ msg: errMsg, type: 'error' });
      onNotify(errMsg);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordStatus(null);
    if (newPassword.length < 6) {
      setPasswordStatus({ msg: 'Password must be at least 6 characters.', type: 'error' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({ msg: 'Passwords do not match.', type: 'error' });
      return;
    }
    setIsSavingPassword(true);
    const res = await apiSetPassword(newPassword, false);
    setIsSavingPassword(false);
    if (res.success) {
      setPasswordStatus({ msg: 'Login password saved successfully.', type: 'success' });
      setNewPassword('');
      setConfirmPassword('');
      onUserUpdated({ ...currentUser, passwordSet: true });
      onNotify('Login password updated');
    } else {
      setPasswordStatus({ msg: res.message || 'Failed to update password.', type: 'error' });
    }
  };

  return (
    <div className="adm-view-container">
      {/* Page Header */}
      <div className="adm-view-header">
        <div className="adm-view-title">
          <h1>My Profile &amp; Account</h1>
          <p>
            Manage your studio identity, profile photograph, contact information, work overview, and login security.
          </p>
        </div>
        {onNavigateTab && (
          <div className="adm-topbar-actions">
            <button type="button" className="adm-btn adm-btn-secondary" onClick={() => onNavigateTab('attendance')}>
              View Attendance
            </button>
            <button type="button" className="adm-btn adm-btn-secondary" onClick={() => onNavigateTab('leaves')}>
              Leave Balances
            </button>
          </div>
        )}
      </div>

      {/* Hero Profile Summary Card */}
      <div className="adm-card" style={{ padding: '24px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              {profileAvatarUrl ? (
                <img
                  src={getAssetDisplayUrl(profileAvatarUrl)}
                  alt={profileName || currentUser.name}
                  style={{
                    width: '88px',
                    height: '88px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '3px solid var(--adm-primary)',
                    boxShadow: '0 6px 18px rgba(255, 81, 33, 0.22)',
                  }}
                />
              ) : (
                <div
                  className="hr-avatar-circle"
                  style={{
                    width: '88px',
                    height: '88px',
                    fontSize: '26px',
                    background: 'linear-gradient(135deg, #ff5121 0%, #670b22 100%)',
                    border: '3px solid rgba(255, 81, 33, 0.35)',
                  }}
                >
                  {userInitials}
                </div>
              )}
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 800, color: 'var(--adm-text)' }}>
                  {currentUser.name}
                </h2>
                <span className={`hr-kpi-pill ${isAdmin ? 'blue' : 'amber'}`}>{roleLabel}</span>
                {linkedEmployee?.employeeCode && (
                  <span className="hr-kpi-pill green">{linkedEmployee.employeeCode}</span>
                )}
              </div>

              <div
                style={{
                  fontSize: '13.5px',
                  color: 'var(--adm-text-muted)',
                  marginTop: '4px',
                  fontWeight: 500,
                }}
              >
                {currentUser.designation || linkedEmployee?.designation || 'CineCraft Team Member'}
                {linkedEmployee?.department ? ` • ${linkedEmployee.department}` : ''}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '14px',
                  marginTop: '10px',
                  fontSize: '12.5px',
                  color: 'var(--adm-text-muted)',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <Mail size={14} strokeWidth={2} />
                  {currentUser.email}
                </span>
                {(currentUser.phone || linkedEmployee?.phone) && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <Phone size={14} strokeWidth={2} />
                    {currentUser.phone || linkedEmployee?.phone}
                  </span>
                )}
                {linkedEmployee?.workLocation && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <MapPin size={14} strokeWidth={2} />
                    {linkedEmployee.workLocation}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '10px' }}>
            <label
              className="adm-btn adm-btn-secondary"
              style={{ cursor: isUploadingAvatar ? 'wait' : 'pointer', margin: 0 }}
            >
              <Camera size={15} strokeWidth={2} />
              <span>{isUploadingAvatar ? 'Uploading Photo...' : 'Upload Profile Photo'}</span>
              <input
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                disabled={isUploadingAvatar}
                onChange={handleAvatarUpload}
              />
            </label>
            <div style={{ fontSize: '11.5px', color: 'var(--adm-text-subtle)' }}>
              {currentUser.passwordSet ? 'Email + password sign-in enabled' : 'Signed in via Google OAuth'}
            </div>
          </div>
        </div>
      </div>

      {/* Inline Profile Section Tabs */}
      <div className="adm-tabs">
        <button
          type="button"
          className={`adm-tab-btn ${subTab === 'personal' ? 'active' : ''}`}
          onClick={() => setSubTab('personal')}
        >
          Personal &amp; Account Details
        </button>
        <button
          type="button"
          className={`adm-tab-btn ${subTab === 'work' ? 'active' : ''}`}
          onClick={() => setSubTab('work')}
        >
          Employment &amp; Leave Overview
        </button>
        <button
          type="button"
          className={`adm-tab-btn ${subTab === 'security' ? 'active' : ''}`}
          onClick={() => setSubTab('security')}
        >
          Security &amp; Password
        </button>
      </div>

      {/* TAB 1: PERSONAL & ACCOUNT DETAILS */}
      {subTab === 'personal' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '22px',
            alignItems: 'start',
          }}
        >
          <div className="adm-card" style={{ marginBottom: 0 }}>
            <div className="adm-card-header">
              <h3>Edit Profile Information</h3>
              <span style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                Synced across HR feed &amp; team directory
              </span>
            </div>

            <form onSubmit={handleSaveProfile} style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {profileFeedback && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: '8px',
                    background:
                      profileFeedback.type === 'success'
                        ? 'rgba(5, 93, 255, 0.1)'
                        : 'rgba(225, 29, 72, 0.1)',
                    border: `1px solid ${
                      profileFeedback.type === 'success'
                        ? 'rgba(5, 93, 255, 0.3)'
                        : 'rgba(225, 29, 72, 0.3)'
                    }`,
                    color: profileFeedback.type === 'success' ? '#055dff' : '#e11d48',
                    fontSize: '13px',
                    fontWeight: 500,
                  }}
                >
                  {profileFeedback.type === 'success' ? '✓' : '✕'} {profileFeedback.msg}
                </div>
              )}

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

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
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
                <label className="adm-form-label">Profile Image URL</label>
                <input
                  className="adm-input"
                  value={profileAvatarUrl}
                  onChange={(e) => setProfileAvatarUrl(e.target.value)}
                  placeholder="https://... or /uploads/..."
                />
              </div>

              <div>
                <label className="adm-form-label">Work Email (Account ID)</label>
                <input className="adm-input" value={currentUser.email} disabled style={{ opacity: 0.72 }} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '6px' }}>
                {profileAvatarUrl && (
                  <button
                    type="button"
                    className="adm-btn adm-btn-secondary"
                    onClick={() => setProfileAvatarUrl('')}
                  >
                    Clear Avatar URL
                  </button>
                )}
                <button type="submit" className="adm-btn adm-btn-primary" disabled={isSavingProfile}>
                  <Save size={15} strokeWidth={2} />
                  <span>{isSavingProfile ? 'Saving...' : 'Save Profile Changes'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Account & Reporting Summary Card */}
          <div className="adm-card" style={{ marginBottom: 0 }}>
            <div className="adm-card-header">
              <h3>Studio &amp; Reporting Snapshot</h3>
              <span className="hr-kpi-pill blue">{roleLabel}</span>
            </div>

            <div style={{ padding: '22px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '13px' }}>
              <div>
                <div className="adm-form-label">Portal Role</div>
                <div style={{ fontWeight: 600, color: 'var(--adm-text)' }}>{roleLabel}</div>
              </div>
              <div>
                <div className="adm-form-label">Employee Code</div>
                <div style={{ fontWeight: 600, color: 'var(--adm-text)' }}>
                  {linkedEmployee?.employeeCode || 'Not Linked'}
                </div>
              </div>
              <div>
                <div className="adm-form-label">Department</div>
                <div style={{ fontWeight: 600, color: 'var(--adm-text)' }}>
                  {linkedEmployee?.department || 'Management / Operations'}
                </div>
              </div>
              <div>
                <div className="adm-form-label">Reporting Manager</div>
                <div style={{ fontWeight: 600, color: 'var(--adm-text)' }}>
                  {linkedEmployee?.reportingManagerName || 'Studio Leadership'}
                </div>
              </div>
              <div>
                <div className="adm-form-label">Shift &amp; Schedule</div>
                <div style={{ fontWeight: 600, color: 'var(--adm-text)' }}>
                  {linkedEmployee?.shiftName || 'Standard Studio Shift'}
                </div>
              </div>
              <div>
                <div className="adm-form-label">Date of Joining</div>
                <div style={{ fontWeight: 600, color: 'var(--adm-text)' }}>
                  {linkedEmployee?.dateOfJoining || '—'}
                </div>
              </div>
            </div>

            {linkedEmployee?.leaveBalances && (
              <div style={{ padding: '0 22px 22px' }}>
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: '10px',
                    background: 'var(--adm-surface-light)',
                    border: '1px solid var(--adm-border)',
                  }}
                >
                  <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--adm-text-muted)', marginBottom: '10px', textTransform: 'uppercase' }}>
                    Available Leave Balances
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', textAlign: 'center' }}>
                    <div>
                      <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--adm-text)' }}>
                        {linkedEmployee.leaveBalances.earned}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--adm-text-muted)' }}>Earned</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--adm-text)' }}>
                        {linkedEmployee.leaveBalances.casual}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--adm-text-muted)' }}>Casual</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--adm-text)' }}>
                        {linkedEmployee.leaveBalances.sick}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--adm-text-muted)' }}>Sick</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--adm-text)' }}>
                        {linkedEmployee.leaveBalances.compOff}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--adm-text-muted)' }}>Comp-Off</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: EMPLOYMENT & LEAVE OVERVIEW */}
      {subTab === 'work' && (
        <>
          {linkedEmployee ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '22px' }}>
              <div className="adm-card" style={{ marginBottom: 0 }}>
                <div className="adm-card-header">
                  <h3>Employment Details</h3>
                  <span className="hr-kpi-pill green">{linkedEmployee.status}</span>
                </div>
                <div style={{ padding: '22px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '13px' }}>
                  <div>
                    <div className="adm-form-label">Employment Type</div>
                    <div style={{ fontWeight: 600 }}>{linkedEmployee.employmentType}</div>
                  </div>
                  <div>
                    <div className="adm-form-label">Work Location</div>
                    <div style={{ fontWeight: 600 }}>{linkedEmployee.workLocation}</div>
                  </div>
                  <div>
                    <div className="adm-form-label">Department</div>
                    <div style={{ fontWeight: 600 }}>{linkedEmployee.department}</div>
                  </div>
                  <div>
                    <div className="adm-form-label">Designation</div>
                    <div style={{ fontWeight: 600 }}>{linkedEmployee.designation}</div>
                  </div>
                  <div>
                    <div className="adm-form-label">Reporting Manager</div>
                    <div style={{ fontWeight: 600 }}>{linkedEmployee.reportingManagerName}</div>
                  </div>
                  <div>
                    <div className="adm-form-label">Shift Roster</div>
                    <div style={{ fontWeight: 600 }}>{linkedEmployee.shiftName}</div>
                  </div>
                </div>
              </div>

              {linkedEmployee.salaryStructure && (
                <div className="adm-card" style={{ marginBottom: 0 }}>
                  <div className="adm-card-header">
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <FileText size={16} strokeWidth={2} />
                      <span>Compensation &amp; Bank Reference</span>
                    </h3>
                  </div>
                  <div style={{ padding: '22px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '13px' }}>
                    <div>
                      <div className="adm-form-label">Annual CTC</div>
                      <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--adm-primary)' }}>
                        {formatInr(linkedEmployee.salaryStructure.annualCtc)}
                      </div>
                    </div>
                    <div>
                      <div className="adm-form-label">Monthly Basic</div>
                      <div style={{ fontWeight: 600 }}>{formatInr(linkedEmployee.salaryStructure.basicMonthly)}</div>
                    </div>
                    <div>
                      <div className="adm-form-label">HRA + Special Allowance</div>
                      <div style={{ fontWeight: 600 }}>
                        {formatInr(
                          (linkedEmployee.salaryStructure.hraMonthly || 0) +
                            (linkedEmployee.salaryStructure.specialAllowance || 0)
                        )}
                      </div>
                    </div>
                    <div>
                      <div className="adm-form-label">Bank</div>
                      <div style={{ fontWeight: 600 }}>{linkedEmployee.bankDetails?.bankName || '—'}</div>
                    </div>
                    <div>
                      <div className="adm-form-label">PAN / IFSC</div>
                      <div style={{ fontWeight: 600 }}>
                        {linkedEmployee.bankDetails?.pan || '—'} • {linkedEmployee.bankDetails?.ifsc || '—'}
                      </div>
                    </div>
                    {onNavigateTab && (
                      <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                        <button
                          type="button"
                          className="adm-btn adm-btn-secondary"
                          style={{ padding: '6px 12px', fontSize: '12px' }}
                          onClick={() => onNavigateTab('payroll')}
                        >
                          Open Payslips
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="adm-card" style={{ padding: '28px' }}>
              <EmptyResultState
                compact
                title="No Linked Crew Directory Profile"
                subtitle={`Your portal account (${currentUser.email}) does not yet have a matching employee record in the HR directory.`}
              />
            </div>
          )}
        </>
      )}

      {/* TAB 3: SECURITY & PASSWORD */}
      {subTab === 'security' && (
        <div className="adm-card" style={{ maxWidth: '580px' }}>
          <div className="adm-card-header">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Lock size={16} strokeWidth={2} />
              <span>{currentUser.passwordSet ? 'Change Login Password' : 'Set Direct Login Password'}</span>
            </h3>
            <span className={`hr-kpi-pill ${currentUser.passwordSet ? 'green' : 'amber'}`}>
              {currentUser.passwordSet ? 'Password Set' : 'Google OAuth Only'}
            </span>
          </div>

          <form onSubmit={handleUpdatePassword} style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--adm-text-muted)', lineHeight: '1.5' }}>
              {currentUser.passwordSet
                ? 'Update your CineCraft Studio password below. You can continue signing in with either Google or your email and password.'
                : 'Configure a password for your account so you can log in directly using email and password in addition to Google sign-in.'}
            </p>

            {passwordStatus && (
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: '8px',
                  background:
                    passwordStatus.type === 'success'
                      ? 'rgba(5, 93, 255, 0.12)'
                      : 'rgba(225, 29, 72, 0.12)',
                  border: `1px solid ${
                    passwordStatus.type === 'success'
                      ? 'rgba(5, 93, 255, 0.35)'
                      : 'rgba(225, 29, 72, 0.35)'
                  }`,
                  color: passwordStatus.type === 'success' ? '#055dff' : '#e11d48',
                  fontSize: '13px',
                }}
              >
                {passwordStatus.type === 'success' ? '✓' : '✕'} {passwordStatus.msg}
              </div>
            )}

            <div>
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

            <div>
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

            <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '4px' }}>
              <button type="submit" className="adm-btn adm-btn-primary" disabled={isSavingPassword}>
                <Lock size={14} strokeWidth={2} />
                <span>{isSavingPassword ? 'Saving Password...' : currentUser.passwordSet ? 'Update Password' : 'Save Password'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
