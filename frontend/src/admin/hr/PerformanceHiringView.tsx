import React, { useState } from 'react';
import type { AdminUser } from '../types';
import type { HrmsStoreSnapshot, HrAppraisal, CandidateStage } from '../hrTypes';
import { hrApi } from '../hrApi';
import { Star } from 'lucide-react';
import { EmptyResultState } from './AdminVectors';

interface PerformanceHiringViewProps {
  hrData: HrmsStoreSnapshot;
  isAdmin?: boolean;
  currentUser?: AdminUser | null;
  onRefreshHr: () => Promise<void>;
}

const ATS_STAGES: CandidateStage[] = [
  'Applied',
  'Screening',
  'Technical Round',
  'Final Interview',
  'Offer Released',
  'Hired',
];

export const PerformanceHiringView: React.FC<PerformanceHiringViewProps> = ({
  hrData,
  isAdmin = true,
  currentUser,
  onRefreshHr,
}) => {
  const [subTab, setSubTab] = useState<'okrs' | 'appraisals' | 'ats' | 'jobs'>('okrs');
  const [toast, setToast] = useState<string | null>(null);

  // OKR Modal
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [goalForm, setGoalForm] = useState({
    employeeId: hrData.employees[0]?.id || '',
    title: '',
    category: 'OKR' as 'OKR' | 'KRA' | 'KPI' | 'Skill',
    targetMetric: '100% On-Time',
    weightage: 25,
    dueDate: '2026-12-31',
  });

  // Appraisal Calibration Modal
  const [editingAppraisal, setEditingAppraisal] = useState<HrAppraisal | null>(null);

  // Job & Candidate Modals
  const [showJobModal, setShowJobModal] = useState(false);
  const [jobForm, setJobForm] = useState({
    title: '',
    department: 'Direction & Production',
    location: 'Mumbai Studio HQ',
    salaryRange: '₹12L - ₹18L PA',
    openings: 1,
    priority: 'High' as 'High' | 'Medium' | 'Low',
  });

  const [showCandModal, setShowCandModal] = useState(false);
  const [candForm, setCandForm] = useState({
    jobId: hrData.jobs[0]?.id || '',
    name: '',
    email: '',
    phone: '',
    experienceYears: 4,
    currentCompany: '',
    expectedCtc: 1400000,
    notes: '',
  });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1800);
  };

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const emp = hrData.employees.find((x) => x.id === goalForm.employeeId);
    if (!emp || !goalForm.title) return;
    await hrApi.createGoal({
      employeeId: emp.id,
      employeeName: emp.fullName,
      department: emp.department,
      title: goalForm.title,
      category: goalForm.category,
      targetMetric: goalForm.targetMetric,
      weightage: Number(goalForm.weightage),
      dueDate: goalForm.dueDate,
      progress: 0,
    });
    await onRefreshHr();
    setShowGoalModal(false);
    setGoalForm({ ...goalForm, title: '' });
    notify(`Assigned OKR to ${emp.fullName}`);
  };

  const handleSaveAppraisal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAppraisal) return;
    await hrApi.updateAppraisal(editingAppraisal.id, editingAppraisal);
    await onRefreshHr();
    setEditingAppraisal(null);
    notify('Saved appraisal calibration!');
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobForm.title) return;
    await hrApi.createJob(jobForm);
    await onRefreshHr();
    setShowJobModal(false);
    setJobForm({ ...jobForm, title: '' });
    notify('Published new job requisition!');
  };

  const handleCreateCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    const job = hrData.jobs.find((j) => j.id === candForm.jobId);
    if (!candForm.name || !candForm.email) return;
    await hrApi.createCandidate({
      ...candForm,
      jobTitle: job?.title || 'Creative Specialist',
    });
    await onRefreshHr();
    setShowCandModal(false);
    setCandForm({ ...candForm, name: '', email: '', phone: '', currentCompany: '', notes: '' });
    notify(`Added ${candForm.name} to Hiring Pipeline!`);
  };

  return (
    <div className="adm-view-container">
      <div className="adm-view-header">
        <div className="adm-view-title">
          <h1>{isAdmin ? 'Performance (PMS) & Talent Acquisition (ATS)' : 'My Goals, Appraisals & Internal Referrals'}</h1>
          <p>
            {isAdmin
              ? 'HROne Growth & Recruitment — manage OKRs/KRAs, appraisal increments, interview pipelines & 1-click hire onboarding.'
              : 'Update your OKR milestones, view appraisal status, and refer talent for open studio roles.'}
          </p>
        </div>
        <div className="adm-topbar-actions">
          <button className="adm-btn adm-btn-secondary" onClick={() => setShowGoalModal(true)}>
            + Add OKR / Goal
          </button>
          {isAdmin && (
            <button className="adm-btn adm-btn-secondary" onClick={() => setShowJobModal(true)}>
              + Open Requisition
            </button>
          )}
          <button className="adm-btn adm-btn-primary" onClick={() => setShowCandModal(true)}>
            {isAdmin ? '+ Add Candidate' : '+ Refer Candidate'}
          </button>
        </div>
      </div>

      {toast && <div className="hr-toast-banner">✓ {toast}</div>}

      <div className="adm-tabs">
        <button className={`adm-tab-btn ${subTab === 'okrs' ? 'active' : ''}`} onClick={() => setSubTab('okrs')}>
          OKRs & KRAs ({hrData.goals.length})
        </button>
        <button className={`adm-tab-btn ${subTab === 'appraisals' ? 'active' : ''}`} onClick={() => setSubTab('appraisals')}>
          Appraisal Cycles ({hrData.appraisals.length})
        </button>
        {isAdmin && (
          <button className={`adm-tab-btn ${subTab === 'ats' ? 'active' : ''}`} onClick={() => setSubTab('ats')}>
            Candidate Pipeline Kanban ({hrData.candidates.length})
          </button>
        )}
        <button className={`adm-tab-btn ${subTab === 'jobs' ? 'active' : ''}`} onClick={() => setSubTab('jobs')}>
          {isAdmin ? `Job Requisitions (${hrData.jobs.length})` : `Open Roles & IJP (${hrData.jobs.length})`}
        </button>
      </div>

      {/* TAB 1: OKRS */}
      {subTab === 'okrs' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '20px' }}>
          {hrData.goals.map((g) => (
            <div key={g.id} className="adm-card" style={{ padding: '20px', marginBottom: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span className="hr-kpi-pill blue">
                  {g.category} • {g.weightage}% Weight
                </span>
                <span
                  className={`hr-kpi-pill ${
                    g.status === 'Completed' ? 'green' : g.status === 'At Risk' ? 'red' : 'amber'
                  }`}
                >
                  {g.status}
                </span>
              </div>
              <h3 style={{ margin: '0 0 6px', fontSize: '15px', lineHeight: 1.4 }}>{g.title}</h3>
              <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)', marginBottom: '14px' }}>
                Owner: <strong>{g.employeeName}</strong> • Target: {g.targetMetric} • Due {g.dueDate}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '6px' }}>
                <span>Completion Progress</span>
                <strong style={{ color: 'var(--adm-primary)' }}>{g.progress}%</strong>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={g.progress}
                style={{ width: '100%', accentColor: 'var(--adm-primary)', cursor: 'pointer' }}
                onChange={async (e) => {
                  const val = Number(e.target.value);
                  await hrApi.updateGoal(g.id, { progress: val });
                  await onRefreshHr();
                }}
              />
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: APPRAISALS */}
      {subTab === 'appraisals' && (
        <div className="adm-card">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Self / Mgr Rating</th>
                  <th>Rating Band</th>
                  <th>Increment & Promo</th>
                  <th>Stage</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {hrData.appraisals.map((ap) => (
                  <tr key={ap.id}>
                    <td>
                      <strong>{ap.employeeName}</strong>
                      <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>
                        {ap.designation} • {ap.department}
                      </div>
                    </td>
                    <td>
                      Self: <strong>{ap.selfRating}</strong> / Mgr: <strong style={{ color: 'var(--adm-primary)' }}>{ap.managerRating}</strong>
                    </td>
                    <td>
                      <span className="hr-kpi-pill green">{ap.ratingBand}</span>
                    </td>
                    <td>
                      <strong>+{ap.incrementPct}% CTC</strong>
                      {ap.recommendedPromotion && (
                        <div style={{ fontSize: '11.5px', color: '#a855f7', fontWeight: 600 }}>
                          ↑ {ap.recommendedPromotion}
                        </div>
                      )}
                    </td>
                    <td>
                      <span className="hr-kpi-pill blue">{ap.status}</span>
                    </td>
                    <td>
                      {isAdmin ? (
                        <button
                          className="adm-btn adm-btn-secondary"
                          style={{ padding: '5px 12px', fontSize: '12px' }}
                          onClick={() => setEditingAppraisal(ap)}
                        >
                          Calibrate
                        </button>
                      ) : (
                        <span style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>Reviewed by HR</span>
                      )}
                    </td>
                  </tr>
                ))}
                {hrData.appraisals.length === 0 && (
                  <tr>
                    <td colSpan={6}>
                      <EmptyResultState compact title="No appraisals yet" subtitle="Your appraisal cycle reviews will appear here." />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: ATS CANDIDATE KANBAN (ADMIN ONLY) */}
      {isAdmin && subTab === 'ats' && (
        <div className="hr-kanban-board">
          {ATS_STAGES.map((stage) => {
            const stageCandidates = hrData.candidates.filter((c) => c.stage === stage);
            const nextStageIdx = ATS_STAGES.indexOf(stage) + 1;
            const nextStage = ATS_STAGES[nextStageIdx];
            return (
              <div key={stage} className="hr-kanban-col">
                <div className="hr-kanban-col-header">
                  <span>{stage}</span>
                  <span className="hr-kpi-pill blue">{stageCandidates.length}</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {stageCandidates.map((cand) => (
                    <div key={cand.id} className="hr-kanban-card">
                      <div style={{ fontWeight: 700, fontSize: '13.5px' }}>{cand.name}</div>
                      <div style={{ fontSize: '11.5px', color: 'var(--adm-primary)', marginTop: '2px' }}>
                        {cand.jobTitle}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--adm-text-muted)', marginTop: '6px', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
                        <span>{cand.experienceYears}y exp • {cand.currentCompany || 'Portfolio Candidate'} •</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                          <Star size={12} strokeWidth={2} fill="#f59e0b" color="#f59e0b" />
                          {cand.rating}/5
                        </span>
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--adm-text-subtle)', marginTop: '4px' }}>
                        Exp CTC: ₹{Math.round(cand.expectedCtc / 100000)}L • NP: {cand.noticePeriodDays}d
                      </div>

                      <div style={{ display: 'flex', gap: '6px', marginTop: '10px', flexWrap: 'wrap' }}>
                        {nextStage && stage !== 'Hired' && (
                          <button
                            className="adm-btn adm-btn-secondary"
                            style={{ padding: '4px 8px', fontSize: '11px', flex: 1, justifyContent: 'center' }}
                            onClick={async () => {
                              await hrApi.updateCandidate(cand.id, { stage: nextStage });
                              await onRefreshHr();
                              notify(`Moved ${cand.name} to ${nextStage}`);
                            }}
                          >
                            Move to {nextStage}
                          </button>
                        )}
                        {(stage === 'Offer Released' || stage === 'Final Interview') && (
                          <button
                            className="adm-btn-approve"
                            style={{ padding: '4px 8px', fontSize: '11px' }}
                            onClick={async () => {
                              const newEmp = await hrApi.convertCandidateToEmployee(cand);
                              await onRefreshHr();
                              notify(`Hired ${cand.name} & created Employee ${newEmp.employeeCode}!`);
                            }}
                          >
                            ✓ Hire & Onboard
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {stageCandidates.length === 0 && (
                    <div style={{ fontSize: '11.5px', color: 'var(--adm-text-subtle)', textAlign: 'center', padding: '16px 6px' }}>
                      No candidates
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 4: JOB REQUISITIONS */}
      {subTab === 'jobs' && (
        <div className="adm-card">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Req Code & Role</th>
                  <th>Department & Location</th>
                  <th>Openings</th>
                  <th>Budget CTC</th>
                  <th>Hiring Manager</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {hrData.jobs.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <EmptyResultState compact title="No open positions" subtitle="No job requisitions match your query." />
                    </td>
                  </tr>
                ) : (
                  hrData.jobs.map((job) => (
                    <tr key={job.id}>
                      <td>
                        <strong>{job.title}</strong>
                        <div style={{ fontSize: '11.5px', color: 'var(--adm-primary)' }}>{job.jobCode}</div>
                      </td>
                      <td>
                        <div>{job.department}</div>
                        <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>{job.location}</div>
                      </td>
                      <td>{job.openings} Position(s)</td>
                      <td style={{ fontWeight: 600 }}>{job.salaryRange}</td>
                      <td>{job.hiringManager}</td>
                      <td>
                        <span className={`hr-kpi-pill ${job.status === 'Open' ? 'green' : 'amber'}`}>{job.status}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ASSIGN GOAL MODAL */}
      {showGoalModal && (
        <div className="adm-modal-backdrop" onClick={() => setShowGoalModal(false)}>
          <div className="adm-modal-panel" style={{ maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h2>Assign OKR / KRA Goal</h2>
              <button className="adm-drawer-close" onClick={() => setShowGoalModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateGoal}>
              <div className="adm-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label className="adm-form-label">Employee</label>
                  <select
                    className="adm-select"
                    value={goalForm.employeeId}
                    disabled={!isAdmin}
                    onChange={(e) => setGoalForm({ ...goalForm, employeeId: e.target.value })}
                  >
                    {(isAdmin
                      ? hrData.employees
                      : hrData.employees.filter((e) =>
                          currentUser?.email ? e.email.toLowerCase() === currentUser.email.toLowerCase() : true
                        )
                    ).map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="adm-form-label">Objective / Goal Title *</label>
                  <input className="adm-input" value={goalForm.title} onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })} required />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="adm-form-label">Type</label>
                    <select className="adm-select" value={goalForm.category} onChange={(e) => setGoalForm({ ...goalForm, category: e.target.value as any })}>
                      <option value="OKR">OKR</option>
                      <option value="KRA">KRA</option>
                      <option value="KPI">KPI</option>
                      <option value="Skill">Skill</option>
                    </select>
                  </div>
                  <div>
                    <label className="adm-form-label">Weightage %</label>
                    <input type="number" className="adm-input" value={goalForm.weightage} onChange={(e) => setGoalForm({ ...goalForm, weightage: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label className="adm-form-label">Due Date</label>
                    <input type="date" className="adm-input" value={goalForm.dueDate} onChange={(e) => setGoalForm({ ...goalForm, dueDate: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="adm-modal-footer">
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setShowGoalModal(false)}>Cancel</button>
                <button type="submit" className="adm-btn adm-btn-primary">Assign Goal</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CALIBRATE APPRAISAL MODAL */}
      {editingAppraisal && (
        <div className="adm-modal-backdrop" onClick={() => setEditingAppraisal(null)}>
          <div className="adm-modal-panel" style={{ maxWidth: '520px' }} onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h2>Calibrate Appraisal — {editingAppraisal.employeeName}</h2>
              <button className="adm-drawer-close" onClick={() => setEditingAppraisal(null)}>✕</button>
            </div>
            <form onSubmit={handleSaveAppraisal}>
              <div className="adm-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="adm-form-label">Manager Rating (out of 5)</label>
                    <input
                      type="number"
                      step="0.1"
                      max="5"
                      min="1"
                      className="adm-input"
                      value={editingAppraisal.managerRating}
                      onChange={(e) =>
                        setEditingAppraisal({
                          ...editingAppraisal,
                          managerRating: Number(e.target.value),
                          finalRating: Number(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="adm-form-label">Increment %</label>
                    <input
                      type="number"
                      className="adm-input"
                      value={editingAppraisal.incrementPct}
                      onChange={(e) => setEditingAppraisal({ ...editingAppraisal, incrementPct: Number(e.target.value) })}
                    />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="adm-form-label">Rating Band</label>
                    <select
                      className="adm-select"
                      value={editingAppraisal.ratingBand}
                      onChange={(e) => setEditingAppraisal({ ...editingAppraisal, ratingBand: e.target.value as any })}
                    >
                      <option value="Top Talent">Top Talent</option>
                      <option value="Exceeds Expectations">Exceeds Expectations</option>
                      <option value="Meets Expectations">Meets Expectations</option>
                      <option value="Needs Improvement">Needs Improvement</option>
                    </select>
                  </div>
                  <div>
                    <label className="adm-form-label">Status</label>
                    <select
                      className="adm-select"
                      value={editingAppraisal.status}
                      onChange={(e) => setEditingAppraisal({ ...editingAppraisal, status: e.target.value as any })}
                    >
                      <option value="Manager Review">Manager Review</option>
                      <option value="HR Calibration">HR Calibration</option>
                      <option value="Finalized">Finalized</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="adm-form-label">Promotion Title (Optional)</label>
                  <input
                    className="adm-input"
                    value={editingAppraisal.recommendedPromotion}
                    onChange={(e) => setEditingAppraisal({ ...editingAppraisal, recommendedPromotion: e.target.value })}
                  />
                </div>
                <div>
                  <label className="adm-form-label">Feedback</label>
                  <textarea
                    rows={3}
                    className="adm-textarea"
                    value={editingAppraisal.managerFeedback}
                    onChange={(e) => setEditingAppraisal({ ...editingAppraisal, managerFeedback: e.target.value })}
                  />
                </div>
              </div>
              <div className="adm-modal-footer">
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setEditingAppraisal(null)}>Cancel</button>
                <button type="submit" className="adm-btn adm-btn-primary">Save Calibration</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OPEN JOB MODAL */}
      {showJobModal && (
        <div className="adm-modal-backdrop" onClick={() => setShowJobModal(false)}>
          <div className="adm-modal-panel" style={{ maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h2>Create Job Requisition</h2>
              <button className="adm-drawer-close" onClick={() => setShowJobModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateJob}>
              <div className="adm-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label className="adm-form-label">Role Title *</label>
                  <input className="adm-input" value={jobForm.title} onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })} required />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="adm-form-label">Department</label>
                    <input className="adm-input" value={jobForm.department} onChange={(e) => setJobForm({ ...jobForm, department: e.target.value })} />
                  </div>
                  <div>
                    <label className="adm-form-label">Salary Range</label>
                    <input className="adm-input" value={jobForm.salaryRange} onChange={(e) => setJobForm({ ...jobForm, salaryRange: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="adm-modal-footer">
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setShowJobModal(false)}>Cancel</button>
                <button type="submit" className="adm-btn adm-btn-primary">Open Role</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD CANDIDATE MODAL */}
      {showCandModal && (
        <div className="adm-modal-backdrop" onClick={() => setShowCandModal(false)}>
          <div className="adm-modal-panel" style={{ maxWidth: '520px' }} onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h2>Add Candidate to ATS Pipeline</h2>
              <button className="adm-drawer-close" onClick={() => setShowCandModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateCandidate}>
              <div className="adm-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label className="adm-form-label">Job Requisition</label>
                  <select className="adm-select" value={candForm.jobId} onChange={(e) => setCandForm({ ...candForm, jobId: e.target.value })}>
                    {hrData.jobs.map((j) => <option key={j.id} value={j.id}>{j.title} ({j.jobCode})</option>)}
                  </select>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="adm-form-label">Candidate Name *</label>
                    <input className="adm-input" value={candForm.name} onChange={(e) => setCandForm({ ...candForm, name: e.target.value })} required />
                  </div>
                  <div>
                    <label className="adm-form-label">Email *</label>
                    <input type="email" className="adm-input" value={candForm.email} onChange={(e) => setCandForm({ ...candForm, email: e.target.value })} required />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="adm-form-label">Current Studio / Company</label>
                    <input className="adm-input" value={candForm.currentCompany} onChange={(e) => setCandForm({ ...candForm, currentCompany: e.target.value })} />
                  </div>
                  <div>
                    <label className="adm-form-label">Expected CTC (INR)</label>
                    <input type="number" className="adm-input" value={candForm.expectedCtc} onChange={(e) => setCandForm({ ...candForm, expectedCtc: Number(e.target.value) })} />
                  </div>
                </div>
              </div>
              <div className="adm-modal-footer">
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setShowCandModal(false)}>Cancel</button>
                <button type="submit" className="adm-btn adm-btn-primary">Add to Pipeline</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
