import React, { useEffect, useState } from 'react';
import { Printer, Download, Play, CheckCircle2, AlertTriangle } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { DataTable, StatusBadge, Modal, ChartCard, LoadingSkeleton, ErrorState } from '../components/UI';

export default function PayrollPage() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('2026');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [payslip, setPayslip] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ ...(month ? { month } : {}), ...(year ? { year } : {}) }).toString();
      const res = await api.get(`/payroll?${qs}`);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [month, year]);

  const handleRunPayroll = async (finalize) => {
    const targetMonth = Number(month) || new Date().getMonth() + 1;
    const targetYear = Number(year) || new Date().getFullYear();
    try {
      const res = await api.post('/payroll/generate', { month: targetMonth, year: targetYear, finalize });
      showToast(
        `${finalize ? 'Finalized' : 'Generated preview'} payroll for ${res.month}/${res.year} (${res.payrolls.length} employees).`,
        'success'
      );
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading && !data) return <LoadingSkeleton count={4} />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const columns = [
    { key: 'period', label: 'Period', render: (r) => `${String(r.month).padStart(2, '0')}/${r.year}` },
    { key: 'emp', label: 'Employee', render: (r) => `${r.employee?.fullName} (${r.employee?.employeeCode})` },
    { key: 'dept', label: 'Department', render: (r) => r.employee?.department?.code },
    { key: 'gross', label: 'Gross (INR)', render: (r) => r.grossSalary.toLocaleString('en-IN') },
    { key: 'ded', label: 'Deductions', render: (r) => r.totalDeductions.toLocaleString('en-IN') },
    { key: 'net', label: 'Net Pay (INR)', render: (r) => <strong>{r.netSalary.toLocaleString('en-IN')}</strong> },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'slip',
      label: 'Payslip',
      render: (r) => (
        <button className="btn btn-secondary btn-sm" onClick={() => setPayslip(r)}>
          <Printer size={14} /> View / Print
        </button>
      )
    }
  ];

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>
            {data?.canManagePayroll ? 'Illustrative Payroll Management' : 'My Illustrative Payslips'}
          </h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Basic 50% • HRA 20% • Special 25% • Other 5% • Illustrative Deduction 5% + Unpaid Leave
          </div>
        </div>

        {data?.canManagePayroll && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => handleRunPayroll(false)}>
              <Play size={14} /> Preview Current Month
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => handleRunPayroll(true)}>
              <CheckCircle2 size={14} /> Approve & Finalize
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => api.downloadCsv(`/payroll/export/csv?year=${year}`, `nexora-payroll-${year}.csv`)}>
              <Download size={14} /> Export CSV
            </button>
          </div>
        )}
      </div>

      <div className="card" style={{ padding: '12px 16px', marginBottom: 20, borderColor: 'var(--warning)', display: 'flex', alignItems: 'center', gap: 10 }}>
        <AlertTriangle size={18} color="var(--warning)" />
        <span style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
          <strong>Illustrative Demo Notice:</strong> {data?.disclaimer}
        </span>
      </div>

      {data?.canManagePayroll && data?.departmentAnalytics?.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <ChartCard title="Department Payroll Breakdown (Illustrative)" subtitle="Gross vs Net distribution">
            <div style={{ width: '100%', height: 240 }}>
              <ResponsiveContainer>
                <BarChart data={data.departmentAnalytics}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="department" stroke="var(--text-secondary)" fontSize={11} />
                  <YAxis stroke="var(--text-secondary)" fontSize={11} />
                  <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10 }} />
                  <Bar dataKey="gross" name="Gross INR" fill="#6366F1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="net" name="Net INR" fill="#10B981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Payroll Records ({data?.payrolls?.length || 0})</h3>
          {data?.canManagePayroll && (
            <div style={{ display: 'flex', gap: 8 }}>
              <select className="select" style={{ width: 'auto' }} value={month} onChange={(e) => setMonth(e.target.value)}>
                <option value="">All Months</option>
                {Array.from({ length: 12 }).map((_, i) => (
                  <option key={i + 1} value={String(i + 1)}>{new Date(2026, i, 1).toLocaleString('en-US', { month: 'long' })}</option>
                ))}
              </select>
              <select className="select" style={{ width: 'auto' }} value={year} onChange={(e) => setYear(e.target.value)}>
                <option value="2026">2026</option>
                <option value="2025">2025</option>
              </select>
            </div>
          )}
        </div>
        <DataTable columns={columns} rows={data?.payrolls || []} />
      </div>

      {/* Printable Payslip Modal */}
      <Modal open={Boolean(payslip)} onClose={() => setPayslip(null)} title="Illustrative Employee Payslip" maxWidth={640}>
        {payslip && (
          <div className="printable-payslip" style={{ padding: 16, borderRadius: 12, border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 12, marginBottom: 14 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Nexora Digital Technologies Pvt. Ltd.</h2>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Fictional Demo Payslip • Not for Statutory Filing</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <strong>Period: {String(payslip.month).padStart(2, '0')}/{payslip.year}</strong>
                <div style={{ marginTop: 4 }}><StatusBadge status={payslip.status} /></div>
              </div>
            </div>

            <div className="grid-2" style={{ fontSize: '0.84rem', marginBottom: 16 }}>
              <div><strong>Employee:</strong> {payslip.employee?.fullName} ({payslip.employee?.employeeCode})</div>
              <div><strong>Department:</strong> {payslip.employee?.department?.name}</div>
              <div><strong>Designation:</strong> {payslip.employee?.designation}</div>
              <div><strong>Working Days / Unpaid Leave:</strong> {payslip.workingDays}d / {payslip.unpaidLeaveDays}d</div>
            </div>

            <div className="grid-2" style={{ fontSize: '0.86rem' }}>
              <div style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 700, marginBottom: 8, color: 'var(--success)' }}>Earnings (INR)</div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Basic Salary (50%)</span><span>{payslip.basicSalary.toLocaleString('en-IN')}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>HRA (20%)</span><span>{payslip.hra.toLocaleString('en-IN')}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Special Allowance (25%)</span><span>{payslip.specialAllowance.toLocaleString('en-IN')}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Other Allowance (5%)</span><span>{payslip.otherAllowance.toLocaleString('en-IN')}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, borderTop: '1px solid var(--border)', marginTop: 8, paddingTop: 6 }}>
                  <span>Gross Earnings</span><span>INR {payslip.grossSalary.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 700, marginBottom: 8, color: 'var(--danger)' }}>Illustrative Deductions (INR)</div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Standard Deduction (5%)</span><span>{payslip.illustrativeDeduction.toLocaleString('en-IN')}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Unpaid Leave Deduction</span><span>{payslip.unpaidLeaveDeduction.toLocaleString('en-IN')}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, borderTop: '1px solid var(--border)', marginTop: 8, paddingTop: 6 }}>
                  <span>Total Deductions</span><span>INR {payslip.totalDeductions.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            <div style={{ padding: 14, borderRadius: 10, background: 'var(--accent-soft)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 800, fontSize: '1.05rem' }}>
              <span>Illustrative Net Pay</span>
              <span>INR {payslip.netSalary.toLocaleString('en-IN')}</span>
            </div>

            <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
              <button className="btn btn-secondary" onClick={() => setPayslip(null)}>Close</button>
              <button className="btn btn-primary" onClick={() => window.print()}>
                <Printer size={15} /> Print Payslip
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
