import React, { useEffect, useState } from 'react';
import { Plus, Check, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { DashboardCard, DataTable, StatusBadge, Modal, FormInput, LoadingSkeleton, ErrorState } from '../components/UI';

export default function LeavePage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [applyOpen, setApplyOpen] = useState(false);
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [form, setForm] = useState({ leaveType: 'Casual Leave', startDate: '', endDate: '', reason: '' });

  const canDecide = ['SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER'].includes(user?.role);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/leave?status=${statusFilter}`);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const handleApply = async (e) => {
    e.preventDefault();
    try {
      await api.post('/leave', form);
      showToast('Leave request submitted successfully.', 'success');
      setApplyOpen(false);
      setForm({ leaveType: 'Casual Leave', startDate: '', endDate: '', reason: '' });
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDecide = async (id, decision, rejectionReason = '') => {
    try {
      await api.patch(`/leave/${id}/decide`, { decision, rejectionReason });
      showToast(`Leave request ${decision.toLowerCase()}.`, 'success');
      setRejectModal(null);
      setRejectReason('');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCancel = async (id) => {
    try {
      await api.patch(`/leave/${id}/cancel`, {});
      showToast('Leave request cancelled and balance restored.', 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading && !data) return <LoadingSkeleton count={4} />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const columns = [
    { key: 'emp', label: 'Employee', render: (r) => `${r.employee?.fullName} (${r.employee?.employeeCode})` },
    { key: 'dept', label: 'Department', render: (r) => r.employee?.department?.code },
    { key: 'leaveType', label: 'Leave Type' },
    { key: 'dates', label: 'Dates', render: (r) => `${r.startDate} to ${r.endDate}` },
    { key: 'workingDays', label: 'Days', render: (r) => `${r.workingDays}d` },
    { key: 'reason', label: 'Reason' },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div style={{ display: 'flex', gap: 6 }}>
          {r.status === 'Pending' && canDecide && r.employeeId !== user?.employeeId && (
            <>
              <button className="btn btn-success btn-sm" onClick={() => handleDecide(r.id, 'Approved')} title="Approve">
                <Check size={14} /> Approve
              </button>
              <button className="btn btn-danger btn-sm" onClick={() => setRejectModal(r)} title="Reject">
                <X size={14} /> Reject
              </button>
            </>
          )}
          {r.status === 'Pending' && r.employeeId === user?.employeeId && (
            <button className="btn btn-secondary btn-sm" onClick={() => handleCancel(r.id)}>Cancel</button>
          )}
          {r.rejectionReason && <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>{r.rejectionReason}</span>}
        </div>
      )
    }
  ];

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>Leave Management</h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Fictional Company Leave Policy: CL 12d • SL 10d • EL 15d • Transactional Balance Updates
          </div>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setApplyOpen(true)}>
          <Plus size={15} /> Apply for Leave
        </button>
      </div>

      {/* My Leave Balances */}
      <div className="kpi-grid">
        {data?.myBalances?.map((b) => (
          <DashboardCard
            key={b.id}
            title={b.leaveType}
            value={`${b.remainingDays}d`}
            subtitle={`Total ${b.totalDays}d • Used ${b.usedDays}d • Pending ${b.pendingDays}d`}
          />
        ))}
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <h3 className="card-title">Leave Requests ({data?.requests?.length || 0})</h3>
          <select className="select" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
        <DataTable columns={columns} rows={data?.requests || []} />
      </div>

      <Modal open={applyOpen} onClose={() => setApplyOpen(false)} title="Apply for Leave" maxWidth={480}>
        <form onSubmit={handleApply}>
          <FormInput label="Leave Type">
            <select className="select" value={form.leaveType} onChange={(e) => setForm({ ...form, leaveType: e.target.value })}>
              {data?.policies?.map((p) => <option key={p.id} value={p.leaveType}>{p.leaveType}</option>)}
            </select>
          </FormInput>
          <div className="grid-2" style={{ marginBottom: 0 }}>
            <FormInput label="Start Date" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} required />
            <FormInput label="End Date" type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} required />
          </div>
          <FormInput label="Reason">
            <textarea className="textarea" rows={3} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Provide reason for leave..." required />
          </FormInput>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setApplyOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Submit Request</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(rejectModal)} onClose={() => setRejectModal(null)} title="Reject Leave Request" maxWidth={440}>
        <form onSubmit={(e) => { e.preventDefault(); handleDecide(rejectModal.id, 'Rejected', rejectReason); }}>
          <FormInput label="Rejection Reason">
            <textarea className="textarea" rows={3} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Explain reason for rejection..." required />
          </FormInput>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setRejectModal(null)}>Cancel</button>
            <button type="submit" className="btn btn-danger">Confirm Reject</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
