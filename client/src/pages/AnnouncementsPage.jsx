import React, { useEffect, useState } from 'react';
import { Plus, Pin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { Modal, FormInput, StatusBadge, LoadingSkeleton, ErrorState } from '../components/UI';

export default function AnnouncementsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', category: 'General', priority: 'Normal', isPinned: false });

  const canPublish = ['SUPER_ADMIN', 'HR_MANAGER'].includes(user?.role);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/operations/announcements');
      setAnnouncements(res.announcements || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handlePublish = async (e) => {
    e.preventDefault();
    try {
      await api.post('/operations/announcements', form);
      showToast('Announcement published.', 'success');
      setOpen(false);
      setForm({ title: '', content: '', category: 'General', priority: 'Normal', isPinned: false });
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading && announcements.length === 0) return <LoadingSkeleton count={3} />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>Company Announcements</h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Official Nexora broadcasts, town halls, and policy notices</div>
        </div>
        {canPublish && (
          <button className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>
            <Plus size={15} /> Publish Announcement
          </button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
        {announcements.map((a) => (
          <div key={a.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span className="badge badge-accent">{a.category}</span>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                {a.isPinned && <Pin size={14} color="var(--accent-primary)" />}
                <StatusBadge status={a.priority} />
              </div>
            </div>
            <h3 style={{ margin: '0 0 8px', fontSize: '1.02rem' }}>{a.title}</h3>
            <p style={{ margin: '0 0 12px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{a.content}</p>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              By {a.author?.employee?.fullName || a.author?.email} • {new Date(a.publishedAt).toLocaleDateString()}
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Publish Announcement" maxWidth={500}>
        <form onSubmit={handlePublish}>
          <FormInput label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <div className="grid-2" style={{ marginBottom: 0 }}>
            <FormInput label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            <FormInput label="Priority">
              <select className="select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="Normal">Normal</option>
                <option value="High">High</option>
              </select>
            </FormInput>
          </div>
          <FormInput label="Message">
            <textarea className="textarea" rows={4} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} required />
          </FormInput>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', marginBottom: 16 }}>
            <input type="checkbox" checked={form.isPinned} onChange={(e) => setForm({ ...form, isPinned: e.target.checked })} />
            Pin announcement to top
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Publish</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
