import React, { useEffect, useState } from 'react';
import { Plus, MessageSquare } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { StatusBadge, Modal, FormInput, LoadingSkeleton, ErrorState } from '../components/UI';

export default function HelpdeskPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [form, setForm] = useState({ category: 'General HR Support', priority: 'Medium', subject: '', description: '' });

  const canManage = ['SUPER_ADMIN', 'HR_MANAGER'].includes(user?.role);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/helpdesk?status=${statusFilter}`);
      setData(res);
      if (selectedTicket) {
        const updated = res.tickets?.find((t) => t.id === selectedTicket.id);
        if (updated) setSelectedTicket(updated);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/helpdesk', form);
      showToast('Support ticket submitted.', 'success');
      setCreateOpen(false);
      setForm({ category: 'General HR Support', priority: 'Medium', subject: '', description: '' });
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleStatusUpdate = async (id, status) => {
    try {
      await api.patch(`/helpdesk/${id}`, { status });
      showToast(`Ticket updated to ${status}.`, 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      await api.post(`/helpdesk/${selectedTicket.id}/comments`, { message: commentText });
      setCommentText('');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading && !data) return <LoadingSkeleton count={3} />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>HR & IT Helpdesk</h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Internal employee support requests and resolution tracking</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="select" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Closed">Closed</option>
          </select>
          <button className="btn btn-primary btn-sm" onClick={() => setCreateOpen(true)}>
            <Plus size={15} /> New Ticket
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
        {data?.tickets?.map((t) => (
          <div key={t.id} className="card" style={{ cursor: 'pointer' }} onClick={() => setSelectedTicket(t)}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span className="badge badge-accent">{t.ticketCode} • {t.category}</span>
              <StatusBadge status={t.status} />
            </div>
            <div style={{ fontWeight: 700, fontSize: '0.96rem', marginBottom: 4 }}>{t.subject}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 10 }}>
              By {t.employee?.fullName} • Priority: <strong>{t.priority}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              <span>Assignee: {t.assignedTo?.fullName || 'Unassigned'}</span>
              <span><MessageSquare size={13} style={{ verticalAlign: 'middle' }} /> {t.comments?.length || 0}</span>
            </div>
          </div>
        ))}
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Submit Support Ticket" maxWidth={480}>
        <form onSubmit={handleCreate}>
          <div className="grid-2" style={{ marginBottom: 0 }}>
            <FormInput label="Category">
              <select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="Attendance">Attendance</option>
                <option value="Leave">Leave</option>
                <option value="Payroll">Payroll</option>
                <option value="IT Support">IT Support</option>
                <option value="Documents">Documents</option>
                <option value="General HR Support">General HR Support</option>
              </select>
            </FormInput>
            <FormInput label="Priority">
              <select className="select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </FormInput>
          </div>
          <FormInput label="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required />
          <FormInput label="Description">
            <textarea className="textarea" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
          </FormInput>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Submit Ticket</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(selectedTicket)} onClose={() => setSelectedTicket(null)} title={selectedTicket ? `${selectedTicket.ticketCode}: ${selectedTicket.subject}` : ''}>
        {selectedTicket && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <StatusBadge status={selectedTicket.status} />
              {canManage && (
                <select className="select" style={{ width: 'auto' }} value={selectedTicket.status} onChange={(e) => handleStatusUpdate(selectedTicket.id, e.target.value)}>
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Closed">Closed</option>
                </select>
              )}
            </div>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{selectedTicket.description}</p>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, marginTop: 14 }}>
              <strong style={{ fontSize: '0.85rem' }}>Resolution Thread</strong>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, margin: '10px 0', maxHeight: 200, overflowY: 'auto' }}>
                {selectedTicket.comments?.length === 0 && <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>No responses yet.</div>}
                {selectedTicket.comments?.map((c) => (
                  <div key={c.id} style={{ padding: 10, borderRadius: 10, background: 'var(--bg-main)', border: '1px solid var(--border)', fontSize: '0.82rem' }}>
                    <strong>{c.author?.employee?.fullName || c.author?.email}</strong>
                    <div style={{ marginTop: 2 }}>{c.message}</div>
                  </div>
                ))}
              </div>
              <form onSubmit={handleComment} style={{ display: 'flex', gap: 8 }}>
                <input className="input" value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Write a response..." />
                <button type="submit" className="btn btn-primary btn-sm">Reply</button>
              </form>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
