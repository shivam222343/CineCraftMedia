import React, { useState } from 'react';
import type { AdminUser } from '../types';
import type { HrmsStoreSnapshot, LeaveType } from '../hrTypes';
import { hrApi } from '../hrApi';
import { EmptyResultState } from './AdminVectors';

interface LeaveViewProps {
  hrData: HrmsStoreSnapshot;
  isAdmin?: boolean;
  currentUser?: AdminUser | null;
  onRefreshHr: () => Promise<void>;
}

export const LeaveView: React.FC<LeaveViewProps> = ({
  hrData,
  isAdmin = true,
  currentUser,
  onRefreshHr,
}) => {
  const [subTab, setSubTab] = useState<'requests' | 'balances' | 'policies' | 'holidays'>('requests');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [showHolidayModal, setShowHolidayModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const myEmp = currentUser
    ? hrData.employees.find((e) => e.email.toLowerCase() === currentUser.email.toLowerCase()) ||
      hrData.employees[0]
    : hrData.employees[0];

  const [applyForm, setApplyForm] = useState({
    employeeId: myEmp?.id || hrData.employees[0]?.id || '',
    leaveType: 'Casual Leave' as LeaveType,
    fromDate: new Date().toISOString().split('T')[0],
    toDate: new Date().toISOString().split('T')[0],
    days: 1,
    reason: '',
  });

  const [holidayForm, setHolidayForm] = useState({
    name: '',
    date: new Date().toISOString().split('T')[0],
    type: 'Studio Holiday' as 'National' | 'Regional' | 'Studio Holiday' | 'Optional',
    locations: 'All Locations',
    description: '',
  });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1800);
  };

  const filteredLeaves = hrData.leaves.filter((l) => statusFilter === 'All' || l.status === statusFilter);

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    const emp = hrData.employees.find((x) => x.id === applyForm.employeeId);
    if (!emp) return;
    await hrApi.createLeaveRequest({
      employeeId: emp.id,
      employeeName: emp.fullName,
      employeeCode: emp.employeeCode,
      department: emp.department,
      leaveType: applyForm.leaveType,
      fromDate: applyForm.fromDate,
      toDate: applyForm.toDate,
      days: Number(applyForm.days) || 1,
      reason: applyForm.reason || 'Requested via HR Portal',
      status: 'Pending',
    });
    await onRefreshHr();
    setShowApplyModal(false);
    setApplyForm({ ...applyForm, reason: '' });
    notify(`Submitted ${applyForm.leaveType} request for ${emp.fullName}`);
  };

  const handleCreateHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!holidayForm.name) return;
    await hrApi.createHoliday(holidayForm);
    await onRefreshHr();
    setShowHolidayModal(false);
    setHolidayForm({ ...holidayForm, name: '', description: '' });
    notify('Added holiday to studio calendar!');
  };

  return (
    <div className="adm-view-container">
      <div className="adm-view-header">
        <div className="adm-view-title">
          <h1>Leave & Holiday Management</h1>
          <p>HROne Leave Engine — approve team leave requests, track employee leave ledgers, policies & studio holidays.</p>
        </div>
        <div className="adm-topbar-actions">
          {isAdmin && (
            <button className="adm-btn adm-btn-secondary" onClick={() => setShowHolidayModal(true)}>
              + Add Holiday
            </button>
          )}
          <button className="adm-btn adm-btn-primary" onClick={() => setShowApplyModal(true)}>
            + Apply Leave
          </button>
        </div>
      </div>

      {toast && <div className="hr-toast-banner">✓ {toast}</div>}

      <div className="adm-tabs">
        <button className={`adm-tab-btn ${subTab === 'requests' ? 'active' : ''}`} onClick={() => setSubTab('requests')}>
          Leave Requests ({hrData.leaves.filter((l) => l.status === 'Pending').length} Pending)
        </button>
        <button className={`adm-tab-btn ${subTab === 'balances' ? 'active' : ''}`} onClick={() => setSubTab('balances')}>
          Leave Balance Ledger
        </button>
        <button className={`adm-tab-btn ${subTab === 'policies' ? 'active' : ''}`} onClick={() => setSubTab('policies')}>
          Leave Policies ({hrData.leavePolicies.length})
        </button>
        <button className={`adm-tab-btn ${subTab === 'holidays' ? 'active' : ''}`} onClick={() => setSubTab('holidays')}>
          Holiday Calendar ({hrData.holidays.length})
        </button>
      </div>

      {/* TAB 1: LEAVE REQUESTS */}
      {subTab === 'requests' && (
        <>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '18px' }}>
            {['All', 'Pending', 'Approved', 'Rejected'].map((st) => (
              <button
                key={st}
                className={`adm-btn ${statusFilter === st ? 'adm-btn-primary' : 'adm-btn-secondary'}`}
                style={{ padding: '6px 14px', fontSize: '12px' }}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="adm-card">
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Leave Type</th>
                    <th>Dates & Duration</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLeaves.length === 0 ? (
                    <tr>
                      <td colSpan={6}>
                        <EmptyResultState
                          compact
                          title="No leave requests"
                          subtitle="No leave requests match this status filter."
                        />
                      </td>
                    </tr>
                  ) : (
                    filteredLeaves.map((lv) => (
                      <tr key={lv.id}>
                        <td>
                          <strong>{lv.employeeName}</strong>
                          <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>
                            {lv.employeeCode} • {lv.department}
                          </div>
                        </td>
                        <td>
                          <span className="hr-kpi-pill blue">{lv.leaveType}</span>
                        </td>
                        <td>
                          <div>
                            {lv.fromDate} → {lv.toDate}
                          </div>
                          <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>{lv.days} Day(s)</div>
                        </td>
                        <td style={{ maxWidth: '280px' }}>{lv.reason}</td>
                        <td>
                          <span
                            className={`hr-kpi-pill ${
                              lv.status === 'Approved' ? 'green' : lv.status === 'Rejected' ? 'red' : 'amber'
                            }`}
                          >
                            {lv.status}
                          </span>
                        </td>
                        <td>
                          {lv.status === 'Pending' && isAdmin ? (
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <button
                                className="adm-btn-approve"
                                style={{ padding: '5px 10px', fontSize: '12px' }}
                                onClick={async () => {
                                  await hrApi.decideLeave(lv.id, 'Approved', 'Approved by HR');
                                  await onRefreshHr();
                                  notify(`Approved ${lv.leaveType} for ${lv.employeeName}`);
                                }}
                              >
                                ✓ Approve
                              </button>
                              <button
                                className="adm-btn-reject"
                                style={{ padding: '5px 10px', fontSize: '12px' }}
                                onClick={async () => {
                                  await hrApi.decideLeave(lv.id, 'Rejected', 'Schedule conflict');
                                  await onRefreshHr();
                                  notify(`Rejected leave for ${lv.employeeName}`);
                                }}
                              >
                                ✕
                              </button>
                            </div>
                          ) : (
                            <span style={{ fontSize: '11.5px', color: 'var(--adm-text-subtle)' }}>
                              {lv.status === 'Pending'
                                ? 'Awaiting HR'
                                : lv.reviewedBy
                                ? `By ${lv.reviewedBy}`
                                : 'Processed'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: LEAVE BALANCES */}
      {subTab === 'balances' && (
        <div className="adm-card">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Casual Leave (CL)</th>
                  <th>Sick Leave (SL)</th>
                  <th>Earned Leave (EL)</th>
                  <th>Comp-Off (CO)</th>
                  <th>Total Available</th>
                </tr>
              </thead>
              <tbody>
                {(isAdmin ? hrData.employees : hrData.employees.filter((e) => e.id === myEmp?.id)).map((emp) => {
                  const b = emp.leaveBalances || { casual: 0, sick: 0, earned: 0, compOff: 0 };
                  const total = b.casual + b.sick + b.earned + b.compOff;
                  return (
                    <tr key={emp.id}>
                      <td>
                        <strong>{emp.fullName}</strong>
                        <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>
                          {emp.employeeCode} • {emp.department}
                        </div>
                      </td>
                      <td>{b.casual} Days</td>
                      <td>{b.sick} Days</td>
                      <td>{b.earned} Days</td>
                      <td>{b.compOff} Days</td>
                      <td style={{ fontWeight: 700, color: 'var(--adm-primary)' }}>{total} Days</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: LEAVE POLICIES */}
      {subTab === 'policies' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
          {hrData.leavePolicies.map((pol) => (
            <div key={pol.id} className="adm-card" style={{ padding: '20px', marginBottom: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span className="hr-kpi-pill blue">{pol.code}</span>
                <span style={{ fontSize: '18px', fontWeight: 800, color: pol.color }}>{pol.annualQuota} Days / Yr</span>
              </div>
              <h3 style={{ margin: '0 0 10px', fontSize: '16px' }}>{pol.name}</h3>
              <div style={{ fontSize: '12.5px', color: 'var(--adm-text-muted)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span>Accrual Schedule: <strong>{pol.accrualType}</strong></span>
                <span>Carry Forward Limit: <strong>{pol.carryForwardLimit} Days</strong></span>
                <span>Leave Encashment: <strong>{pol.encashable ? 'Eligible' : 'Non-Encashable'}</strong></span>
                <span>Medical Doc Required: <strong>{pol.requiresDocumentAfterDays > 0 ? `After ${pol.requiresDocumentAfterDays} days` : 'Not Required'}</strong></span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: HOLIDAY CALENDAR */}
      {subTab === 'holidays' && (
        <div className="adm-card">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Holiday Name</th>
                  <th>Category</th>
                  <th>Applicable Studios</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {hrData.holidays.map((hol) => (
                  <tr key={hol.id}>
                    <td style={{ fontWeight: 700, color: 'var(--adm-primary)' }}>{hol.date}</td>
                    <td>
                      <strong>{hol.name}</strong>
                      {hol.description && (
                        <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>{hol.description}</div>
                      )}
                    </td>
                    <td>
                      <span className="hr-kpi-pill green">{hol.type}</span>
                    </td>
                    <td>{hol.locations}</td>
                    <td>
                      {isAdmin ? (
                        <button
                          className="adm-btn adm-btn-outline-danger"
                          style={{ padding: '4px 10px', fontSize: '11.5px' }}
                          onClick={async () => {
                            await hrApi.deleteHoliday(hol.id);
                            await onRefreshHr();
                            notify(`Removed holiday ${hol.name}`);
                          }}
                        >
                          Remove
                        </button>
                      ) : (
                        <span style={{ fontSize: '11.5px', color: 'var(--adm-text-subtle)' }}>Studio Off</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* APPLY LEAVE MODAL */}
      {showApplyModal && (
        <div className="adm-modal-backdrop" onClick={() => setShowApplyModal(false)}>
          <div className="adm-modal-panel" style={{ maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h2>{isAdmin ? 'Apply Leave on Behalf / Employee' : 'Apply for Leave'}</h2>
              <button className="adm-drawer-close" onClick={() => setShowApplyModal(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleApplyLeave}>
              <div className="adm-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label className="adm-form-label">Employee</label>
                  <select
                    className="adm-select"
                    value={applyForm.employeeId}
                    disabled={!isAdmin}
                    onChange={(e) => setApplyForm({ ...applyForm, employeeId: e.target.value })}
                  >
                    {(isAdmin ? hrData.employees : hrData.employees.filter((e) => e.id === myEmp?.id)).map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.fullName} ({emp.employeeCode})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="adm-form-label">Leave Type</label>
                  <select
                    className="adm-select"
                    value={applyForm.leaveType}
                    onChange={(e) => setApplyForm({ ...applyForm, leaveType: e.target.value as LeaveType })}
                  >
                    <option value="Casual Leave">Casual Leave</option>
                    <option value="Sick Leave">Sick Leave</option>
                    <option value="Earned Leave">Earned Leave</option>
                    <option value="Comp-Off">Comp-Off</option>
                    <option value="Loss of Pay">Loss of Pay</option>
                  </select>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 0.7fr', gap: '10px' }}>
                  <div>
                    <label className="adm-form-label">From</label>
                    <input
                      type="date"
                      className="adm-input"
                      value={applyForm.fromDate}
                      onChange={(e) => setApplyForm({ ...applyForm, fromDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="adm-form-label">To</label>
                    <input
                      type="date"
                      className="adm-input"
                      value={applyForm.toDate}
                      onChange={(e) => setApplyForm({ ...applyForm, toDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="adm-form-label">Days</label>
                    <input
                      type="number"
                      min="0.5"
                      step="0.5"
                      className="adm-input"
                      value={applyForm.days}
                      onChange={(e) => setApplyForm({ ...applyForm, days: Number(e.target.value) })}
                    />
                  </div>
                </div>
                <div>
                  <label className="adm-form-label">Reason *</label>
                  <textarea
                    rows={3}
                    className="adm-textarea"
                    value={applyForm.reason}
                    onChange={(e) => setApplyForm({ ...applyForm, reason: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="adm-modal-footer">
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setShowApplyModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="adm-btn adm-btn-primary">
                  Submit Leave Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD HOLIDAY MODAL */}
      {showHolidayModal && (
        <div className="adm-modal-backdrop" onClick={() => setShowHolidayModal(false)}>
          <div className="adm-modal-panel" style={{ maxWidth: '460px' }} onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h2>Add Company Holiday</h2>
              <button className="adm-drawer-close" onClick={() => setShowHolidayModal(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateHoliday}>
              <div className="adm-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label className="adm-form-label">Holiday Name *</label>
                  <input
                    className="adm-input"
                    value={holidayForm.name}
                    onChange={(e) => setHolidayForm({ ...holidayForm, name: e.target.value })}
                    required
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="adm-form-label">Date</label>
                    <input
                      type="date"
                      className="adm-input"
                      value={holidayForm.date}
                      onChange={(e) => setHolidayForm({ ...holidayForm, date: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="adm-form-label">Type</label>
                    <select
                      className="adm-select"
                      value={holidayForm.type}
                      onChange={(e) => setHolidayForm({ ...holidayForm, type: e.target.value as any })}
                    >
                      <option value="National">National</option>
                      <option value="Regional">Regional</option>
                      <option value="Studio Holiday">Studio Holiday</option>
                      <option value="Optional">Optional</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="adm-form-label">Locations</label>
                  <input
                    className="adm-input"
                    value={holidayForm.locations}
                    onChange={(e) => setHolidayForm({ ...holidayForm, locations: e.target.value })}
                  />
                </div>
              </div>
              <div className="adm-modal-footer">
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setShowHolidayModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="adm-btn adm-btn-primary">
                  Save Holiday
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
