import React, { useState } from 'react';
import type { AdminUser } from '../types';
import type { HrmsStoreSnapshot, AttendanceStatus } from '../hrTypes';
import { hrApi } from '../hrApi';
import { EmptyResultState } from './AdminVectors';

interface AttendanceViewProps {
  hrData: HrmsStoreSnapshot;
  isAdmin?: boolean;
  currentUser?: AdminUser | null;
  onRefreshHr: () => Promise<void>;
}

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  hrData,
  isAdmin = true,
  currentUser,
  onRefreshHr,
}) => {
  const [subTab, setSubTab] = useState<'muster' | 'regularizations' | 'shifts'>('muster');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [deptFilter, setDeptFilter] = useState('All');
  const [toast, setToast] = useState<string | null>(null);

  // Shift Creation Form
  const [showShiftModal, setShowShiftModal] = useState(false);
  const [shiftForm, setShiftForm] = useState({
    name: '',
    code: '',
    startTime: '10:00',
    endTime: '19:00',
    graceMinutes: 15,
    minHours: 8.5,
    isNightShift: false,
  });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1800);
  };

  const myEmp = currentUser
    ? hrData.employees.find((e) => e.email.toLowerCase() === currentUser.email.toLowerCase()) ||
      hrData.employees[0]
    : hrData.employees[0];

  const activeEmps = hrData.employees.filter((e) => {
    if (e.status === 'Separated') return false;
    if (!isAdmin && myEmp && e.id !== myEmp.id) return false;
    return deptFilter === 'All' || e.department === deptFilter;
  });

  const visibleRegularizations = hrData.attendance.filter((a) => {
    if (!a.regularizationRequest) return false;
    if (!isAdmin && myEmp) {
      return a.employeeId === myEmp.id || (a.employeeName || '').toLowerCase() === (currentUser?.name || '').toLowerCase();
    }
    return true;
  });

  const departments = Array.from(new Set(hrData.employees.map((e) => e.department)));

  const pendingRegularizations = hrData.attendance.filter(
    (a) => a.regularizationRequest?.status === 'Pending'
  );

  const getBadgeStyle = (status: AttendanceStatus) => {
    if (status === 'Present' || status === 'On-Set' || status === 'Regularized') return 'green';
    if (status === 'Late' || status === 'Half-Day') return 'amber';
    if (status === 'WFH' || status === 'On Leave') return 'blue';
    return 'red';
  };

  const handleMarkStatus = async (empId: string, status: AttendanceStatus) => {
    const emp = hrData.employees.find((e) => e.id === empId);
    if (!emp) return;
    await hrApi.markAttendance({
      employeeId: emp.id,
      employeeName: emp.fullName,
      employeeCode: emp.employeeCode,
      department: emp.department,
      date: selectedDate,
      status,
      clockIn: status === 'Absent' || status === 'On Leave' ? '' : '09:30 AM',
      clockOut: status === 'Absent' || status === 'On Leave' ? '' : '06:30 PM',
      workHours: status === 'Half-Day' ? 4.5 : status === 'Absent' || status === 'On Leave' ? 0 : 9.0,
      location: status === 'WFH' ? 'Remote WFH' : status === 'On-Set' ? 'On-Set Call Sheet' : emp.workLocation,
      shiftName: emp.shiftName,
    });
    await onRefreshHr();
    notify(`Updated ${emp.fullName} attendance to ${status}`);
  };

  const handleCreateShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shiftForm.name || !shiftForm.code) return;
    await hrApi.createShift(shiftForm);
    await onRefreshHr();
    setShowShiftModal(false);
    setShiftForm({ name: '', code: '', startTime: '10:00', endTime: '19:00', graceMinutes: 15, minHours: 8.5, isNightShift: false });
    notify('New shift policy created!');
  };

  return (
    <div className="adm-view-container">
      <div className="adm-view-header">
        <div className="adm-view-title">
          <h1>Time, Attendance & Shift Roster</h1>
          <p>
            {isAdmin
              ? 'Monitor live studio punches, handle regularization requests, and configure flexible shift rosters.'
              : 'Track your daily attendance logs, work mode punches, and studio shift timings.'}
          </p>
        </div>
        {isAdmin && (
          <button className="adm-btn adm-btn-primary" onClick={() => setShowShiftModal(true)}>
            + Create Studio Shift
          </button>
        )}
      </div>

      {toast && <div className="hr-toast-banner">✓ {toast}</div>}

      <div className="adm-tabs">
        <button className={`adm-tab-btn ${subTab === 'muster' ? 'active' : ''}`} onClick={() => setSubTab('muster')}>
          Daily Attendance Muster
        </button>
        <button className={`adm-tab-btn ${subTab === 'regularizations' ? 'active' : ''}`} onClick={() => setSubTab('regularizations')}>
          Regularization Queue ({pendingRegularizations.length})
        </button>
        <button className={`adm-tab-btn ${subTab === 'shifts' ? 'active' : ''}`} onClick={() => setSubTab('shifts')}>
          Shift & Roster Policies ({hrData.shifts.length})
        </button>
      </div>

      {/* TAB 1: DAILY MUSTER */}
      {subTab === 'muster' && (
        <>
          <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
            <div>
              <label className="adm-form-label" style={{ marginBottom: '4px' }}>
                Muster Date
              </label>
              <input
                type="date"
                className="adm-input"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>
            <div>
              <label className="adm-form-label" style={{ marginBottom: '4px' }}>
                Department
              </label>
              <select className="adm-select" value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
                <option value="All">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="adm-card">
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Shift Policy</th>
                    <th>Clock In / Out</th>
                    <th>Total Hours</th>
                    <th>Location Mode</th>
                    <th>Status</th>
                    <th>{isAdmin ? 'Admin Override' : 'Quick Punch'}</th>
                  </tr>
                </thead>
                <tbody>
                  {activeEmps.length === 0 ? (
                    <tr>
                      <td colSpan={7}>
                        <EmptyResultState compact title="No attendance records" subtitle="No active crew match the selected filter." />
                      </td>
                    </tr>
                  ) : (
                    activeEmps.map((emp) => {
                      const log = hrData.attendance.find((a) => a.employeeId === emp.id && a.date === selectedDate);
                      const status = log?.status || 'Absent';
                      return (
                        <tr key={emp.id}>
                          <td>
                            <strong>{emp.fullName}</strong>
                            <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>
                              {emp.employeeCode} • {emp.department}
                            </div>
                          </td>
                          <td>{emp.shiftName}</td>
                          <td>
                            {log?.clockIn ? (
                              <span>
                                {log.clockIn} → {log.clockOut || 'Working...'}
                              </span>
                            ) : (
                              <span style={{ color: 'var(--adm-text-subtle)' }}>No Punch</span>
                            )}
                          </td>
                          <td style={{ fontWeight: 700 }}>{log?.workHours ? `${log.workHours} hrs` : '0.0 hrs'}</td>
                          <td>{log?.location || emp.workLocation}</td>
                          <td>
                            <span className={`hr-kpi-pill ${getBadgeStyle(status)}`}>{status}</span>
                          </td>
                          <td>
                            {isAdmin ? (
                              <select
                                className="adm-select"
                                style={{ padding: '5px 8px', fontSize: '12px', width: '130px' }}
                                value={status}
                                onChange={(e) => handleMarkStatus(emp.id, e.target.value as AttendanceStatus)}
                              >
                                <option value="Present">Present</option>
                                <option value="On-Set">On-Set Shoot</option>
                                <option value="WFH">WFH</option>
                                <option value="Late">Late</option>
                                <option value="Half-Day">Half-Day</option>
                                <option value="On Leave">On Leave</option>
                                <option value="Absent">Absent</option>
                                <option value="Regularized">Regularized</option>
                              </select>
                            ) : (
                              <button
                                className="adm-btn adm-btn-secondary"
                                style={{ padding: '5px 10px', fontSize: '12px' }}
                                onClick={() => handleMarkStatus(emp.id, 'Present')}
                              >
                                {log?.clockIn ? 'Update Punch' : 'Check In'}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: REGULARIZATIONS */}
      {subTab === 'regularizations' && (
        <div className="adm-card">
          <div className="adm-card-header">
            <h3>Attendance Regularization Requests</h3>
          </div>
          <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {visibleRegularizations.length === 0 ? (
              <EmptyResultState
                compact
                title="No regularization requests"
                subtitle="No punch correction requests found."
              />
            ) : (
              visibleRegularizations.map((att) => (
                  <div key={att.id} className="hr-inbox-row">
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <strong>{att.employeeName}</strong>
                        <span className="hr-kpi-pill blue">{att.date}</span>
                        <span
                          className={`hr-kpi-pill ${
                            att.regularizationRequest?.status === 'Approved'
                              ? 'green'
                              : att.regularizationRequest?.status === 'Rejected'
                              ? 'red'
                              : 'amber'
                          }`}
                        >
                          {att.regularizationRequest?.status}
                        </span>
                      </div>
                      <div style={{ fontSize: '12.5px', color: 'var(--adm-text-muted)', marginTop: '4px' }}>
                        Requested Shift: {att.regularizationRequest?.requestedClockIn} to{' '}
                        {att.regularizationRequest?.requestedClockOut} • Reason: "{att.regularizationRequest?.reason}"
                      </div>
                    </div>

                    {isAdmin && att.regularizationRequest?.status === 'Pending' && (
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          className="adm-btn-approve"
                          onClick={async () => {
                            await hrApi.decideRegularization(att.id, 'Approved');
                            await onRefreshHr();
                            notify(`Approved regularization for ${att.employeeName}`);
                          }}
                        >
                          ✓ Approve Punch
                        </button>
                        <button
                          className="adm-btn-reject"
                          onClick={async () => {
                            await hrApi.decideRegularization(att.id, 'Rejected');
                            await onRefreshHr();
                            notify(`Declined regularization for ${att.employeeName}`);
                          }}
                        >
                          ✕ Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SHIFTS */}
      {subTab === 'shifts' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
          {hrData.shifts.map((shift) => {
            const assigned = hrData.employees.filter((e) => e.shiftId === shift.id || e.shiftName === shift.name).length;
            return (
              <div key={shift.id} className="adm-card" style={{ padding: '20px', marginBottom: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <span className="hr-kpi-pill blue">{shift.code}</span>
                  <span className={`hr-kpi-pill ${shift.isNightShift ? 'amber' : 'green'}`}>
                    {shift.isNightShift ? 'Night / Late Shift' : 'Day Shift'}
                  </span>
                </div>
                <h3 style={{ margin: '0 0 6px', fontSize: '16px' }}>{shift.name}</h3>
                <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--adm-primary)', marginBottom: '12px' }}>
                  {shift.startTime} — {shift.endTime} ({shift.minHours} hrs/day)
                </div>
                <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span>Grace Period: {shift.graceMinutes} mins</span>
                  <span>Week Offs: {shift.weekOffs.join(', ')}</span>
                  <span>Assigned Crew: {assigned} Employees</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE SHIFT MODAL */}
      {showShiftModal && (
        <div className="adm-modal-backdrop" onClick={() => setShowShiftModal(false)}>
          <div className="adm-modal-panel" style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h2>Create New Studio Shift</h2>
              <button className="adm-drawer-close" onClick={() => setShowShiftModal(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateShift}>
              <div className="adm-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="adm-form-label">Shift Name *</label>
                    <input
                      className="adm-input"
                      placeholder="e.g. Afternoon Studio"
                      value={shiftForm.name}
                      onChange={(e) => setShiftForm({ ...shiftForm, name: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="adm-form-label">Code *</label>
                    <input
                      className="adm-input"
                      placeholder="AFS"
                      value={shiftForm.code}
                      onChange={(e) => setShiftForm({ ...shiftForm, code: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="adm-form-label">Start Time</label>
                    <input
                      type="time"
                      className="adm-input"
                      value={shiftForm.startTime}
                      onChange={(e) => setShiftForm({ ...shiftForm, startTime: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="adm-form-label">End Time</label>
                    <input
                      type="time"
                      className="adm-input"
                      value={shiftForm.endTime}
                      onChange={(e) => setShiftForm({ ...shiftForm, endTime: e.target.value })}
                    />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="adm-form-label">Grace Minutes</label>
                    <input
                      type="number"
                      className="adm-input"
                      value={shiftForm.graceMinutes}
                      onChange={(e) => setShiftForm({ ...shiftForm, graceMinutes: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="adm-form-label">Min Hours</label>
                    <input
                      type="number"
                      step="0.5"
                      className="adm-input"
                      value={shiftForm.minHours}
                      onChange={(e) => setShiftForm({ ...shiftForm, minHours: Number(e.target.value) })}
                    />
                  </div>
                </div>
              </div>
              <div className="adm-modal-footer">
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setShowShiftModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="adm-btn adm-btn-primary">
                  Save Shift Policy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
