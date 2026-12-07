import React, { useEffect, useState } from 'react';
import { Plus, RotateCcw, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { DataTable, StatusBadge, Modal, FormInput, LoadingSkeleton, ErrorState } from '../components/UI';

export default function AssetsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [assignModal, setAssignModal] = useState(null);
  const [assignEmpId, setAssignEmpId] = useState('');
  const [form, setForm] = useState({ assetType: 'Laptop', modelName: '', serialNumber: '', condition: 'New' });

  const canManage = ['SUPER_ADMIN', 'HR_MANAGER'].includes(user?.role);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/assets?status=${statusFilter}`);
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

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await api.post('/assets', form);
      showToast('Asset added to inventory.', 'success');
      setAddOpen(false);
      setForm({ assetType: 'Laptop', modelName: '', serialNumber: '', condition: 'New' });
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/assets/${assignModal.id}/assign`, { employeeId: Number(assignEmpId) });
      showToast('Asset assigned.', 'success');
      setAssignModal(null);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReturn = async (id) => {
    try {
      await api.patch(`/assets/${id}/return`, { condition: 'Good' });
      showToast('Asset marked as returned.', 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading && !data) return <LoadingSkeleton count={4} />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const columns = [
    { key: 'assetCode', label: 'Asset Code' },
    { key: 'assetType', label: 'Type' },
    { key: 'modelName', label: 'Model' },
    { key: 'serialNumber', label: 'Serial #' },
    { key: 'assigned', label: 'Assigned To', render: (r) => (r.assignedEmployee ? `${r.assignedEmployee.fullName} (${r.assignedEmployee.employeeCode})` : 'Unassigned Pool') },
    { key: 'condition', label: 'Condition' },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    ...(canManage
      ? [{
          key: 'act',
          label: 'Actions',
          render: (r) => (
            <div style={{ display: 'flex', gap: 6 }}>
              {r.status === 'Assigned' ? (
                <button className="btn btn-secondary btn-sm" onClick={() => handleReturn(r.id)}>
                  <RotateCcw size={13} /> Return
                </button>
              ) : (
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setAssignModal(r);
                    setAssignEmpId(data.employees[0]?.id || '');
                  }}
                >
                  <UserCheck size={13} /> Assign
                </button>
              )}
            </div>
          )
        }]
      : [])
  ];

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>IT & Office Asset Management</h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Track laptops, peripherals, and employee ID cards</div>
        </div>
        {canManage && (
          <button className="btn btn-primary btn-sm" onClick={() => setAddOpen(true)}>
            <Plus size={15} /> Add Asset
          </button>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Inventory ({data?.assets?.length || 0})</h3>
          {canManage && (
            <select className="select" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All Statuses</option>
              <option value="Assigned">Assigned</option>
              <option value="Available">Available</option>
              <option value="Returned">Returned</option>
              <option value="Under Maintenance">Under Maintenance</option>
            </select>
          )}
        </div>
        <DataTable columns={columns} rows={data?.assets || []} />
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Register New Asset" maxWidth={460}>
        <form onSubmit={handleAdd}>
          <FormInput label="Asset Type">
            <select className="select" value={form.assetType} onChange={(e) => setForm({ ...form, assetType: e.target.value })}>
              <option value="Laptop">Laptop</option>
              <option value="Monitor">Monitor</option>
              <option value="Keyboard">Keyboard</option>
              <option value="Mouse">Mouse</option>
              <option value="Headset">Headset</option>
              <option value="Employee ID Card">Employee ID Card</option>
            </select>
          </FormInput>
          <FormInput label="Model Name" value={form.modelName} onChange={(e) => setForm({ ...form, modelName: e.target.value })} required />
          <FormInput label="Serial Number" value={form.serialNumber} onChange={(e) => setForm({ ...form, serialNumber: e.target.value })} required />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setAddOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Asset</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(assignModal)} onClose={() => setAssignModal(null)} title={`Assign ${assignModal?.assetCode}`} maxWidth={420}>
        <form onSubmit={handleAssign}>
          <FormInput label="Assign to Employee">
            <select className="select" value={assignEmpId} onChange={(e) => setAssignEmpId(e.target.value)}>
              {data?.employees?.map((e) => <option key={e.id} value={e.id}>{e.fullName} ({e.employeeCode})</option>)}
            </select>
          </FormInput>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setAssignModal(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Assign</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
