import React, { useEffect, useState } from 'react';
import { LogIn, LogOut, Download, CheckCircle, XCircle, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { DataTable, StatusBadge, Modal, FormInput, LoadingSkeleton, ErrorState } from '../components/UI';

export default function AttendancePage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [todayInfo, setTodayInfo] = useState(null);
  const [records, setRecords] = useState([]);
  const [month, setMonth] = useState(String(new Date().getMonth() + 1));
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [regModal, setRegModal] = useState(null);
  const [regNote, setRegNote] = useState('');

  const canReview = ['SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER'].includes(user?.role);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [todayData, listData] = await Promise.all([
        api.get('/attendance/today'),
        api.get(`/attendance?month=${month}&year=${year}`)
      ]);
      setTodayInfo(todayData);
      setRecords(listData.records || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [month, year]);

  const handleCheckIn = async () => {
    try {
      const res = await api.post('/attendance/check-in', {});
      showToast(res.message, 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCheckOut = async () => {
    try {
      const res = await api.post('/attendance/check-out', {});
      showToast(res.message, 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const submitRegularization = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/attendance/${regModal.id}/regularize`, { note: regNote });
      showToast('Regularization request submitted.', 'success');
      setRegModal(null);
      setRegNote('');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReview = async (id, decision) => {
    try {
      await api.patch(`/attendance/${id}/review`, { decision });
      showToast(`Regularization ${decision.toLowerCase()}.`, 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const rec = todayInfo?.record;
  const canCheckIn = !rec?.checkIn && !['On Leave', 'Holiday', 'Weekend'].includes(rec?.status);
  const canCheckOut = Boolean(rec?.checkIn && !rec?.checkOut);

  const columns = [
    { key: 'date', label: 'Date' },
    { key: 'employee', label: 'Employee', render: (r) => `${r.employee?.fullName} (${r.employee?.employeeCode})` },
    { key: 'dept', label: 'Department', render: (r) => r.employee?.department?.code },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'checkIn', label: 'Check In', render: (r) => r.checkIn || '—' },
    { key: 'checkOut', label: 'Check Out', render: (r) => r.checkOut || '—' },
    { key: 'hours', label: 'Hours', render: (r) => `${r.workingHours}h` },
    { key: 'late', label: 'Punctuality', render: (r) => (r.isLate ? <span className="badge badge-warning">Late (&gt;9:15)</span> : 'On Time') },
    {
      key: 'reg',
      label: 'Regularization',
      render: (r) => {
        if (r.regularizationStatus === 'Pending' && canReview && r.employeeId !== user?.employeeId) {
          return (
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="btn btn-success btn-sm" onClick={() => handleReview(r.id, 'Approved')} title="Approve"><CheckCircle size={13} /></button>
              <button className="btn btn-danger btn-sm" onClick={() => handleReview(r.id, 'Rejected')} title="Reject"><XCircle size={13} /></button>
            </div>
          );
        }
        if (r.regularizationStatus) return <StatusBadge status={r.regularizationStatus} />;
        if (r.employeeId === user?.employeeId && (r.isLate || r.status === 'Absent')) {
          return <button className="btn btn-secondary btn-sm" onClick={() => setRegModal(r)}>Regularize</button>;
        }
        return '—';
      }
    }
  ];

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>Attendance Management</h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Asia/Kolkata (IST) • Working Hours: 09:00 AM - 06:00 PM (15 min grace)
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {canReview && (
            <button className="btn btn-secondary btn-sm" onClick={() => api.downloadCsv(`/attendance/export/csv?month=${month}&year=${year}`, `attendance-${year}-${month}.csv`)}>
              <Download size={15} /> Export CSV
            </button>
          )}
        </div>
      </div>

      {/* Today Check-in Card */}
      <div className="card" style={{ marginBottom: 20, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--accent-soft)', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Clock size={22} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>Today: {todayInfo?.date} ({todayInfo?.currentTimeIST} IST)</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              <StatusBadge status={rec?.status || 'Not Checked In'} />
              {rec?.checkIn && <span>Check-in: {rec.checkIn}</span>}
              {rec?.checkOut && <span>Check-out: {rec.checkOut} ({rec.workingHours}h)</span>}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          {canCheckIn && (
            <button className="btn btn-success" onClick={handleCheckIn}>
              <LogIn size={16} /> Check In Now
            </button>
          )}
          {canCheckOut && (
            <button className="btn btn-primary" onClick={handleCheckOut}>
              <LogOut size={16} /> Check Out Now
            </button>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Attendance Logs</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            <select className="select" style={{ width: 'auto' }} value={month} onChange={(e) => setMonth(e.target.value)}>
              {Array.from({ length: 12 }).map((_, i) => (
                <option key={i + 1} value={String(i + 1)}>{new Date(2026, i, 1).toLocaleString('en-US', { month: 'long' })}</option>
              ))}
            </select>
            <select className="select" style={{ width: 'auto' }} value={year} onChange={(e) => setYear(e.target.value)}>
              <option value="2026">2026</option>
              <option value="2025">2025</option>
            </select>
          </div>
        </div>

        {loading ? <LoadingSkeleton count={3} /> : error ? <ErrorState message={error} onRetry={loadData} /> : <DataTable columns={columns} rows={records} />}
      </div>

      <Modal open={Boolean(regModal)} onClose={() => setRegModal(null)} title={`Request Regularization (${regModal?.date})`} maxWidth={460}>
        <form onSubmit={submitRegularization}>
          <FormInput label="Reason / Explanation">
            <textarea className="textarea" rows={3} value={regNote} onChange={(e) => setRegNote(e.target.value)} placeholder="Explain late arrival or missed punch..." required />
          </FormInput>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setRegModal(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Submit Request</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
