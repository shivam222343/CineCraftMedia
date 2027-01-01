import React, { useState } from 'react';
import type { AdminUser } from '../types';
import type { HrmsStoreSnapshot, HrMeeting } from '../hrTypes';
import { hrApi } from '../hrApi';
import { Calendar } from 'lucide-react';
import { EmptyResultState } from './AdminVectors';

interface MeetingsViewProps {
  hrData: HrmsStoreSnapshot;
  isAdmin?: boolean;
  currentUser?: AdminUser | null;
  onRefreshHr: () => Promise<void>;
}

export const MeetingsView: React.FC<MeetingsViewProps> = ({ hrData, isAdmin = true, onRefreshHr }) => {
  const [filterType, setFilterType] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    title: '',
    type: '1-on-1 Check-in' as HrMeeting['type'],
    date: new Date().toISOString().split('T')[0],
    startTime: '11:00',
    endTime: '11:45',
    organizer: 'Aarav Mehta',
    attendeesText: 'Neha Sharma, Riya Kapoor',
    locationOrLink: 'Studio Boardroom A',
    agenda: '',
  });
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1800);
  };

  const filtered = hrData.meetings.filter((m) => filterType === 'All' || m.type === filterType);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title) return;
    await hrApi.createMeeting({
      title: form.title,
      type: form.type,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      organizer: form.organizer,
      attendees: form.attendeesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      locationOrLink: form.locationOrLink,
      agenda: form.agenda,
    });
    await onRefreshHr();
    setShowModal(false);
    setForm({ ...form, title: '', agenda: '' });
    notify('Scheduled meeting & sent invites!');
  };

  return (
    <div className="adm-view-container">
      <div className="adm-view-header">
        <div className="adm-view-title">
          <h1>Meetings, 1-on-1s & Interview Schedule</h1>
          <p>Coordinate HR 1-on-1 check-ins, ATS interview panels, appraisal discussions & production standups.</p>
        </div>
        <button className="adm-btn adm-btn-primary" onClick={() => setShowModal(true)}>
          + Schedule Meeting
        </button>
      </div>

      {toast && <div className="hr-toast-banner">✓ {toast}</div>}

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
        {['All', '1-on-1 Check-in', 'Interview Panel', 'Appraisal Review', 'Production Standup', 'All-Hands Townhall'].map(
          (tp) => (
            <button
              key={tp}
              className={`adm-btn ${filterType === tp ? 'adm-btn-primary' : 'adm-btn-secondary'}`}
              style={{ padding: '6px 14px', fontSize: '12px' }}
              onClick={() => setFilterType(tp)}
            >
              {tp}
            </button>
          )
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '20px' }}>
        {filtered.length === 0 ? (
          <div className="adm-card" style={{ padding: '24px', gridColumn: '1 / -1' }}>
            <EmptyResultState compact title="No meetings scheduled" subtitle="Try selecting a different meeting type filter." />
          </div>
        ) : (
          filtered.map((mtg) => (
          <div key={mtg.id} className="adm-card" style={{ padding: '20px', marginBottom: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span className="hr-kpi-pill blue">{mtg.type}</span>
              <span
                className={`hr-kpi-pill ${
                  mtg.status === 'Completed' ? 'green' : mtg.status === 'Cancelled' ? 'red' : 'amber'
                }`}
              >
                {mtg.status}
              </span>
            </div>

            <h3 style={{ margin: '0 0 8px', fontSize: '16px' }}>{mtg.title}</h3>

            <div style={{ fontSize: '12.5px', color: 'var(--adm-primary)', fontWeight: 700, marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Calendar size={14} strokeWidth={2} />
              <span>{mtg.date} • {mtg.startTime} - {mtg.endTime}</span>
            </div>

            <div style={{ fontSize: '12.5px', color: 'var(--adm-text-muted)', display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '14px' }}>
              <span>Location: {mtg.locationOrLink}</span>
              <span>Organizer: {mtg.organizer}</span>
              <span>Attendees: {mtg.attendees.join(', ')}</span>
              {mtg.agenda && <span style={{ marginTop: '4px', fontStyle: 'italic' }}>"{mtg.agenda}"</span>}
            </div>

            {mtg.status === 'Scheduled' && isAdmin && (
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  className="adm-btn-approve"
                  style={{ flex: 1, padding: '6px 10px' }}
                  onClick={async () => {
                    await hrApi.updateMeeting(mtg.id, { status: 'Completed' });
                    await onRefreshHr();
                    notify(`Marked "${mtg.title}" completed`);
                  }}
                >
                  ✓ Mark Completed
                </button>
                <button
                  className="adm-btn-reject"
                  style={{ padding: '6px 10px' }}
                  onClick={async () => {
                    await hrApi.updateMeeting(mtg.id, { status: 'Cancelled' });
                    await onRefreshHr();
                    notify('Meeting cancelled');
                  }}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        ))
        )}
      </div>

      {showModal && (
        <div className="adm-modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="adm-modal-panel" style={{ maxWidth: '520px' }} onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h2>Schedule New Meeting</h2>
              <button className="adm-drawer-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="adm-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label className="adm-form-label">Meeting Title *</label>
                  <input className="adm-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="adm-form-label">Meeting Type</label>
                    <select className="adm-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as any })}>
                      <option value="1-on-1 Check-in">1-on-1 Check-in</option>
                      <option value="Interview Panel">Interview Panel</option>
                      <option value="Appraisal Review">Appraisal Review</option>
                      <option value="Production Standup">Production Standup</option>
                      <option value="All-Hands Townhall">All-Hands Townhall</option>
                      <option value="Onboarding Orientation">Onboarding Orientation</option>
                    </select>
                  </div>
                  <div>
                    <label className="adm-form-label">Date</label>
                    <input type="date" className="adm-input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="adm-form-label">Start Time</label>
                    <input type="time" className="adm-input" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
                  </div>
                  <div>
                    <label className="adm-form-label">End Time</label>
                    <input type="time" className="adm-input" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="adm-form-label">Attendees (comma separated)</label>
                  <input className="adm-input" value={form.attendeesText} onChange={(e) => setForm({ ...form, attendeesText: e.target.value })} />
                </div>
                <div>
                  <label className="adm-form-label">Room or Video Link</label>
                  <input className="adm-input" value={form.locationOrLink} onChange={(e) => setForm({ ...form, locationOrLink: e.target.value })} />
                </div>
                <div>
                  <label className="adm-form-label">Agenda</label>
                  <textarea rows={2} className="adm-textarea" value={form.agenda} onChange={(e) => setForm({ ...form, agenda: e.target.value })} />
                </div>
              </div>
              <div className="adm-modal-footer">
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="adm-btn adm-btn-primary">Create Meeting</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
