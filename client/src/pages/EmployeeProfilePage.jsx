import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { api } from '../services/api';
import { EmployeeAvatar, StatusBadge, DataTable, LoadingSkeleton, ErrorState } from '../components/UI';

const TABS = [
  'Overview', 'Personal', 'Employment', 'Attendance',
  'Leave', 'Payroll', 'Performance', 'Documents', 'Assets'
];

export default function EmployeeProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [emp, setEmp] = useState(null);
  const [salaryVisible, setSalaryVisible] = useState(false);
  const [activeTab, setActiveTab] = useState('Overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api.get(`/employees/${id}`)
      .then((data) => {
        setEmp(data.employee);
        setSalaryVisible(data.salaryVisible);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSkeleton count={4} />;
  if (error) return <ErrorState message={error} onRetry={() => navigate('/employees')} />;
  if (!emp) return null;

  const skills = JSON.parse(emp.skills || '[]');
  const docs = JSON.parse(emp.documentsMeta || '{}');

  return (
    <div>
      <button className="btn btn-ghost btn-sm" onClick={() => navigate('/employees')} style={{ marginBottom: 14 }}>
        <ArrowLeft size={16} /> Back to Employees
      </button>

      <div className="card" style={{ marginBottom: 20, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <EmployeeAvatar initials={emp.avatarInitials} color={emp.avatarColor} size={64} />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h1 style={{ margin: 0, fontSize: '1.45rem' }}>{emp.fullName}</h1>
              <StatusBadge status={emp.employmentStatus} />
            </div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              {emp.employeeCode} • {emp.designation} • {emp.department?.name}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              {emp.email} • {emp.workLocation}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <StatusBadge status={emp.workMode} />
          <StatusBadge status={emp.employmentType} />
        </div>
      </div>

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t} className={`tab-btn ${activeTab === t ? 'active' : ''}`} onClick={() => setActiveTab(t)}>
            {t}
          </button>
        ))}
      </div>

      {activeTab === 'Overview' && (
        <div className="grid-2">
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 12 }}>Experience & Role Skills</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>{emp.experienceSummary}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
              {skills.map((s) => <span key={s} className="badge badge-accent">{s}</span>)}
            </div>
          </div>
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 12 }}>Reporting Structure</h3>
            <div style={{ fontSize: '0.88rem', marginBottom: 12 }}>
              <strong>Reports To:</strong> {emp.manager ? `${emp.manager.fullName} (${emp.manager.designation})` : 'Board / Top Executive'}
            </div>
            <div style={{ fontSize: '0.88rem' }}>
              <strong>Direct Reports ({emp.directReports?.length || 0}):</strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {emp.directReports?.map((d) => (
                  <span key={d.id} className="badge badge-neutral" style={{ cursor: 'pointer' }} onClick={() => navigate(`/employees/${d.id}`)}>
                    {d.fullName}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'Personal' && (
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 14 }}>Personal Details (Fictional Demo Data)</h3>
          <div className="grid-2">
            <div><strong>Full Name:</strong> {emp.fullName}</div>
            <div><strong>Employee ID:</strong> {emp.employeeCode}</div>
            <div><strong>Corporate Email:</strong> {emp.email}</div>
            <div><strong>Synthetic DOB:</strong> {emp.dateOfBirth}</div>
            <div><strong>City:</strong> {emp.city}</div>
            <div><strong>Emergency Contact:</strong> {emp.emergencyContactName} ({emp.emergencyContactPhone})</div>
          </div>
        </div>
      )}

      {activeTab === 'Employment' && (
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 14 }}>Employment & System Metadata</h3>
          <div className="grid-2">
            <div><strong>Department:</strong> {emp.department?.name} ({emp.department?.code})</div>
            <div><strong>Designation:</strong> {emp.designation}</div>
            <div><strong>Joining Date:</strong> {emp.joiningDate}</div>
            <div><strong>Probation End Date:</strong> {emp.probationEndDate}</div>
            <div><strong>Shift:</strong> {emp.shift}</div>
            <div><strong>System Role:</strong> {emp.user?.role} ({emp.user?.isActive ? 'Account Active' : 'Deactivated'})</div>
          </div>
        </div>
      )}

      {activeTab === 'Attendance' && (
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 12 }}>Recent Attendance History (Last 30 entries)</h3>
          <DataTable
            columns={[
              { key: 'date', label: 'Date' },
              { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
              { key: 'checkIn', label: 'Check In', render: (r) => r.checkIn || '—' },
              { key: 'checkOut', label: 'Check Out', render: (r) => r.checkOut || '—' },
              { key: 'workingHours', label: 'Hours', render: (r) => `${r.workingHours}h` },
              { key: 'isLate', label: 'Late', render: (r) => (r.isLate ? <span className="badge badge-warning">Late</span> : 'On Time') }
            ]}
            rows={emp.attendances}
          />
        </div>
      )}

      {activeTab === 'Leave' && (
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 12 }}>Leave Balances & Request History</h3>
          <div className="kpi-grid">
            {emp.leaveBalances?.map((lb) => (
              <div key={lb.id} className="kpi-card">
                <div className="kpi-label">{lb.leaveType}</div>
                <div className="kpi-value">{lb.remainingDays}d</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Used {lb.usedDays}d / Total {lb.totalDays}d</div>
              </div>
            ))}
          </div>
          <DataTable
            columns={[
              { key: 'leaveType', label: 'Type' },
              { key: 'startDate', label: 'From' },
              { key: 'endDate', label: 'To' },
              { key: 'workingDays', label: 'Days' },
              { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> }
            ]}
            rows={emp.leaveRequests}
          />
        </div>
      )}

      {activeTab === 'Payroll' && (
        <div className="card">
          {!salaryVisible ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'var(--warning)' }}>
              <ShieldAlert size={22} />
              <div>
                <strong>Confidential Salary Information Restricted</strong>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  Only HR Managers, Super Admins, and the employee themselves can view salary structures and payslips.
                </div>
              </div>
            </div>
          ) : (
            <>
              <h3 className="card-title" style={{ marginBottom: 10 }}>Illustrative Salary Structure</h3>
              <div className="kpi-grid">
                <div className="kpi-card"><div className="kpi-label">Monthly Gross</div><div className="kpi-value">INR {emp.salaryStructure?.monthlyGross?.toLocaleString('en-IN')}</div></div>
                <div className="kpi-card"><div className="kpi-label">Basic (50%)</div><div className="kpi-value">INR {emp.salaryStructure?.basicSalary?.toLocaleString('en-IN')}</div></div>
                <div className="kpi-card"><div className="kpi-label">HRA (20%)</div><div className="kpi-value">INR {emp.salaryStructure?.hra?.toLocaleString('en-IN')}</div></div>
                <div className="kpi-card"><div className="kpi-label">Special + Other (30%)</div><div className="kpi-value">INR {((emp.salaryStructure?.specialAllowance || 0) + (emp.salaryStructure?.otherAllowance || 0)).toLocaleString('en-IN')}</div></div>
              </div>
              <DataTable
                columns={[
                  { key: 'period', label: 'Period', render: (r) => `${r.month}/${r.year}` },
                  { key: 'grossSalary', label: 'Gross', render: (r) => `INR ${r.grossSalary.toLocaleString('en-IN')}` },
                  { key: 'totalDeductions', label: 'Deductions', render: (r) => `INR ${r.totalDeductions.toLocaleString('en-IN')}` },
                  { key: 'netSalary', label: 'Net Pay', render: (r) => `INR ${r.netSalary.toLocaleString('en-IN')}` },
                  { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> }
                ]}
                rows={emp.payrolls}
              />
            </>
          )}
        </div>
      )}

      {activeTab === 'Performance' && (
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 12 }}>Goals & Reviews</h3>
          <DataTable
            columns={[
              { key: 'title', label: 'Goal' },
              { key: 'category', label: 'Category' },
              { key: 'targetDate', label: 'Target Date' },
              { key: 'progressPercent', label: 'Progress', render: (r) => `${r.progressPercent}%` },
              { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> }
            ]}
            rows={emp.goals}
          />
        </div>
      )}

      {activeTab === 'Documents' && (
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 12 }}>Document Metadata</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            {Object.entries(docs).map(([k, val]) => (
              <div key={k} style={{ padding: 14, borderRadius: 12, border: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 700, textTransform: 'capitalize', marginBottom: 6 }}>{k.replace(/([A-Z])/g, ' $1')}</div>
                <StatusBadge status={val.status} />
                {val.fileName && <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 8 }}>{val.fileName}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'Assets' && (
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 12 }}>Assigned Assets</h3>
          <DataTable
            columns={[
              { key: 'assetCode', label: 'Asset Code' },
              { key: 'assetType', label: 'Type' },
              { key: 'modelName', label: 'Model' },
              { key: 'assignedDate', label: 'Assigned Date' },
              { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> }
            ]}
            rows={emp.assets}
          />
        </div>
      )}
    </div>
  );
}
