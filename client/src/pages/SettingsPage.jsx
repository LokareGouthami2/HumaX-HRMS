import React, { useEffect, useState } from 'react';
import { Save, RotateCcw, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { FormInput, DataTable, ConfirmDialog, LoadingSkeleton, ErrorState } from '../components/UI';

export default function SettingsPage() {
  const { user, refreshSession } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [resetConfirm, setResetConfirm] = useState(false);

  const [form, setForm] = useState({
    name: '', tagline: '', industry: '', logoInitials: 'HX',
    primaryColor: '#6366F1', workStartTime: '09:00', workEndTime: '18:00', gracePeriodMinutes: 15
  });
  const [holidayForm, setHolidayForm] = useState({ date: '', name: '', type: 'Company Holiday' });

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/operations/settings');
      setData(res);
      const org = res.organization;
      if (org) {
        setForm({
          name: org.name,
          tagline: org.tagline,
          industry: org.industry,
          logoInitials: org.settings?.logoInitials || 'HX',
          primaryColor: org.settings?.primaryColor || '#6366F1',
          workStartTime: org.settings?.workStartTime || '09:00',
          workEndTime: org.settings?.workEndTime || '18:00',
          gracePeriodMinutes: org.settings?.gracePeriodMinutes ?? 15
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.put('/operations/settings', { ...form, defaultTheme: theme });
      await refreshSession();
      showToast('Organization settings updated.', 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddHoliday = async (e) => {
    e.preventDefault();
    try {
      await api.post('/operations/holidays', holidayForm);
      showToast('Holiday added to calendar.', 'success');
      setHolidayForm({ date: '', name: '', type: 'Company Holiday' });
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDemoReset = async () => {
    try {
      const res = await api.post('/operations/demo-reset', {});
      showToast(res.message, 'success');
      setResetConfirm(false);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading && !data) return <LoadingSkeleton count={4} />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>Company Customization & Settings</h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Adapt HumaX branding, schedules, policies, and holidays for any client organization
          </div>
        </div>
        {isSuperAdmin && (
          <button className="btn btn-danger btn-sm" onClick={() => setResetConfirm(true)}>
            <RotateCcw size={15} /> Reset Demo Data
          </button>
        )}
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 14 }}>Organization Branding & Schedule</h3>
          <form onSubmit={handleSave}>
            <FormInput label="Company Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} disabled={!isSuperAdmin} />
            <FormInput label="Tagline" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} disabled={!isSuperAdmin} />
            <div className="grid-2" style={{ marginBottom: 0 }}>
              <FormInput label="Logo Initials" value={form.logoInitials} onChange={(e) => setForm({ ...form, logoInitials: e.target.value })} disabled={!isSuperAdmin} />
              <FormInput label="Theme Preference">
                <select className="select" value={theme} onChange={(e) => setTheme(e.target.value)}>
                  <option value="dark">Enterprise Dark</option>
                  <option value="light">Enterprise Light</option>
                </select>
              </FormInput>
            </div>
            <div className="grid-3" style={{ marginBottom: 0 }}>
              <FormInput label="Work Start" type="time" value={form.workStartTime} onChange={(e) => setForm({ ...form, workStartTime: e.target.value })} disabled={!isSuperAdmin} />
              <FormInput label="Work End" type="time" value={form.workEndTime} onChange={(e) => setForm({ ...form, workEndTime: e.target.value })} disabled={!isSuperAdmin} />
              <FormInput label="Grace (Min)" type="number" value={form.gracePeriodMinutes} onChange={(e) => setForm({ ...form, gracePeriodMinutes: e.target.value })} disabled={!isSuperAdmin} />
            </div>
            {isSuperAdmin && (
              <button type="submit" className="btn btn-primary btn-sm" style={{ marginTop: 8 }}>
                <Save size={15} /> Save Settings
              </button>
            )}
          </form>
        </div>

        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 14 }}>Holiday Calendar Configuration</h3>
          <form onSubmit={handleAddHoliday} style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
            <input className="input" style={{ flex: '1 1 130px' }} type="date" value={holidayForm.date} onChange={(e) => setHolidayForm({ ...holidayForm, date: e.target.value })} required />
            <input className="input" style={{ flex: '2 1 160px' }} placeholder="Holiday name" value={holidayForm.name} onChange={(e) => setHolidayForm({ ...holidayForm, name: e.target.value })} required />
            <button type="submit" className="btn btn-primary btn-sm"><Plus size={14} /> Add</button>
          </form>
          <DataTable
            columns={[
              { key: 'date', label: 'Date' },
              { key: 'name', label: 'Holiday' },
              { key: 'type', label: 'Type' }
            ]}
            rows={data?.holidays || []}
          />
        </div>
      </div>

      {isSuperAdmin && (
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 12 }}>Security Audit Logs (Latest 30)</h3>
          <DataTable
            columns={[
              { key: 'time', label: 'Timestamp', render: (r) => new Date(r.createdAt).toLocaleString() },
              { key: 'user', label: 'Actor', render: (r) => r.user?.email || 'System' },
              { key: 'action', label: 'Action' },
              { key: 'entity', label: 'Entity', render: (r) => `${r.entityType} #${r.entityId || '-'}` },
              { key: 'details', label: 'Details' }
            ]}
            rows={data?.auditLogs || []}
          />
        </div>
      )}

      <ConfirmDialog
        open={resetConfirm}
        onClose={() => setResetConfirm(false)}
        onConfirm={handleDemoReset}
        title="Reset Demonstration Database"
        message="This will restore Nexora's 48 initial employees, 6 months of attendance & payroll history, 24 leave requests, and 35 candidates to their clean starting state."
        confirmText="Reset Demo Data"
        danger
      />
    </div>
  );
}
