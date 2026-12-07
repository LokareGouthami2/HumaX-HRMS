import React, { useEffect, useState } from 'react';
import { Plus, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { StatusBadge, Modal, FormInput, DataTable, ConfirmDialog, LoadingSkeleton, ErrorState } from '../components/UI';

export default function OffboardingPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [completeTarget, setCompleteTarget] = useState(null);
  const [form, setForm] = useState({ employeeId: '', reason: '' });

  const canManage = ['SUPER_ADMIN', 'HR_MANAGER'].includes(user?.role);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/operations/offboarding');
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/operations/offboarding', {
        ...(form.employeeId ? { employeeId: Number(form.employeeId) } : {}),
        reason: form.reason
      });
      showToast('Offboarding / resignation workflow initiated.', 'success');
      setModalOpen(false);
      setForm({ employeeId: '', reason: '' });
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleFlag = async (reqRow, field) => {
    try {
      await api.patch(`/operations/offboarding/${reqRow.id}`, {
        [field]: !reqRow[field],
        status: 'In Progress'
      });
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const completeOffboarding = async () => {
    try {
      await api.patch(`/operations/offboarding/${completeTarget.id}`, {
        knowledgeTransferDone: true,
        assetReturnDone: true,
        status: 'Completed'
      });
      showToast('Offboarding completed. Account deactivated while preserving historical records.', 'success');
      setCompleteTarget(null);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading && !data) return <LoadingSkeleton count={3} />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const columns = [
    { key: 'emp', label: 'Employee', render: (r) => `${r.employee?.fullName} (${r.employee?.employeeCode})` },
    { key: 'resign', label: 'Resignation Date', render: (r) => r.resignationDate },
    { key: 'lwd', label: 'Last Working Day', render: (r) => r.lastWorkingDay },
    { key: 'reason', label: 'Reason' },
    {
      key: 'kt',
      label: 'Knowledge Transfer',
      render: (r) => canManage && r.status !== 'Completed' ? (
        <button className="btn btn-secondary btn-sm" onClick={() => toggleFlag(r, 'knowledgeTransferDone')}>
          {r.knowledgeTransferDone ? 'Done' : 'Mark Done'}
        </button>
      ) : (r.knowledgeTransferDone ? 'Done' : 'Pending')
    },
    {
      key: 'asset',
      label: 'Asset Return',
      render: (r) => canManage && r.status !== 'Completed' ? (
        <button className="btn btn-secondary btn-sm" onClick={() => toggleFlag(r, 'assetReturnDone')}>
          {r.assetReturnDone ? 'Returned' : 'Mark Returned'}
        </button>
      ) : (r.assetReturnDone ? 'Returned' : 'Pending')
    },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    ...(canManage
      ? [{
          key: 'act',
          label: 'Finalize',
          render: (r) => r.status !== 'Completed' ? (
            <button className="btn btn-primary btn-sm" onClick={() => setCompleteTarget(r)}>
              <CheckCircle2 size={14} /> Complete
            </button>
          ) : 'Archived'
        }]
      : [])
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>Employee Offboarding</h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Resignation, 30-day notice period, knowledge transfer, asset return & soft account deactivation
          </div>
        </div>
        <button
          className="btn btn-primary btn-sm"
          onClick={() => {
            setForm({ employeeId: canManage ? data.employees[0]?.id || '' : '', reason: '' });
            setModalOpen(true);
          }}
        >
          <Plus size={15} /> Initiate Resignation / Offboarding
        </button>
      </div>

      <div className="card">
        <DataTable columns={columns} rows={data?.requests || []} emptyTitle="No active offboarding requests" emptyMessage="Historical records are retained if an employee completes offboarding." />
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Initiate Offboarding" maxWidth={460}>
        <form onSubmit={handleCreate}>
          {canManage && (
            <FormInput label="Employee">
              <select className="select" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })}>
                {data?.employees?.map((e) => <option key={e.id} value={e.id}>{e.fullName} ({e.employeeCode})</option>)}
              </select>
            </FormInput>
          )}
          <FormInput label="Reason / Notes">
            <textarea className="textarea" rows={3} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Reason for separation..." required />
          </FormInput>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Submit</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(completeTarget)}
        onClose={() => setCompleteTarget(null)}
        onConfirm={completeOffboarding}
        title="Finalize Offboarding"
        message={`Complete offboarding for ${completeTarget?.employee?.fullName}? Their login will be deactivated while all historical attendance, leave, and payroll records remain preserved.`}
        confirmText="Finalize & Deactivate"
        danger
      />
    </div>
  );
}
