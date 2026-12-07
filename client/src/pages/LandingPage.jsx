import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, Clock, CalendarOff, Briefcase, Wallet, Bot,
  ShieldCheck, Sliders, CheckCircle2, ArrowRight, Sun, Moon, Layers, Sparkles
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { api } from '../services/api';
import { Modal, FormInput } from '../components/UI';
import { useToast } from '../context/ToastContext';

const FEATURES = [
  { icon: Users, title: 'Employee Lifecycle & Org Chart', desc: 'Centralized profiles, reporting hierarchy, soft offboarding, and CSV exports.' },
  { icon: Clock, title: 'IST Attendance & Regularization', desc: 'One-click check-in/out in Asia/Kolkata time with late detection and calendar views.' },
  { icon: CalendarOff, title: 'Transactional Leave Engine', desc: 'Overlap checks, balance validation, manager approval queues, and calendar sync.' },
  { icon: Briefcase, title: 'Recruitment ATS & Onboarding', desc: 'Kanban pipeline, rule-based skill matching, interviews, and 1-click hire conversion.' },
  { icon: Wallet, title: 'Illustrative Payroll & Payslips', desc: 'Configurable salary splits, unpaid leave deductions, and printable payslips.' },
  { icon: Bot, title: 'HumaX Copilot', desc: 'Rule-based authorized DB analytics by default with optional Gemini AI commentary.' }
];

const BEFORE_AFTER = [
  ['Employee records scattered in Excel', 'Centralized 48-employee searchable directory & org chart'],
  ['Attendance tracked in manual sheets', 'Automated IST check-in/out with regularization workflow'],
  ['Leave requests lost in chat messages', 'Manager approvals with atomic leave-balance updates'],
  ['Recruitment via emails & separate calendars', 'Unified ATS Kanban pipeline & interview scheduler'],
  ['Manual payroll spreadsheet errors', 'Automated illustrative payroll runs & printable payslips'],
  ['Zero workforce visibility for leadership', 'Live DB-driven CEO, HR & Manager analytics dashboards']
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const [summary, setSummary] = useState(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', company: '', email: '', requirements: '' });

  useEffect(() => {
    api.get('/auth/public-summary').then(setSummary).catch(() => {});
  }, []);

  const handleInquirySubmit = (e) => {
    e.preventDefault();
    if (!contactForm.name || !contactForm.email) {
      showToast('Please enter your name and email.', 'error');
      return;
    }
    showToast('Inquiry preview submitted! Configure your contact endpoint in production.', 'success');
    setContactOpen(false);
    setContactForm({ name: '', company: '', email: '', requirements: '' });
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-main)', color: 'var(--text-primary)' }}>
      {/* Top Navbar */}
      <header style={{ borderBottom: '1px solid var(--border)', background: 'var(--glass-bg)', backdropFilter: 'blur(12px)', position: 'sticky', top: 0, zIndex: 30 }}>
        <div style={{ maxWidth: 1220, margin: '0 auto', padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <div className="brand-mark">
            <div className="brand-icon">HX</div>
            <div>
              <div>HumaX <span style={{ color: 'var(--accent-primary)' }}>HRMS</span></div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Empowering People. Simplifying Work.</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button className="btn btn-ghost btn-sm" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => setContactOpen(true)}>Request Customization</button>
            <button className="btn btn-primary btn-sm" onClick={() => navigate('/login')}>
              Explore Live Demo <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section style={{ maxWidth: 1220, margin: '0 auto', padding: '64px 24px 48px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 36, alignItems: 'center' }}>
        <div>
          <span className="badge badge-accent" style={{ marginBottom: 16 }}>
            <Sparkles size={13} /> Commercial Product Showcase • Fictional Demo Data
          </span>
          <h1 style={{ fontSize: 'clamp(2.1rem, 4vw, 3.2rem)', fontWeight: 800, lineHeight: 1.12, margin: '0 0 18px', letterSpacing: '-0.03em' }}>
            Manage People.<br />
            Simplify Operations.<br />
            <span style={{ background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Grow Smarter.
            </span>
          </h1>
          <p style={{ fontSize: '1.05rem', color: 'var(--text-secondary)', marginBottom: 28, maxWidth: 560 }}>
            HumaX brings employee management, attendance, recruitment, leave, payroll and workforce analytics into one intelligent workspace.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <button className="btn btn-primary" onClick={() => navigate('/login')}>
              Explore Live Demo <ArrowRight size={17} />
            </button>
            <button className="btn btn-secondary" onClick={() => setContactOpen(true)}>
              Request Customization
            </button>
          </div>
        </div>

        {/* Live Fictional Case Study Preview Card */}
        <div className="card" style={{ padding: 24, background: 'linear-gradient(160deg, var(--bg-card), var(--bg-elevated))' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-primary)', textTransform: 'uppercase' }}>
                Fictional Case Study Workspace
              </div>
              <h3 style={{ margin: '4px 0 0', fontSize: '1.15rem' }}>
                {summary?.fictionalClient?.name || 'Nexora Digital Technologies Pvt. Ltd.'}
              </h3>
            </div>
            <span className="badge badge-info">Demo Only</span>
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 0 }}>
            Bengaluru, India • Hybrid Tech Startup (Fictional demonstration company showcasing full lifecycle HR automation)
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, margin: '18px 0' }}>
            <div style={{ background: 'var(--bg-main)', padding: 14, borderRadius: 12, border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>{summary?.fictionalClient?.activeEmployees ?? 48}</div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Employees</div>
            </div>
            <div style={{ background: 'var(--bg-main)', padding: 14, borderRadius: 12, border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>{summary?.fictionalClient?.departments ?? 6}</div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Departments</div>
            </div>
            <div style={{ background: 'var(--bg-main)', padding: 14, borderRadius: 12, border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>{summary?.fictionalClient?.openPositions ?? 5}</div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Open Roles</div>
            </div>
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', gap: 8, alignItems: 'center' }}>
            <ShieldCheck size={16} color="var(--success)" />
            4 Role-Based Demo Logins (CEO, HR Manager, Dept Manager, Employee)
          </div>
        </div>
      </section>

      {/* Business Problems Solved */}
      <section style={{ maxWidth: 1220, margin: '0 auto', padding: '32px 24px' }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title" style={{ fontSize: '1.3rem' }}>Fictional Case Study: Transforming Nexora Operations</h2>
              <p className="card-subtitle">How HumaX replaces fragmented spreadsheets and chat approvals with one governed system</p>
            </div>
            <span className="badge badge-neutral">Fictional Scenario</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14 }}>
            {BEFORE_AFTER.map(([before, after], i) => (
              <div key={i} style={{ padding: 14, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg-main)' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--danger)', fontWeight: 600, marginBottom: 4 }}>Before: {before}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--success)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={15} /> After: {after}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section style={{ maxWidth: 1220, margin: '0 auto', padding: '32px 24px' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 8 }}>Complete Workforce Modules</h2>
        <p style={{ color: 'var(--text-secondary)', marginTop: 0, marginBottom: 24 }}>Built with server-side RBAC, SQLite + Prisma transactions, and zero mandatory paid APIs.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 18 }}>
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="card">
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--accent-soft)', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
                  <Icon size={20} />
                </div>
                <h3 style={{ margin: '0 0 6px', fontSize: '1rem' }}>{f.title}</h3>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tech Stack & Customization + Developer */}
      <section style={{ maxWidth: 1220, margin: '0 auto', padding: '24px 24px 64px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <Layers size={20} color="var(--accent-primary)" />
            <h3 className="card-title">Technology Stack & Customization</h3>
          </div>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            React.js, Vite, Recharts, Node.js, Express.js, Prisma ORM, SQLite, JWT + bcrypt authentication, and optional Gemini AI integration.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', marginTop: 12 }}>
            <Sliders size={16} color="var(--accent-primary)" />
            Configurable company branding, working hours, leave policies, holidays, and salary structure.
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-primary)', textTransform: 'uppercase' }}>
            Developer Profile
          </div>
          <h3 style={{ margin: '6px 0 2px', fontSize: '1.2rem' }}>Gouthami Lokare</h3>
          <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: 10 }}>
            Freelance Software Developer
          </div>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 0 }}>
            I build customized software applications, intelligent business solutions and workflow automation systems for startups and growing businesses.
          </p>
          <button className="btn btn-primary btn-sm" onClick={() => setContactOpen(true)}>
            Contact for Customization
          </button>
        </div>
      </section>

      <footer style={{ borderTop: '1px solid var(--border)', padding: '20px 24px', textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
        HumaX HRMS • Developed by Gouthami Lokare • Fictional Demonstration Data Only (Nexora Digital Technologies Pvt. Ltd. is not a real paying client)
      </footer>

      <Modal open={contactOpen} onClose={() => setContactOpen(false)} title="Request Business Customization">
        <form onSubmit={handleInquirySubmit}>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 0 }}>
            Interested in tailoring HumaX HRMS for your startup or organization? Share your requirements below.
          </p>
          <FormInput label="Your Name" value={contactForm.name} onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })} placeholder="Enter your name" required />
          <FormInput label="Company Name" value={contactForm.company} onChange={(e) => setContactForm({ ...contactForm, company: e.target.value })} placeholder="Organization name" />
          <FormInput label="Work Email" type="email" value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} placeholder="name@company.example" required />
          <FormInput label="Customization Requirements">
            <textarea
              className="textarea"
              rows={3}
              value={contactForm.requirements}
              onChange={(e) => setContactForm({ ...contactForm, requirements: e.target.value })}
              placeholder="Employee count, custom leave/payroll policies, branding..."
            />
          </FormInput>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setContactOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Send Inquiry</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
