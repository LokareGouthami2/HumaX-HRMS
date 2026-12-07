import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Network, Clock, CalendarOff, Briefcase,
  ClipboardCheck, Wallet, Target, Laptop, LifeBuoy, Megaphone,
  CalendarDays, UserMinus, Bot, Settings, Bell, Sun, Moon,
  LogOut, Menu, ChevronLeft, ChevronRight, Search
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { api } from '../services/api';
import { EmployeeAvatar } from '../components/UI';

const NAV_ITEMS = [
  { section: 'Workspace', to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER', 'EMPLOYEE'] },
  { section: 'Workspace', to: '/copilot', label: 'HumaX Copilot', icon: Bot, roles: ['SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER', 'EMPLOYEE'] },

  { section: 'People', to: '/employees', label: 'Employees', icon: Users, roles: ['SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER', 'EMPLOYEE'] },
  { section: 'People', to: '/org-chart', label: 'Org Chart', icon: Network, roles: ['SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER', 'EMPLOYEE'] },
  { section: 'People', to: '/attendance', label: 'Attendance', icon: Clock, roles: ['SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER', 'EMPLOYEE'] },
  { section: 'People', to: '/leave', label: 'Leave', icon: CalendarOff, roles: ['SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER', 'EMPLOYEE'] },

  { section: 'Operations', to: '/recruitment', label: 'Recruitment ATS', icon: Briefcase, roles: ['SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER'] },
  { section: 'Operations', to: '/onboarding', label: 'Onboarding', icon: ClipboardCheck, roles: ['SUPER_ADMIN', 'HR_MANAGER', 'EMPLOYEE'] },
  { section: 'Operations', to: '/payroll', label: 'Payroll & Payslips', icon: Wallet, roles: ['SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER', 'EMPLOYEE'] },
  { section: 'Operations', to: '/performance', label: 'Performance', icon: Target, roles: ['SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER', 'EMPLOYEE'] },

  { section: 'Workplace', to: '/assets', label: 'Assets', icon: Laptop, roles: ['SUPER_ADMIN', 'HR_MANAGER', 'EMPLOYEE'] },
  { section: 'Workplace', to: '/helpdesk', label: 'HR Helpdesk', icon: LifeBuoy, roles: ['SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER', 'EMPLOYEE'] },
  { section: 'Workplace', to: '/announcements', label: 'Announcements', icon: Megaphone, roles: ['SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER', 'EMPLOYEE'] },
  { section: 'Workplace', to: '/calendar', label: 'Calendar', icon: CalendarDays, roles: ['SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER', 'EMPLOYEE'] },
  { section: 'Workplace', to: '/offboarding', label: 'Offboarding', icon: UserMinus, roles: ['SUPER_ADMIN', 'HR_MANAGER', 'EMPLOYEE'] },
  { section: 'Admin', to: '/settings', label: 'Customization', icon: Settings, roles: ['SUPER_ADMIN', 'HR_MANAGER'] }
];

export default function AppLayout() {
  const { user, organization, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotif, setShowNotif] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const loadNotifications = async () => {
    try {
      const data = await api.get('/dashboard/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [location.pathname]);

  useEffect(() => {
    setMobileOpen(false);
    setShowNotif(false);
    setShowProfileMenu(false);
  }, [location.pathname]);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchQuery.trim().length >= 2) {
        try {
          const data = await api.get(`/dashboard/search?q=${encodeURIComponent(searchQuery.trim())}`);
          setSearchResults(data);
        } catch {
          setSearchResults(null);
        }
      } else {
        setSearchResults(null);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const markAllRead = async () => {
    await api.patch('/dashboard/notifications/read-all', {});
    loadNotifications();
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user?.role));
  const sections = [...new Set(visibleNav.map((i) => i.section))];
  const currentTitle = visibleNav.find((i) => location.pathname.startsWith(i.to))?.label || 'Workspace';

  return (
    <div className="app-shell">
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 35 }}
        />
      )}

      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header">
          <div className="brand-mark" style={{ cursor: 'pointer' }} onClick={() => navigate('/dashboard')}>
            <div className="brand-icon">{organization?.settings?.logoInitials || 'HX'}</div>
            {!collapsed && (
              <div>
                <div style={{ lineHeight: 1.1 }}>HumaX</div>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                  {organization?.shortName || 'Nexora'} HRMS
                </div>
              </div>
            )}
          </div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            style={{ padding: 6 }}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        <nav className="sidebar-nav">
          {sections.map((sec) => (
            <div key={sec}>
              {!collapsed && <div className="nav-section-label">{sec}</div>}
              {visibleNav
                .filter((item) => item.section === sec)
                .map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                      title={item.label}
                    >
                      <Icon size={18} />
                      {!collapsed && <span>{item.label}</span>}
                    </NavLink>
                  );
                })}
            </div>
          ))}
        </nav>
      </aside>

      <div className="main-area">
        <div className="demo-banner no-print">
          <span>
            <strong style={{ color: 'var(--accent-primary)' }}>FICTIONAL DEMO WORKSPACE:</strong>{' '}
            Nexora Digital Technologies Pvt. Ltd. — All 48 employees, salaries, and records are synthetic demonstration data.
          </span>
          <span className="badge badge-accent">{user?.role?.replace('_', ' ')}</span>
        </div>

        <header className="topbar no-print">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button className="btn btn-ghost btn-sm mobile-menu-btn" onClick={() => setMobileOpen(true)}>
              <Menu size={20} />
            </button>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>HumaX / {currentTitle}</div>
              <div style={{ fontWeight: 700, fontSize: '1rem' }}>{currentTitle}</div>
            </div>
          </div>

          <div style={{ position: 'relative', flex: '0 1 340px', display: 'flex', alignItems: 'center' }}>
            <Search size={15} style={{ position: 'absolute', left: 12, color: 'var(--text-secondary)' }} />
            <input
              className="input"
              style={{ paddingLeft: 34, paddingTop: 7, paddingBottom: 7, fontSize: '0.82rem' }}
              placeholder="Global search (employees, jobs)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchResults && (
              <div
                className="card"
                style={{ position: 'absolute', top: '110%', left: 0, right: 0, zIndex: 60, padding: 12, maxHeight: 320, overflowY: 'auto' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-secondary)' }}>SEARCH RESULTS</span>
                  <button className="btn btn-ghost btn-sm" style={{ padding: '2px 6px' }} onClick={() => { setSearchQuery(''); setSearchResults(null); }}>Clear</button>
                </div>
                {searchResults.employees?.map((emp) => (
                  <div
                    key={emp.id}
                    onClick={() => { setSearchQuery(''); setSearchResults(null); navigate(`/employees/${emp.id}`); }}
                    style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 6px', borderRadius: 8, cursor: 'pointer' }}
                  >
                    <EmployeeAvatar initials={emp.avatarInitials} color={emp.avatarColor} size={30} />
                    <div>
                      <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{emp.fullName} ({emp.employeeCode})</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>{emp.designation}</div>
                    </div>
                  </div>
                ))}
                {searchResults.employees?.length === 0 && searchResults.jobs?.length === 0 && (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', padding: 8 }}>No matches found.</div>
                )}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button className="btn btn-ghost btn-sm" onClick={toggleTheme} title="Switch theme" style={{ padding: 8 }}>
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <div style={{ position: 'relative' }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowNotif((v) => !v)} style={{ padding: 8, position: 'relative' }}>
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span style={{ position: 'absolute', top: 3, right: 3, width: 8, height: 8, borderRadius: '50%', background: 'var(--danger)' }} />
                )}
              </button>
              {showNotif && (
                <div className="card" style={{ position: 'absolute', right: 0, top: '120%', width: 320, zIndex: 60, padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>Notifications ({unreadCount})</span>
                    <button className="btn btn-ghost btn-sm" onClick={markAllRead}>Mark all read</button>
                  </div>
                  <div style={{ maxHeight: 280, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {notifications.length === 0 && <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>No notifications.</div>}
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => { if (n.link) navigate(n.link); setShowNotif(false); }}
                        style={{
                          padding: 10,
                          borderRadius: 10,
                          background: n.isRead ? 'transparent' : 'var(--accent-soft)',
                          border: '1px solid var(--border)',
                          cursor: 'pointer'
                        }}
                      >
                        <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>{n.title}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{n.message}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div style={{ position: 'relative' }}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setShowProfileMenu((v) => !v)}
                style={{ padding: '5px 10px 5px 6px' }}
              >
                <EmployeeAvatar
                  initials={user?.employee?.avatarInitials || 'HX'}
                  color={user?.employee?.avatarColor}
                  size={28}
                />
                <span style={{ fontSize: '0.82rem' }}>{user?.employee?.fullName || user?.email}</span>
              </button>
              {showProfileMenu && (
                <div className="card" style={{ position: 'absolute', right: 0, top: '120%', width: 220, zIndex: 60, padding: 10 }}>
                  <div style={{ padding: '6px 8px', borderBottom: '1px solid var(--border)', marginBottom: 6 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{user?.employee?.fullName}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{user?.employee?.designation}</div>
                  </div>
                  {user?.employeeId && (
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ width: '100%', justifyContent: 'flex-start' }}
                      onClick={() => navigate(`/employees/${user.employeeId}`)}
                    >
                      My Profile
                    </button>
                  )}
                  <button
                    className="btn btn-ghost btn-sm"
                    style={{ width: '100%', justifyContent: 'flex-start', color: 'var(--danger)' }}
                    onClick={handleLogout}
                  >
                    <LogOut size={15} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
