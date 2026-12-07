import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { EmployeeAvatar, StatusBadge, LoadingSkeleton, ErrorState, EmptyState } from '../components/UI';

export default function OnboardingPage() {
  const { showToast } = useToast();
  const [cohorts, setCohorts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/onboarding');
      setCohorts(res.cohorts || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const updateStatus = async (taskId, status) => {
    try {
      await api.patch(`/onboarding/tasks/${taskId}`, { status });
      showToast('Onboarding task updated.', 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading && cohorts.length === 0) return <LoadingSkeleton count={3} />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>Employee Onboarding</h1>
        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          Structured 11-step onboarding checklists for recent hires at Nexora
        </div>
      </div>

      {cohorts.length === 0 ? (
        <div className="card"><EmptyState title="No active onboarding cohorts" message="Onboarding checklists appear here for recently joined employees." /></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {cohorts.map((c) => (
            <div key={c.employee.id} className="card">
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <EmployeeAvatar initials={c.employee.avatarInitials} color={c.employee.avatarColor} size={42} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '1rem' }}>{c.employee.fullName} ({c.employee.employeeCode})</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {c.employee.designation} • {c.employee.department?.name} • Joined {c.employee.joiningDate}
                    </div>
                  </div>
                </div>
                <div style={{ minWidth: 180 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, marginBottom: 4 }}>
                    <span>Completion</span>
                    <span>{c.progressPercent}% ({c.completedCount}/{c.totalCount})</span>
                  </div>
                  <div style={{ height: 8, background: 'var(--bg-elevated)', borderRadius: 99 }}>
                    <div style={{ width: `${c.progressPercent}%`, height: '100%', background: 'var(--success)', borderRadius: 99 }} />
                  </div>
                </div>
              </div>

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Task</th>
                      <th>Category</th>
                      <th>Assigned To</th>
                      <th>Due Date</th>
                      <th>Status</th>
                      <th>Update</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.tasks.map((t) => (
                      <tr key={t.id}>
                        <td style={{ fontWeight: 600 }}>{t.taskName}</td>
                        <td>{t.category}</td>
                        <td>{t.assignedTo}</td>
                        <td>{t.dueDate}</td>
                        <td><StatusBadge status={t.status} /></td>
                        <td>
                          <select
                            className="select"
                            style={{ width: 'auto', padding: '5px 10px', fontSize: '0.78rem' }}
                            value={t.status}
                            onChange={(e) => updateStatus(t.id, e.target.value)}
                          >
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
