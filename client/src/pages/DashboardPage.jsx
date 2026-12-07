import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, UserCheck, UserX, CalendarOff, Laptop, Briefcase,
  Clock, Wallet, Target, LifeBuoy, Megaphone, Gift, Award, LogIn, LogOut as LogOutIcon
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { DashboardCard, ChartCard, StatusBadge, EmployeeAvatar, LoadingSkeleton, ErrorState } from '../components/UI';

const PIE_COLORS = ['#6366F1', '#8B5CF6', '#10B981', '#F59E0B', '#38BDF8', '#EC4899'];

export default function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [departmentId, setDepartmentId] = useState('ALL');
  const [range, setRange] = useState('6m');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [dash, empMeta] = await Promise.all([
        api.get(`/dashboard?departmentId=${departmentId}&range=${range}`),
        api.get('/employees?limit=1')
      ]);
      setData(dash);
      setDepartments(empMeta.filters?.departments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [departmentId, range]);

  const handleCheckIn = async () => {
    setActionBusy(true);
    try {
      const res = await api.post('/attendance/check-in', {});
      showToast(res.message, 'success');
      loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleCheckOut = async () => {
    setActionBusy(true);
    try {
      const res = await api.post('/attendance/check-out', {});
      showToast(res.message, 'success');
      loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActionBusy(false);
    }
  };

  if (loading && !data) return <LoadingSkeleton count={6} />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;
  if (!data) return null;

  const { kpis, charts, pendingRequests, announcements, upcomingHolidays, upcomingBirthdays, workAnniversaries, onboardingSummary, recentActivity, personal, todayStr } = data;
  const role = user?.role;

  // EMPLOYEE DASHBOARD
  if (role === 'EMPLOYEE') {
    const todayAtt = personal?.todayAttendance;
    const canCheckIn = !todayAtt || (!todayAtt.checkIn && todayAtt.status !== 'On Leave' && todayAtt.status !== 'Holiday' && todayAtt.status !== 'Weekend');
    const canCheckOut = todayAtt && todayAtt.checkIn && !todayAtt.checkOut;

    return (
      <div>
        <div className="card" style={{ marginBottom: 24, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
          <div>
            <h1 style={{ margin: '0 0 4px', fontSize: '1.45rem' }}>
              Good Day, {user?.employee?.firstName || 'Team Member'}!
            </h1>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
              {todayStr} (Asia/Kolkata) • {user?.employee?.designation} • {user?.employee?.department?.name}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <StatusBadge status={todayAtt?.status || 'Not Checked In'} />
            {todayAtt?.checkIn && <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>In: {todayAtt.checkIn}</span>}
            {todayAtt?.checkOut && <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Out: {todayAtt.checkOut} ({todayAtt.workingHours}h)</span>}
            {canCheckIn && (
              <button className="btn btn-success" disabled={actionBusy} onClick={handleCheckIn}>
                <LogIn size={16} /> Check In
              </button>
            )}
            {canCheckOut && (
              <button className="btn btn-primary" disabled={actionBusy} onClick={handleCheckOut}>
                <LogOutIcon size={16} /> Check Out
              </button>
            )}
          </div>
        </div>

        <div className="kpi-grid">
          {personal?.leaveBalances?.slice(0, 3).map((lb) => (
            <DashboardCard
              key={lb.id}
              title={lb.leaveType}
              value={`${lb.remainingDays}d`}
              subtitle={`Used: ${lb.usedDays}d • Pending: ${lb.pendingDays}d`}
              icon={CalendarOff}
              onClick={() => navigate('/leave')}
            />
          ))}
          <DashboardCard
            title="Assigned Goals"
            value={personal?.goals?.length || 0}
            subtitle="Active performance objectives"
            icon={Target}
            onClick={() => navigate('/performance')}
          />
        </div>

        <div className="grid-2">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Quick Actions</h3>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button className="btn btn-primary btn-sm" onClick={() => navigate('/leave')}>Apply for Leave</button>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/attendance')}>View Attendance</button>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/payroll')}>Download Payslip</button>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/helpdesk')}>Submit HR Ticket</button>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/employees/${user.employeeId}`)}>View Profile</button>
            </div>

            <h4 style={{ margin: '22px 0 10px', fontSize: '0.92rem' }}>My Goals</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {personal?.goals?.map((g) => (
                <div key={g.id} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', fontWeight: 600 }}>
                    <span>{g.title}</span>
                    <span>{g.progressPercent}%</span>
                  </div>
                  <div style={{ height: 6, background: 'var(--bg-elevated)', borderRadius: 99, marginTop: 8 }}>
                    <div style={{ width: `${g.progressPercent}%`, height: '100%', background: 'var(--accent-primary)', borderRadius: 99 }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Recent Payslips & Upcoming Holidays</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 18 }}>
              {personal?.recentPayslips?.map((p) => (
                <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 10, borderRadius: 10, border: '1px solid var(--border)' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>Payslip {p.month}/{p.year}</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Illustrative Net: INR {p.netSalary.toLocaleString('en-IN')}</div>
                  </div>
                  <button className="btn btn-secondary btn-sm" onClick={() => navigate('/payroll')}>Open</button>
                </div>
              ))}
            </div>

            <h4 style={{ margin: '12px 0 8px', fontSize: '0.92rem' }}>Upcoming Holidays</h4>
            {upcomingHolidays.map((h) => (
              <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                <span>{h.name}</span>
                <span style={{ color: 'var(--text-secondary)' }}>{h.date}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Company Announcements</h3>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
            {announcements.slice(0, 3).map((a) => (
              <div key={a.id} style={{ padding: 14, borderRadius: 12, border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span className="badge badge-accent">{a.category}</span>
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 4 }}>{a.title}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{a.content}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // CEO, HR MANAGER, DEPARTMENT MANAGER DASHBOARDS
  const isExecutiveOrHR = ['SUPER_ADMIN', 'HR_MANAGER'].includes(role);

  return (
    <div>
      {/* Filter Bar */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>
            {role === 'SUPER_ADMIN' ? 'Executive CEO Dashboard' : role === 'HR_MANAGER' ? 'HR Operations Dashboard' : 'Engineering Team Dashboard'}
          </h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Live metrics computed from Nexora database • {todayStr} IST
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {isExecutiveOrHR && (
            <select className="select" style={{ width: 'auto' }} value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          )}
          <select className="select" style={{ width: 'auto' }} value={range} onChange={(e) => setRange(e.target.value)}>
            <option value="6m">Last 6 Months</option>
            <option value="3m">Last 3 Months</option>
          </select>
          {role === 'HR_MANAGER' && (
            <>
              <button className="btn btn-primary btn-sm" onClick={() => navigate('/employees')}>+ Add Employee</button>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/recruitment')}>Recruitment</button>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/announcements')}>Publish Announcement</button>
            </>
          )}
        </div>
      </div>

      {/* Role-Specific KPI Cards */}
      <div className="kpi-grid">
        <DashboardCard title={role === 'DEPARTMENT_MANAGER' ? 'Team Size' : 'Active Employees'} value={kpis.activeEmployees} subtitle={`Total records: ${kpis.totalEmployees}`} icon={Users} onClick={() => navigate('/employees')} />
        <DashboardCard title="Present Today" value={kpis.presentToday} subtitle="Checked in / Remote" icon={UserCheck} accent="var(--success)" onClick={() => navigate('/attendance')} />
        <DashboardCard title="Absent Today" value={kpis.absentToday} subtitle="Not checked in yet" icon={UserX} accent="var(--danger)" />
        <DashboardCard title="On Leave Today" value={kpis.onLeaveToday} subtitle={`${kpis.pendingLeaveApprovals} pending approvals`} icon={CalendarOff} accent="var(--warning)" onClick={() => navigate('/leave')} />

        {isExecutiveOrHR && (
          <>
            <DashboardCard title="Remote Workforce" value={kpis.remoteEmployees} subtitle="Remote-designated staff" icon={Laptop} />
            <DashboardCard title="New Hires (90d)" value={kpis.newHires} subtitle={`${kpis.employeesInOnboarding} in onboarding`} icon={Gift} onClick={() => navigate('/onboarding')} />
            <DashboardCard title="Active Job Openings" value={kpis.activeJobOpenings} subtitle={`${kpis.totalApplicants} applicants • ${kpis.scheduledInterviews} interviews`} icon={Briefcase} onClick={() => navigate('/recruitment')} />
            <DashboardCard title="Monthly Gross Payroll" value={`INR ${(kpis.monthlyPayrollExpenditure || 0).toLocaleString('en-IN')}`} subtitle="Illustrative gross monthly total" icon={Wallet} onClick={() => navigate('/payroll')} />
          </>
        )}

        {role === 'HR_MANAGER' && (
          <>
            <DashboardCard title="Open HR Tickets" value={kpis.openSupportTickets} subtitle="Helpdesk queue" icon={LifeBuoy} onClick={() => navigate('/helpdesk')} />
            <DashboardCard title="Probation Reviews" value={kpis.probationReviews} subtitle={`${kpis.attendanceIrregularities} attendance alerts`} icon={Clock} />
          </>
        )}

        {role === 'DEPARTMENT_MANAGER' && (
          <>
            <DashboardCard title="Pending Approvals" value={kpis.pendingLeaveApprovals} subtitle="Team leave requests" icon={CalendarOff} onClick={() => navigate('/leave')} />
            <DashboardCard title="Active Team Goals" value={kpis.activeTeamGoals} subtitle="In progress goals" icon={Target} onClick={() => navigate('/performance')} />
          </>
        )}
      </div>

      {/* Charts */}
      <div className="grid-2">
        <ChartCard title="Attendance Trends" subtitle="Recent workday check-in distribution">
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={charts.attendanceTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" stroke="var(--text-secondary)" fontSize={12} />
                <YAxis stroke="var(--text-secondary)" fontSize={12} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10 }} />
                <Bar dataKey="present" name="Office/Hybrid" fill="#6366F1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="remote" name="Remote" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="leave" name="On Leave" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {isExecutiveOrHR ? (
          <ChartCard title="Department Headcount Distribution" subtitle="Calculated from active employee records">
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={charts.departmentDistribution} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis type="number" stroke="var(--text-secondary)" fontSize={12} />
                  <YAxis dataKey="code" type="category" stroke="var(--text-secondary)" fontSize={12} width={60} />
                  <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10 }} />
                  <Bar dataKey="count" name="Employees" fill="#8B5CF6" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        ) : (
          <ChartCard title="Team Work Mode Distribution" subtitle="Hybrid, Office & Remote split">
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={charts.workModeDistribution} dataKey="count" nameKey="mode" cx="50%" cy="50%" outerRadius={90} label>
                    {charts.workModeDistribution.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        )}
      </div>

      {isExecutiveOrHR && (
        <div className="grid-2">
          <ChartCard title="Monthly Payroll Expenditure (Illustrative)" subtitle="Gross vs Net salary outflow (INR)">
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <AreaChart data={charts.payrollTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="month" stroke="var(--text-secondary)" fontSize={12} />
                  <YAxis stroke="var(--text-secondary)" fontSize={11} />
                  <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10 }} />
                  <Area type="monotone" dataKey="gross" name="Gross INR" stroke="#6366F1" fill="rgba(99,102,241,0.22)" />
                  <Area type="monotone" dataKey="net" name="Net INR" stroke="#10B981" fill="rgba(16,185,129,0.2)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <ChartCard title="Recruitment Funnel & Headcount Growth" subtitle="Candidate stages across 5 active openings">
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <LineChart data={charts.headcountTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="month" stroke="var(--text-secondary)" fontSize={12} />
                  <YAxis stroke="var(--text-secondary)" fontSize={12} />
                  <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10 }} />
                  <Line type="monotone" dataKey="headcount" name="Active Headcount" stroke="#8B5CF6" strokeWidth={3} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
      )}

      {/* Bottom Operational Lists */}
      <div className="grid-3">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Pending Leave Approvals</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/leave')}>View All</button>
          </div>
          {pendingRequests.length === 0 ? (
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>No pending leave requests.</div>
          ) : (
            pendingRequests.map((r) => (
              <div key={r.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{r.employee.fullName}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{r.leaveType} • {r.startDate} ({r.workingDays}d)</div>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Celebrations & Milestones</h3>
            <Award size={18} color="var(--accent-primary)" />
          </div>
          <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>UPCOMING BIRTHDAYS</div>
          {upcomingBirthdays.length === 0 ? (
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 12 }}>None in next 30 days.</div>
          ) : (
            upcomingBirthdays.map((b) => (
              <div key={b.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0' }}>
                <EmployeeAvatar initials={b.avatarInitials} color={b.avatarColor} size={28} />
                <div style={{ fontSize: '0.84rem' }}>
                  <strong>{b.fullName}</strong> <span style={{ color: 'var(--text-secondary)' }}>({b.date})</span>
                </div>
              </div>
            ))
          )}
          <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-secondary)', margin: '12px 0 6px' }}>WORK ANNIVERSARIES</div>
          {workAnniversaries.length === 0 ? (
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>None in next 30 days.</div>
          ) : (
            workAnniversaries.map((w) => (
              <div key={w.id} style={{ fontSize: '0.84rem', padding: '4px 0' }}>
                <strong>{w.fullName}</strong> — {w.years} yr(s) ({w.date})
              </div>
            ))
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">{recentActivity.length > 0 ? 'Recent Activity' : 'Announcements'}</h3>
            <Megaphone size={18} color="var(--accent-primary)" />
          </div>
          {recentActivity.length > 0
            ? recentActivity.slice(0, 5).map((a) => (
                <div key={a.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: '0.82rem' }}>
                  <div style={{ fontWeight: 600 }}>{a.action.replace(/_/g, ' ')}</div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.76rem' }}>{a.details}</div>
                </div>
              ))
            : announcements.slice(0, 4).map((a) => (
                <div key={a.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: '0.82rem' }}>
                  <div style={{ fontWeight: 600 }}>{a.title}</div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.76rem' }}>{a.category}</div>
                </div>
              ))}
        </div>
      </div>
    </div>
  );
}
