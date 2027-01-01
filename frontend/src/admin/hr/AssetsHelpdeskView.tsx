import React, { useState } from 'react';
import type { AdminUser } from '../types';
import type { HrmsStoreSnapshot, HrAsset, HrTicket } from '../hrTypes';
import { hrApi } from '../hrApi';
import { EmptyResultState } from './AdminVectors';

interface AssetsHelpdeskViewProps {
  hrData: HrmsStoreSnapshot;
  isAdmin?: boolean;
  currentUser?: AdminUser | null;
  onRefreshHr: () => Promise<void>;
}

const formatInr = (val: number) => `₹${Math.round(val).toLocaleString('en-IN')}`;

export const AssetsHelpdeskView: React.FC<AssetsHelpdeskViewProps> = ({
  hrData,
  isAdmin = true,
  currentUser,
  onRefreshHr,
}) => {
  const [subTab, setSubTab] = useState<'assets' | 'tickets' | 'policies'>('assets');
  const [toast, setToast] = useState<string | null>(null);

  const myEmp = currentUser
    ? hrData.employees.find((e) => e.email.toLowerCase() === currentUser.email.toLowerCase()) ||
      hrData.employees[0]
    : hrData.employees[0];
  const matchedSelfByEmail = currentUser
    ? hrData.employees.find((e) => e.email.toLowerCase() === currentUser.email.toLowerCase())
    : undefined;
  const visibleAssets = isAdmin
    ? hrData.assets
    : hrData.assets.filter((a) => (matchedSelfByEmail ? a.assignedToId === matchedSelfByEmail.id : true));
  const visibleTickets = isAdmin
    ? hrData.tickets
    : hrData.tickets.filter((t) =>
        matchedSelfByEmail
          ? t.employeeId === matchedSelfByEmail.id
          : currentUser?.name
          ? t.employeeName.toLowerCase() === currentUser.name.toLowerCase()
          : false
      );

  // Add Asset Modal
  const [showAssetModal, setShowAssetModal] = useState(false);
  const [assetForm, setAssetForm] = useState({
    name: '',
    assetTag: '',
    category: 'Laptop' as HrAsset['category'],
    serialNumber: '',
    value: 185000,
    assignedToId: '',
  });

  // Add Ticket Modal
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [ticketForm, setTicketForm] = useState({
    employeeId: myEmp?.id || hrData.employees[0]?.id || '',
    category: 'IT & Hardware' as HrTicket['category'],
    subject: '',
    description: '',
    priority: 'Medium' as HrTicket['priority'],
  });

  // Add Policy Modal
  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [policyForm, setPolicyForm] = useState({
    title: '',
    category: 'Code of Conduct' as any,
    version: 'v1.0',
    summary: '',
  });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1800);
  };

  const handleCreateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetForm.name) return;
    const emp = hrData.employees.find((x) => x.id === assetForm.assignedToId);
    await hrApi.createAsset({
      ...assetForm,
      assignedToName: emp?.fullName || '',
      department: emp?.department || 'IT Vault',
    });
    await onRefreshHr();
    setShowAssetModal(false);
    setAssetForm({ ...assetForm, name: '', assetTag: '', serialNumber: '', assignedToId: '' });
    notify('Added asset to Studio & IT Inventory!');
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const emp = hrData.employees.find((x) => x.id === ticketForm.employeeId);
    if (!ticketForm.subject || !emp) return;
    await hrApi.createTicket({
      employeeId: emp.id,
      employeeName: emp.fullName,
      department: emp.department,
      category: ticketForm.category,
      subject: ticketForm.subject,
      description: ticketForm.description,
      priority: ticketForm.priority,
    });
    await onRefreshHr();
    setShowTicketModal(false);
    setTicketForm({ ...ticketForm, subject: '', description: '' });
    notify('Helpdesk ticket logged!');
  };

  const handleCreatePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!policyForm.title || !policyForm.summary) return;
    await hrApi.createPolicy(policyForm);
    await onRefreshHr();
    setShowPolicyModal(false);
    setPolicyForm({ ...policyForm, title: '', summary: '' });
    notify('Published new HR policy!');
  };

  return (
    <div className="adm-view-container">
      <div className="adm-view-header">
        <div className="adm-view-title">
          <h1>{isAdmin ? 'Assets, Helpdesk & Policy Center' : 'My Assets, Helpdesk & Policies'}</h1>
          <p>
            {isAdmin
              ? 'HROne Operations Desk — allocate cameras/laptops, resolve employee support tickets, and publish company handbooks.'
              : 'View studio gear assigned to you, submit IT/HR helpdesk tickets, and review company handbooks.'}
          </p>
        </div>
        <div className="adm-topbar-actions">
          {isAdmin && (
            <button className="adm-btn adm-btn-secondary" onClick={() => setShowPolicyModal(true)}>
              + Add HR Policy
            </button>
          )}
          <button className="adm-btn adm-btn-secondary" onClick={() => setShowTicketModal(true)}>
            + Log Support Ticket
          </button>
          {isAdmin && (
            <button className="adm-btn adm-btn-primary" onClick={() => setShowAssetModal(true)}>
              + Add Studio Asset
            </button>
          )}
        </div>
      </div>

      {toast && <div className="hr-toast-banner">✓ {toast}</div>}

      <div className="adm-tabs">
        <button className={`adm-tab-btn ${subTab === 'assets' ? 'active' : ''}`} onClick={() => setSubTab('assets')}>
          {isAdmin ? `IT & Gear Inventory (${hrData.assets.length})` : `My Assigned Gear (${visibleAssets.length})`}
        </button>
        <button className={`adm-tab-btn ${subTab === 'tickets' ? 'active' : ''}`} onClick={() => setSubTab('tickets')}>
          {isAdmin
            ? `Employee Helpdesk (${hrData.tickets.filter((t) => t.status === 'Open' || t.status === 'In Progress').length} Open)`
            : `My Tickets (${visibleTickets.length})`}
        </button>
        <button className={`adm-tab-btn ${subTab === 'policies' ? 'active' : ''}`} onClick={() => setSubTab('policies')}>
          Company Policies & Handbooks ({hrData.policies.length})
        </button>
      </div>

      {/* TAB 1: ASSETS */}
      {subTab === 'assets' && (
        <div className="adm-card">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Asset Tag & Item</th>
                  <th>Category & Serial</th>
                  <th>Value</th>
                  <th>Assigned To</th>
                  <th>Status</th>
                  {isAdmin && <th>Reassign / Return</th>}
                </tr>
              </thead>
              <tbody>
                {visibleAssets.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 6 : 5}>
                      <EmptyResultState
                        compact
                        title="No assigned assets"
                        subtitle="Studio equipment or laptops issued to you will appear here."
                      />
                    </td>
                  </tr>
                ) : (
                  visibleAssets.map((ast) => (
                    <tr key={ast.id}>
                      <td>
                        <strong>{ast.name}</strong>
                        <div style={{ fontSize: '11.5px', color: 'var(--adm-primary)', fontWeight: 600 }}>{ast.assetTag}</div>
                      </td>
                      <td>
                        <div>{ast.category}</div>
                        <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>SN: {ast.serialNumber}</div>
                      </td>
                      <td style={{ fontWeight: 600 }}>{formatInr(ast.value)}</td>
                      <td>{ast.assignedToName || <span style={{ color: 'var(--adm-text-subtle)' }}>In Inventory Vault</span>}</td>
                      <td>
                        <span
                          className={`hr-kpi-pill ${
                            ast.status === 'Available' ? 'green' : ast.status === 'Assigned' ? 'blue' : 'amber'
                          }`}
                        >
                          {ast.status}
                        </span>
                      </td>
                      {isAdmin && (
                        <td>
                          <select
                            className="adm-select"
                            style={{ padding: '5px 8px', fontSize: '12px', minWidth: '165px' }}
                            value={ast.assignedToId || ''}
                            onChange={async (e) => {
                              const targetId = e.target.value;
                              const emp = hrData.employees.find((x) => x.id === targetId);
                              await hrApi.assignAsset(ast.id, {
                                assignedToId: targetId,
                                assignedToName: emp?.fullName || '',
                                status: targetId ? 'Assigned' : 'Available',
                              });
                              await onRefreshHr();
                              notify(targetId ? `Assigned ${ast.name} to ${emp?.fullName}` : `Returned ${ast.name} to Vault`);
                            }}
                          >
                            <option value="">Return to Vault (Available)</option>
                            {hrData.employees.map((e) => (
                              <option key={e.id} value={e.id}>
                                Assign: {e.fullName}
                              </option>
                            ))}
                          </select>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: HELPDESK TICKETS */}
      {subTab === 'tickets' && (
        <div className="adm-card">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Ticket # & Subject</th>
                  <th>Employee</th>
                  <th>Category & Priority</th>
                  <th>Status</th>
                  <th>{isAdmin ? 'Quick Resolution' : 'Resolution Note'}</th>
                </tr>
              </thead>
              <tbody>
                {visibleTickets.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <EmptyResultState
                        compact
                        title="No helpdesk tickets"
                        subtitle="No support tickets found. Raise one anytime via + Log Support Ticket."
                      />
                    </td>
                  </tr>
                ) : (
                  visibleTickets.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <strong>{t.subject}</strong>
                        <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>
                          {t.ticketNumber} • {t.description}
                        </div>
                        {t.resolutionNote && (
                          <div style={{ fontSize: '11.5px', color: 'var(--adm-accent-blue, #055dff)', marginTop: '4px' }}>
                            Note: {t.resolutionNote}
                          </div>
                        )}
                      </td>
                      <td>
                        <strong>{t.employeeName}</strong>
                        <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>{t.department}</div>
                      </td>
                      <td>
                        <div>{t.category}</div>
                        <span
                          className={`hr-kpi-pill ${
                            t.priority === 'Urgent' || t.priority === 'High' ? 'red' : 'amber'
                          }`}
                        >
                          {t.priority}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`hr-kpi-pill ${
                            t.status === 'Resolved' || t.status === 'Closed'
                              ? 'green'
                              : t.status === 'In Progress'
                              ? 'blue'
                              : 'amber'
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>
                      <td>
                        {isAdmin ? (
                          <select
                            className="adm-select"
                            style={{ padding: '5px 8px', fontSize: '12px', minWidth: '130px' }}
                            value={t.status}
                            onChange={async (e) => {
                              const nextStatus = e.target.value as HrTicket['status'];
                              await hrApi.updateTicket(t.id, {
                                status: nextStatus,
                                resolutionNote: nextStatus === 'Resolved' ? 'Resolved by HR Operations Desk' : t.resolutionNote,
                              });
                              await onRefreshHr();
                              notify(`Updated ${t.ticketNumber} to ${nextStatus}`);
                            }}
                          >
                            <option value="Open">Open</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Resolved">Resolved</option>
                            <option value="Closed">Closed</option>
                          </select>
                        ) : (
                          <span style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                            {t.resolutionNote || 'Queued with IT / HR Desk'}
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

      {/* TAB 3: POLICIES */}
      {subTab === 'policies' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' }}>
          {hrData.policies.map((pol) => (
            <div key={pol.id} className="adm-card" style={{ padding: '20px', marginBottom: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span className="hr-kpi-pill blue">{pol.category}</span>
                <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--adm-text-subtle)' }}>
                  {pol.version} • Effective {pol.effectiveDate}
                </span>
              </div>
              <h3 style={{ margin: '0 0 8px', fontSize: '15.5px' }}>{pol.title}</h3>
              <p style={{ margin: '0 0 14px', fontSize: '12.5px', color: 'var(--adm-text-muted)', lineHeight: 1.5 }}>
                {pol.summary}
              </p>
              <div style={{ fontSize: '12px', color: 'var(--adm-accent-blue, #055dff)', fontWeight: 600 }}>
                ✓ Acknowledged by {pol.acknowledgedCount} / {pol.totalEmployees} Employees
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ADD ASSET MODAL */}
      {showAssetModal && (
        <div className="adm-modal-backdrop" onClick={() => setShowAssetModal(false)}>
          <div className="adm-modal-panel" style={{ maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h2>Register New IT / Studio Asset</h2>
              <button className="adm-drawer-close" onClick={() => setShowAssetModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateAsset}>
              <div className="adm-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label className="adm-form-label">Asset Name *</label>
                  <input className="adm-input" placeholder="e.g. Sony FX6 Cinema Camera" value={assetForm.name} onChange={(e) => setAssetForm({ ...assetForm, name: e.target.value })} required />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="adm-form-label">Category</label>
                    <select className="adm-select" value={assetForm.category} onChange={(e) => setAssetForm({ ...assetForm, category: e.target.value as any })}>
                      <option value="Laptop">Laptop</option>
                      <option value="Cinema Camera">Cinema Camera</option>
                      <option value="Optics & Lens">Optics & Lens</option>
                      <option value="Monitor">Monitor</option>
                      <option value="Audio Gear">Audio Gear</option>
                      <option value="Access Card">Access Card</option>
                    </select>
                  </div>
                  <div>
                    <label className="adm-form-label">Asset Value (INR)</label>
                    <input type="number" className="adm-input" value={assetForm.value} onChange={(e) => setAssetForm({ ...assetForm, value: Number(e.target.value) })} />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="adm-form-label">Serial Number</label>
                    <input className="adm-input" value={assetForm.serialNumber} onChange={(e) => setAssetForm({ ...assetForm, serialNumber: e.target.value })} />
                  </div>
                  <div>
                    <label className="adm-form-label">Assign Immediately</label>
                    <select className="adm-select" value={assetForm.assignedToId} onChange={(e) => setAssetForm({ ...assetForm, assignedToId: e.target.value })}>
                      <option value="">Keep in Vault</option>
                      {hrData.employees.map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <div className="adm-modal-footer">
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setShowAssetModal(false)}>Cancel</button>
                <button type="submit" className="adm-btn adm-btn-primary">Register Asset</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LOG TICKET MODAL */}
      {showTicketModal && (
        <div className="adm-modal-backdrop" onClick={() => setShowTicketModal(false)}>
          <div className="adm-modal-panel" style={{ maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h2>Create Employee Helpdesk Ticket</h2>
              <button className="adm-drawer-close" onClick={() => setShowTicketModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateTicket}>
              <div className="adm-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="adm-form-label">Employee</label>
                    <select
                      className="adm-select"
                      value={ticketForm.employeeId}
                      disabled={!isAdmin}
                      onChange={(e) => setTicketForm({ ...ticketForm, employeeId: e.target.value })}
                    >
                      {(isAdmin ? hrData.employees : hrData.employees.filter((e) => e.id === myEmp?.id)).map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.fullName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="adm-form-label">Priority</label>
                    <select className="adm-select" value={ticketForm.priority} onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value as any })}>
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Urgent">Urgent</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="adm-form-label">Subject *</label>
                  <input className="adm-input" value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} required />
                </div>
                <div>
                  <label className="adm-form-label">Description</label>
                  <textarea rows={3} className="adm-textarea" value={ticketForm.description} onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })} />
                </div>
              </div>
              <div className="adm-modal-footer">
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setShowTicketModal(false)}>Cancel</button>
                <button type="submit" className="adm-btn adm-btn-primary">Create Ticket</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD POLICY MODAL */}
      {showPolicyModal && (
        <div className="adm-modal-backdrop" onClick={() => setShowPolicyModal(false)}>
          <div className="adm-modal-panel" style={{ maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h2>Publish Studio HR Policy</h2>
              <button className="adm-drawer-close" onClick={() => setShowPolicyModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreatePolicy}>
              <div className="adm-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label className="adm-form-label">Policy Title *</label>
                  <input className="adm-input" value={policyForm.title} onChange={(e) => setPolicyForm({ ...policyForm, title: e.target.value })} required />
                </div>
                <div>
                  <label className="adm-form-label">Summary *</label>
                  <textarea rows={3} className="adm-textarea" value={policyForm.summary} onChange={(e) => setPolicyForm({ ...policyForm, summary: e.target.value })} required />
                </div>
              </div>
              <div className="adm-modal-footer">
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setShowPolicyModal(false)}>Cancel</button>
                <button type="submit" className="adm-btn adm-btn-primary">Publish Policy</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
