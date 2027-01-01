import React, { useState } from 'react';
import type { AdminUser } from '../types';
import type { HrmsStoreSnapshot, HrPayrollRun, HrPayrollEntry } from '../hrTypes';
import { hrApi } from '../hrApi';
import { Zap, Lock, FileText, Printer } from 'lucide-react';
import { EmptyResultState } from './AdminVectors';

interface PayrollViewProps {
  hrData: HrmsStoreSnapshot;
  isAdmin?: boolean;
  currentUser?: AdminUser | null;
  onRefreshHr: () => Promise<void>;
}

const formatInr = (val: number) => `₹${Math.round(val).toLocaleString('en-IN')}`;

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const PayrollView: React.FC<PayrollViewProps> = ({
  hrData,
  isAdmin = true,
  currentUser,
  onRefreshHr,
}) => {
  const [subTab, setSubTab] = useState<'runs' | 'ctc' | 'expenses'>('runs');
  const [selectedRunId, setSelectedRunId] = useState<string>(hrData.payrollRuns[0]?.id || '');
  const [payslipEntry, setPayslipEntry] = useState<{ run: HrPayrollRun; entry: HrPayrollEntry } | null>(null);
  const [showRunModal, setShowRunModal] = useState(false);
  const [runMonth, setRunMonth] = useState<number>(new Date().getMonth() + 1);
  const [runYear, setRunYear] = useState<number>(new Date().getFullYear());
  const [bonusMap, setBonusMap] = useState<Record<string, number>>({});
  const [showExpenseModal, setShowExpenseModal] = useState(false);

  const myEmp = currentUser
    ? hrData.employees.find((e) => e.email.toLowerCase() === currentUser.email.toLowerCase()) ||
      hrData.employees[0]
    : hrData.employees[0];
  const matchedSelfByEmail = currentUser
    ? hrData.employees.find((e) => e.email.toLowerCase() === currentUser.email.toLowerCase())
    : undefined;

  const [expForm, setExpForm] = useState({
    employeeId: myEmp?.id || hrData.employees[0]?.id || '',
    title: '',
    category: 'Travel & Shoot' as any,
    amount: 2500,
    expenseDate: new Date().toISOString().split('T')[0],
    receiptRef: '',
    description: '',
  });
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1800);
  };

  const activeRun = hrData.payrollRuns.find((r) => r.id === selectedRunId) || hrData.payrollRuns[0];
  const visibleRunEntries = activeRun
    ? isAdmin
      ? activeRun.entries
      : activeRun.entries.filter((en) =>
          matchedSelfByEmail
            ? en.employeeId === matchedSelfByEmail.id
            : currentUser?.name
            ? en.employeeName.toLowerCase() === currentUser.name.toLowerCase()
            : true
        )
    : [];
  const visibleExpenses = isAdmin
    ? hrData.expenses
    : hrData.expenses.filter((ex) =>
        matchedSelfByEmail
          ? ex.employeeId === matchedSelfByEmail.id
          : currentUser?.name
          ? ex.employeeName.toLowerCase() === currentUser.name.toLowerCase()
          : false
      );

  const handleRunPayroll = async (e: React.FormEvent) => {
    e.preventDefault();
    const createdRun = await hrApi.runPayroll(runMonth, runYear, bonusMap);
    await onRefreshHr();
    setSelectedRunId(createdRun.id);
    setShowRunModal(false);
    setBonusMap({});
    notify(`Generated payroll sheet for ${createdRun.label}!`);
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const emp = hrData.employees.find((x) => x.id === expForm.employeeId);
    if (!emp || !expForm.title) return;
    await hrApi.createExpense({
      employeeId: emp.id,
      employeeName: emp.fullName,
      department: emp.department,
      title: expForm.title,
      category: expForm.category,
      amount: Number(expForm.amount),
      expenseDate: expForm.expenseDate,
      receiptRef: expForm.receiptRef,
      description: expForm.description,
    });
    await onRefreshHr();
    setShowExpenseModal(false);
    setExpForm({ ...expForm, title: '', receiptRef: '', description: '' });
    notify('Submitted expense claim for approval!');
  };

  return (
    <div className="adm-view-container">
      <div className="adm-view-header">
        <div className="adm-view-title">
          <h1>{isAdmin ? 'Payroll, Statutory & Expense Claims' : 'My Payslips, Salary & Expense Claims'}</h1>
          <p>
            {isAdmin
              ? 'HROne Automated Payroll Engine — compute LOP, PF/PT/TDS deductions, disburse salaries, generate payslips & settle claims.'
              : 'View your monthly payslips, compensation breakdown, and submit shoot or travel expense reimbursements.'}
          </p>
        </div>
        <div className="adm-topbar-actions">
          <button className="adm-btn adm-btn-secondary" onClick={() => setShowExpenseModal(true)}>
            + Add Expense Claim
          </button>
          {isAdmin && (
            <button className="adm-btn adm-btn-primary" onClick={() => setShowRunModal(true)}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Zap size={15} strokeWidth={2} />
                Run Monthly Payroll
              </span>
            </button>
          )}
        </div>
      </div>

      {toast && <div className="hr-toast-banner">✓ {toast}</div>}

      <div className="adm-tabs">
        <button className={`adm-tab-btn ${subTab === 'runs' ? 'active' : ''}`} onClick={() => setSubTab('runs')}>
          {isAdmin ? `Payroll Runs & Payslips (${hrData.payrollRuns.length})` : `My Payslips (${hrData.payrollRuns.length})`}
        </button>
        {isAdmin && (
          <button className={`adm-tab-btn ${subTab === 'ctc' ? 'active' : ''}`} onClick={() => setSubTab('ctc')}>
            Salary Structures & CTC
          </button>
        )}
        <button className={`adm-tab-btn ${subTab === 'expenses' ? 'active' : ''}`} onClick={() => setSubTab('expenses')}>
          {isAdmin
            ? `Expense Claims (${hrData.expenses.filter((x) => x.status === 'Pending').length} Pending)`
            : `My Expenses (${visibleExpenses.length})`}
        </button>
      </div>

      {/* TAB 1: PAYROLL RUNS */}
      {subTab === 'runs' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Cycle Selector & KPI Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {hrData.payrollRuns.map((run) => (
                <button
                  key={run.id}
                  className={`adm-btn ${activeRun?.id === run.id ? 'adm-btn-primary' : 'adm-btn-secondary'}`}
                  onClick={() => setSelectedRunId(run.id)}
                >
                  {run.label} ({run.status})
                </button>
              ))}
            </div>

            {activeRun && isAdmin && (
              <div style={{ display: 'flex', gap: '8px' }}>
                {activeRun.status !== 'Locked' && activeRun.status !== 'Paid' && (
                  <button
                    className="adm-btn adm-btn-secondary"
                    onClick={async () => {
                      await hrApi.updatePayrollStatus(activeRun.id, 'Locked');
                      await onRefreshHr();
                      notify(`Locked ${activeRun.label} payroll batch`);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <Lock size={14} strokeWidth={2} />
                      Lock Batch
                    </span>
                  </button>
                )}
                {activeRun.status !== 'Paid' && (
                  <button
                    className="adm-btn-approve"
                    onClick={async () => {
                      await hrApi.updatePayrollStatus(activeRun.id, 'Paid');
                      await onRefreshHr();
                      notify(`Marked ${activeRun.label} salaries as Disbursed / Paid!`);
                    }}
                  >
                    ✓ Mark Disbursed (Paid)
                  </button>
                )}
              </div>
            )}
          </div>

          {activeRun && (
            <>
              <div className="adm-kpi-grid" style={{ marginBottom: 0 }}>
                <div className="adm-kpi-card">
                  <div className="adm-kpi-label"><span>Gross Payroll</span></div>
                  <div className="adm-kpi-value">{formatInr(activeRun.totalGross)}</div>
                  <div className="adm-kpi-delta"><span>{activeRun.employeeCount} Employees</span></div>
                </div>
                <div className="adm-kpi-card">
                  <div className="adm-kpi-label"><span>Statutory Deductions (PF/PT/TDS)</span></div>
                  <div className="adm-kpi-value" style={{ color: '#f59e0b' }}>{formatInr(activeRun.totalDeductions)}</div>
                  <div className="adm-kpi-delta" style={{ color: '#f59e0b' }}><span>Compliance Included</span></div>
                </div>
                <div className="adm-kpi-card">
                  <div className="adm-kpi-label"><span>Net Bank Payout</span></div>
                  <div className="adm-kpi-value" style={{ color: 'var(--adm-accent-blue, #055dff)' }}>{formatInr(activeRun.totalNetPay)}</div>
                  <div className="adm-kpi-delta"><span>Status: {activeRun.status}</span></div>
                </div>
              </div>

              <div className="adm-card">
                <div className="adm-table-wrap">
                  <table className="adm-table">
                    <thead>
                      <tr>
                        <th>Employee</th>
                        <th>Paid / LOP Days</th>
                        <th>Gross Earnings</th>
                        <th>Statutory + LOP Ded.</th>
                        <th>Net Payable</th>
                        <th>Bank / PAN</th>
                        <th>Payslip</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleRunEntries.length === 0 ? (
                        <tr>
                          <td colSpan={7}>
                            <EmptyResultState
                              compact
                              title="No payslip entries"
                              subtitle="No payslip records available for this payroll cycle."
                            />
                          </td>
                        </tr>
                      ) : (
                        visibleRunEntries.map((entry) => (
                          <tr key={entry.employeeId}>
                            <td>
                              <strong>{entry.employeeName}</strong>
                              <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>
                                {entry.employeeCode} • {entry.designation}
                              </div>
                            </td>
                            <td>
                              <span>{entry.payableDays} Paid</span>
                              {entry.lopDays > 0 && (
                                <span style={{ color: '#ef4444', marginLeft: '6px', fontWeight: 700 }}>
                                  ({entry.lopDays} LOP)
                                </span>
                              )}
                            </td>
                            <td>
                              {formatInr(entry.grossEarnings)}
                              {(entry.bonus > 0 || entry.reimbursement > 0) && (
                                <div style={{ fontSize: '11px', color: 'var(--adm-accent-blue, #055dff)' }}>
                                  Incl. Bonus/Reimb: {formatInr(entry.bonus + entry.reimbursement)}
                                </div>
                              )}
                            </td>
                            <td style={{ color: '#f59e0b' }}>-{formatInr(entry.totalDeductions)}</td>
                            <td style={{ fontWeight: 800, color: 'var(--adm-accent-blue, #055dff)' }}>{formatInr(entry.netPay)}</td>
                            <td>
                              <div>{entry.bankAccount}</div>
                              <div style={{ fontSize: '11px', color: 'var(--adm-text-subtle)' }}>PAN: {entry.pan}</div>
                            </td>
                            <td>
                              <button
                                className="adm-btn adm-btn-secondary"
                                style={{ padding: '5px 12px', fontSize: '12px' }}
                                onClick={() => setPayslipEntry({ run: activeRun, entry })}
                              >
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                  <FileText size={14} strokeWidth={2} />
                                  View Payslip
                                </span>
                              </button>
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
        </div>
      )}

      {/* TAB 2: SALARY STRUCTURES (ADMIN ONLY) */}
      {isAdmin && subTab === 'ctc' && (
        <div className="adm-card">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Annual CTC</th>
                  <th>Basic (Mo)</th>
                  <th>HRA (Mo)</th>
                  <th>Special Allow.</th>
                  <th>EPF + PT + TDS</th>
                  <th>Est. Take Home</th>
                </tr>
              </thead>
              <tbody>
                {hrData.employees.filter((e) => Boolean(e.salaryStructure)).map((emp) => {
                  const s = emp.salaryStructure;
                  const grossMo = s.basicMonthly + s.hraMonthly + s.specialAllowance;
                  const dedMo = s.pfDeduction + s.professionalTax + s.tdsMonthly;
                  return (
                    <tr key={emp.id}>
                      <td>
                        <strong>{emp.fullName}</strong>
                        <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>
                          {emp.employeeCode} • {emp.department}
                        </div>
                      </td>
                      <td style={{ fontWeight: 700 }}>{formatInr(s.annualCtc)}</td>
                      <td>{formatInr(s.basicMonthly)}</td>
                      <td>{formatInr(s.hraMonthly)}</td>
                      <td>{formatInr(s.specialAllowance)}</td>
                      <td style={{ color: '#f59e0b' }}>-{formatInr(dedMo)}</td>
                      <td style={{ fontWeight: 700, color: 'var(--adm-accent-blue, #055dff)' }}>{formatInr(grossMo - dedMo)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: EXPENSES */}
      {subTab === 'expenses' && (
        <div className="adm-card">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Claim Title & Receipt</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={7}>
                      <EmptyResultState
                        compact
                        title="No expense claims"
                        subtitle="No expense claims submitted yet."
                      />
                    </td>
                  </tr>
                ) : (
                  visibleExpenses.map((exp) => (
                    <tr key={exp.id}>
                      <td>
                        <strong>{exp.employeeName}</strong>
                        <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>{exp.department}</div>
                      </td>
                      <td>
                        <strong>{exp.title}</strong>
                        <div style={{ fontSize: '11.5px', color: 'var(--adm-text-subtle)' }}>
                          Ref: {exp.receiptRef} • {exp.description}
                        </div>
                      </td>
                      <td>
                        <span className="hr-kpi-pill blue">{exp.category}</span>
                      </td>
                      <td>{exp.expenseDate}</td>
                      <td style={{ fontWeight: 700 }}>{formatInr(exp.amount)}</td>
                      <td>
                        <span
                          className={`hr-kpi-pill ${
                            exp.status === 'Reimbursed' || exp.status === 'Approved'
                              ? 'green'
                              : exp.status === 'Rejected'
                              ? 'red'
                              : 'amber'
                          }`}
                        >
                          {exp.status}
                        </span>
                      </td>
                      <td>
                        {isAdmin ? (
                          <div style={{ display: 'flex', gap: '6px' }}>
                            {exp.status === 'Pending' && (
                              <>
                                <button
                                  className="adm-btn-approve"
                                  style={{ padding: '4px 10px', fontSize: '11.5px' }}
                                  onClick={async () => {
                                    await hrApi.decideExpense(exp.id, 'Approved', 'Approved for payout');
                                    await onRefreshHr();
                                    notify(`Approved expense ${exp.title}`);
                                  }}
                                >
                                  Approve
                                </button>
                                <button
                                  className="adm-btn-reject"
                                  style={{ padding: '4px 10px', fontSize: '11.5px' }}
                                  onClick={async () => {
                                    await hrApi.decideExpense(exp.id, 'Rejected', 'Missing invoice');
                                    await onRefreshHr();
                                    notify('Expense rejected');
                                  }}
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            {exp.status === 'Approved' && (
                              <button
                                className="adm-btn adm-btn-primary"
                                style={{ padding: '4px 10px', fontSize: '11.5px' }}
                                onClick={async () => {
                                  await hrApi.decideExpense(exp.id, 'Reimbursed', 'Settled via NEFT');
                                  await onRefreshHr();
                                  notify(`Marked ${exp.title} as Reimbursed`);
                                }}
                              >
                                Mark Reimbursed
                              </button>
                            )}
                          </div>
                        ) : (
                          <span style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>
                            {exp.status === 'Pending' ? 'Awaiting Finance' : exp.status}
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
      )}

      {/* RUN MONTHLY PAYROLL MODAL */}
      {showRunModal && (
        <div className="adm-modal-backdrop" onClick={() => setShowRunModal(false)}>
          <div className="adm-modal-panel" style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h2>Run Monthly Payroll Cycle</h2>
              <button className="adm-drawer-close" onClick={() => setShowRunModal(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleRunPayroll}>
              <div className="adm-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label className="adm-form-label">Pay Month</label>
                    <select className="adm-select" value={runMonth} onChange={(e) => setRunMonth(Number(e.target.value))}>
                      {MONTHS.map((m, idx) => (
                        <option key={m} value={idx + 1}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="adm-form-label">Pay Year</label>
                    <input
                      type="number"
                      className="adm-input"
                      value={runYear}
                      onChange={(e) => setRunYear(Number(e.target.value))}
                    />
                  </div>
                </div>

                <div>
                  <label className="adm-form-label">One-Time Shoot Bonus / Incentives (Optional)</label>
                  <div style={{ maxHeight: '220px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {hrData.employees
                      .filter((e) => e.status !== 'Separated')
                      .map((emp) => (
                        <div
                          key={emp.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '8px 12px',
                            borderRadius: '8px',
                            background: 'var(--adm-surface-light)',
                          }}
                        >
                          <span style={{ fontSize: '13px', fontWeight: 600 }}>
                            {emp.fullName} ({emp.employeeCode})
                          </span>
                          <input
                            type="number"
                            className="adm-input"
                            style={{ width: '130px', padding: '5px 10px' }}
                            placeholder="Bonus ₹0"
                            value={bonusMap[emp.id] || ''}
                            onChange={(e) => setBonusMap({ ...bonusMap, [emp.id]: Number(e.target.value) })}
                          />
                        </div>
                      ))}
                  </div>
                </div>
              </div>
              <div className="adm-modal-footer">
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setShowRunModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="adm-btn adm-btn-primary">
                  Compute & Process Payroll
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BRANDED PAYSLIP MODAL */}
      {payslipEntry && (
        <div className="adm-modal-backdrop" onClick={() => setPayslipEntry(null)}>
          <div className="adm-modal-panel" style={{ maxWidth: '720px' }} onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h2>Payslip — {payslipEntry.run.label}</h2>
              <button className="adm-drawer-close" onClick={() => setPayslipEntry(null)}>
                ✕
              </button>
            </div>
            <div className="adm-modal-body" id="hr-payslip-print">
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid var(--adm-primary)', paddingBottom: '14px', marginBottom: '16px' }}>
                <div>
                  <strong style={{ fontSize: '18px', color: 'var(--adm-primary)' }}>CINECRAFT MEDIA PVT. LTD.</strong>
                  <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                    Film City Production Complex, Mumbai • Payslip for {payslipEntry.run.label}
                  </div>
                </div>
                <span className="hr-kpi-pill green">{payslipEntry.entry.status}</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '12.5px', marginBottom: '18px', padding: '12px', background: 'var(--adm-surface-light)', borderRadius: '8px' }}>
                <div>Employee: <strong>{payslipEntry.entry.employeeName}</strong> ({payslipEntry.entry.employeeCode})</div>
                <div>PAN / Tax ID: <strong>{payslipEntry.entry.pan}</strong></div>
                <div>Designation: {payslipEntry.entry.designation}</div>
                <div>Bank Account: {payslipEntry.entry.bankAccount}</div>
                <div>Department: {payslipEntry.entry.department}</div>
                <div>Payable Days: <strong>{payslipEntry.entry.payableDays}</strong> (LOP: {payslipEntry.entry.lopDays})</div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '18px' }}>
                <div style={{ border: '1px solid var(--adm-border)', borderRadius: '8px', padding: '12px' }}>
                  <h4 style={{ margin: '0 0 10px', color: 'var(--adm-accent-blue, #055dff)' }}>Earnings</h4>
                  <div className="hr-slip-row"><span>Basic Salary</span><span>{formatInr(payslipEntry.entry.basic)}</span></div>
                  <div className="hr-slip-row"><span>House Rent Allowance (HRA)</span><span>{formatInr(payslipEntry.entry.hra)}</span></div>
                  <div className="hr-slip-row"><span>Special Allowance</span><span>{formatInr(payslipEntry.entry.specialAllowance)}</span></div>
                  <div className="hr-slip-row"><span>Bonus / Incentives</span><span>{formatInr(payslipEntry.entry.bonus)}</span></div>
                  <div className="hr-slip-row"><span>Expense Reimbursements</span><span>{formatInr(payslipEntry.entry.reimbursement)}</span></div>
                  <div className="hr-slip-total"><span>Gross Earnings</span><span>{formatInr(payslipEntry.entry.grossEarnings)}</span></div>
                </div>

                <div style={{ border: '1px solid var(--adm-border)', borderRadius: '8px', padding: '12px' }}>
                  <h4 style={{ margin: '0 0 10px', color: '#f59e0b' }}>Deductions</h4>
                  <div className="hr-slip-row"><span>Employee PF Contribution</span><span>{formatInr(payslipEntry.entry.pf)}</span></div>
                  <div className="hr-slip-row"><span>Professional Tax (PT)</span><span>{formatInr(payslipEntry.entry.pt)}</span></div>
                  <div className="hr-slip-row"><span>Income Tax (TDS)</span><span>{formatInr(payslipEntry.entry.tds)}</span></div>
                  <div className="hr-slip-row"><span>LOP Deduction</span><span>{formatInr(payslipEntry.entry.lopDeduction)}</span></div>
                  <div className="hr-slip-total"><span>Total Deductions</span><span>{formatInr(payslipEntry.entry.totalDeductions)}</span></div>
                </div>
              </div>

              <div style={{ padding: '14px 18px', borderRadius: '10px', background: 'rgba(5,93,255,0.12)', border: '1px solid rgba(5,93,255,0.3)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700 }}>Net Salary Disbursed</span>
                <span style={{ fontSize: '20px', fontWeight: 900, color: 'var(--adm-accent-blue, #055dff)' }}>
                  {formatInr(payslipEntry.entry.netPay)}
                </span>
              </div>
            </div>
            <div className="adm-modal-footer">
              <button className="adm-btn adm-btn-secondary" onClick={() => window.print()}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Printer size={15} strokeWidth={2} />
                  Print / Save PDF
                </span>
              </button>
              <button className="adm-btn adm-btn-primary" onClick={() => setPayslipEntry(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD EXPENSE MODAL */}
      {showExpenseModal && (
        <div className="adm-modal-backdrop" onClick={() => setShowExpenseModal(false)}>
          <div className="adm-modal-panel" style={{ maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h2>Submit Shoot / Operational Expense</h2>
              <button className="adm-drawer-close" onClick={() => setShowExpenseModal(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateExpense}>
              <div className="adm-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label className="adm-form-label">Employee</label>
                  <select
                    className="adm-select"
                    value={expForm.employeeId}
                    disabled={!isAdmin}
                    onChange={(e) => setExpForm({ ...expForm, employeeId: e.target.value })}
                  >
                    {(isAdmin ? hrData.employees : hrData.employees.filter((e) => e.id === myEmp?.id)).map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="adm-form-label">Expense Title *</label>
                  <input
                    className="adm-input"
                    placeholder="e.g. Location Rigging Catering"
                    value={expForm.title}
                    onChange={(e) => setExpForm({ ...expForm, title: e.target.value })}
                    required
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="adm-form-label">Category</label>
                    <select
                      className="adm-select"
                      value={expForm.category}
                      onChange={(e) => setExpForm({ ...expForm, category: e.target.value as any })}
                    >
                      <option value="Travel & Shoot">Travel & Shoot</option>
                      <option value="Equipment Rental">Equipment Rental</option>
                      <option value="Meals & Hospitality">Meals & Hospitality</option>
                      <option value="Software & Licenses">Software & Licenses</option>
                      <option value="Medical">Medical</option>
                    </select>
                  </div>
                  <div>
                    <label className="adm-form-label">Amount (INR) *</label>
                    <input
                      type="number"
                      className="adm-input"
                      value={expForm.amount}
                      onChange={(e) => setExpForm({ ...expForm, amount: Number(e.target.value) })}
                      required
                    />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="adm-form-label">Expense Date</label>
                    <input
                      type="date"
                      className="adm-input"
                      value={expForm.expenseDate}
                      onChange={(e) => setExpForm({ ...expForm, expenseDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="adm-form-label">Receipt / Bill Ref</label>
                    <input
                      className="adm-input"
                      placeholder="INV-2026-..."
                      value={expForm.receiptRef}
                      onChange={(e) => setExpForm({ ...expForm, receiptRef: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="adm-modal-footer">
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setShowExpenseModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="adm-btn adm-btn-primary">
                  Submit Claim
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
