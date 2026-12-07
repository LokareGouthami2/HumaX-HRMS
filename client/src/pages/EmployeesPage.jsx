import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Download, LayoutGrid, List, Eye, Edit2, UserX } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import {
  SearchBar, FilterPanel, DataTable, EmployeeAvatar, StatusBadge,
  Modal, FormInput, ConfirmDialog, LoadingSkeleton, ErrorState
} from '../components/UI';

export default function EmployeesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [employees, setEmployees] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [filtersMeta, setFiltersMeta] = useState({ departments: [], designations: [] });
  const [viewMode, setViewMode] = useState('table');
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('ALL');
  const [designation, setDesignation] = useState('ALL');
  const [workMode, setWorkMode] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [form, setForm] = useState({
    firstName: '', lastName: '', departmentId: '', designation: '',
    monthlyGross: 45000, managerId: '', joiningDate: '2026-12-01', workMode: 'Hybrid',
    employmentType: 'Full-Time', city: 'Bengaluru', employmentStatus: 'Active'
  });

  const canManage = ['SUPER_ADMIN', 'HR_MANAGER'].includes(user?.role);

  const loadEmployees = async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({
        search,
        departmentId,
        designation,
        workMode,
        status,
        page: String(page),
        limit: '12'
      }).toString();
      const data = await api.get(`/employees?${qs}`);
      setEmployees(data.employees || []);
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
      setFiltersMeta(data.filters || { departments: [], designations: [] });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees();
  }, [search, departmentId, designation, workMode, status, page]);

  const openAddModal = () => {
    setEditingEmp(null);
    setForm({
      firstName: '', lastName: '',
      departmentId: filtersMeta.departments[0]?.id || '',
      designation: 'Software Engineer',
      monthlyGross: 50000,
      managerId: '',
      joiningDate: new Date().toISOString().slice(0, 10),
      workMode: 'Hybrid',
      employmentType: 'Full-Time',
      city: 'Bengaluru',
      employmentStatus: 'Active'
    });
    setModalOpen(true);
  };

  const openEditModal = (emp) => {
    setEditingEmp(emp);
    setForm({
      firstName: emp.firstName,
      lastName: emp.lastName,
      departmentId: emp.departmentId,
      designation: emp.designation,
      monthlyGross: emp.salaryStructure?.monthlyGross || 50000,
      managerId: emp.managerId || '',
      joiningDate: emp.joiningDate,
      workMode: emp.workMode,
      employmentType: emp.employmentType,
      city: emp.city,
      employmentStatus: emp.employmentStatus
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        departmentId: Number(form.departmentId),
        monthlyGross: Number(form.monthlyGross),
        managerId: form.managerId ? Number(form.managerId) : null
      };
      if (editingEmp) {
        await api.put(`/employees/${editingEmp.id}`, payload);
        showToast('Employee updated successfully.', 'success');
      } else {
        await api.post('/employees', payload);
        showToast('Employee added successfully.', 'success');
      }
      setModalOpen(false);
      loadEmployees();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeactivate = async () => {
    try {
      await api.patch(`/employees/${deactivateTarget.id}/deactivate`, {});
      showToast(`${deactivateTarget.fullName} deactivated (historical records retained).`, 'success');
      setDeactivateTarget(null);
      loadEmployees();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Employee',
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <EmployeeAvatar initials={r.avatarInitials} color={r.avatarColor} size={34} />
          <div>
            <div style={{ fontWeight: 600 }}>{r.fullName}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{r.employeeCode} • {r.email}</div>
          </div>
        </div>
      )
    },
    { key: 'dept', label: 'Department', render: (r) => r.department?.name },
    { key: 'designation', label: 'Designation' },
    { key: 'manager', label: 'Reporting Manager', render: (r) => r.manager?.fullName || 'Executive Board' },
    { key: 'workMode', label: 'Work Mode', render: (r) => <StatusBadge status={r.workMode} /> },
    { key: 'employmentStatus', label: 'Status', render: (r) => <StatusBadge status={r.employmentStatus} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div style={{ display: 'flex', gap: 6 }}>
          {(canManage || user?.role === 'DEPARTMENT_MANAGER' || user?.employeeId === r.id) && (
            <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/employees/${r.id}`)} title="View Profile">
              <Eye size={14} />
            </button>
          )}
          {canManage && (
            <>
              <button className="btn btn-secondary btn-sm" onClick={() => openEditModal(r)} title="Edit">
                <Edit2 size={14} />
              </button>
              {r.employmentStatus !== 'Inactive' && user?.employeeId !== r.id && (
                <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => setDeactivateTarget(r)} title="Deactivate">
                  <UserX size={14} />
                </button>
              )}
            </>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>Employee Directory</h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Showing {pagination.total} employee record(s) across Nexora
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => setViewMode(viewMode === 'table' ? 'card' : 'table')}>
            {viewMode === 'table' ? <><LayoutGrid size={15} /> Card View</> : <><List size={15} /> Table View</>}
          </button>
          {canManage && (
            <>
              <button className="btn btn-secondary btn-sm" onClick={() => api.downloadCsv('/employees/export/csv', 'nexora-employees.csv')}>
                <Download size={15} /> Export CSV
              </button>
              <button className="btn btn-primary btn-sm" onClick={openAddModal}>
                <Plus size={15} /> Add Employee
              </button>
            </>
          )}
        </div>
      </div>

      <div className="card">
        <FilterPanel>
          <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by name, NX code, email, or designation..." />
          <select className="select" style={{ width: 'auto' }} value={departmentId} onChange={(e) => { setDepartmentId(e.target.value); setPage(1); }}>
            <option value="ALL">All Departments</option>
            {filtersMeta.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select className="select" style={{ width: 'auto' }} value={designation} onChange={(e) => { setDesignation(e.target.value); setPage(1); }}>
            <option value="ALL">All Designations</option>
            {filtersMeta.designations.map((des) => <option key={des} value={des}>{des}</option>)}
          </select>
          <select className="select" style={{ width: 'auto' }} value={workMode} onChange={(e) => { setWorkMode(e.target.value); setPage(1); }}>
            <option value="ALL">All Work Modes</option>
            <option value="Hybrid">Hybrid</option>
            <option value="Office">Office</option>
            <option value="Remote">Remote</option>
          </select>
          <select className="select" style={{ width: 'auto' }} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Probation">Probation</option>
            <option value="On Notice">On Notice</option>
            <option value="Inactive">Inactive</option>
          </select>
        </FilterPanel>

        {loading ? (
          <LoadingSkeleton count={4} />
        ) : error ? (
          <ErrorState message={error} onRetry={loadEmployees} />
        ) : viewMode === 'table' ? (
          <DataTable columns={columns} rows={employees} />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
            {employees.map((e) => (
              <div key={e.id} style={{ padding: 16, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg-main)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <EmployeeAvatar initials={e.avatarInitials} color={e.avatarColor} size={44} />
                  <div>
                    <div style={{ fontWeight: 700 }}>{e.fullName}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{e.employeeCode} • {e.department?.code}</div>
                  </div>
                </div>
                <div style={{ fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}>{e.designation}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 12 }}>Joined: {e.joiningDate} • {e.city}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <StatusBadge status={e.workMode} />
                  <StatusBadge status={e.employmentStatus} />
                </div>
              </div>
            ))}
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18 }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingEmp ? `Edit ${editingEmp.fullName}` : 'Add New Employee'}>
        <form onSubmit={handleSave}>
          {!editingEmp && (
            <div className="grid-2" style={{ marginBottom: 0 }}>
              <FormInput label="First Name" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required />
              <FormInput label="Last Name" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required />
            </div>
          )}
          <div className="grid-2" style={{ marginBottom: 0 }}>
            <FormInput label="Department">
              <select className="select" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
                {filtersMeta.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </FormInput>
            <FormInput label="Designation" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} required />
          </div>
          <div className="grid-2" style={{ marginBottom: 0 }}>
            <FormInput label="Monthly Gross Salary (INR)" type="number" value={form.monthlyGross} onChange={(e) => setForm({ ...form, monthlyGross: e.target.value })} required />
            <FormInput label="Work Mode">
              <select className="select" value={form.workMode} onChange={(e) => setForm({ ...form, workMode: e.target.value })}>
                <option value="Hybrid">Hybrid</option>
                <option value="Office">Office</option>
                <option value="Remote">Remote</option>
              </select>
            </FormInput>
          </div>
          {!editingEmp && (
            <div className="grid-2" style={{ marginBottom: 0 }}>
              <FormInput label="Joining Date" type="date" value={form.joiningDate} onChange={(e) => setForm({ ...form, joiningDate: e.target.value })} required />
              <FormInput label="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
          )}
          {editingEmp && (
            <FormInput label="Employment Status">
              <select className="select" value={form.employmentStatus} onChange={(e) => setForm({ ...form, employmentStatus: e.target.value })}>
                <option value="Active">Active</option>
                <option value="Probation">Probation</option>
                <option value="On Notice">On Notice</option>
                <option value="Inactive">Inactive</option>
              </select>
            </FormInput>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">{editingEmp ? 'Save Changes' : 'Create Employee'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onClose={() => setDeactivateTarget(null)}
        onConfirm={handleDeactivate}
        title="Deactivate Employee"
        message={`Soft-deactivate ${deactivateTarget?.fullName}? Historical attendance, payroll, and review records will be retained.`}
        confirmText="Deactivate"
        danger
      />
    </div>
  );
}
