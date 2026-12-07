import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Shield, Users, Briefcase, UserCheck, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DEMO_BUTTONS = [
  { role: 'SUPER_ADMIN', label: 'Explore as CEO', name: 'Arjun Mehta', email: 'arjun.mehta@nexora.example', icon: Shield },
  { role: 'HR_MANAGER', label: 'Explore as HR Manager', name: 'Priya Sharma', email: 'priya.sharma@nexora.example', icon: Users },
  { role: 'DEPARTMENT_MANAGER', label: 'Explore as Department Manager', name: 'Aditya Kumar', email: 'aditya.kumar@nexora.example', icon: Briefcase },
  { role: 'EMPLOYEE', label: 'Explore as Employee', name: 'Neha Patel', email: 'neha.patel@nexora.example', icon: UserCheck }
];

export default function LoginPage() {
  const { login, demoLogin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      showToast(`Welcome back, ${user.employee?.fullName || user.email}`, 'success');
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (role) => {
    setError('');
    setSubmitting(true);
    try {
      const user = await demoLogin(role);
      showToast(`Demo session started: ${user.employee?.fullName}`, 'success');
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Demo login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', background: 'var(--bg-main)' }}>
      {/* Left Brand Panel */}
      <div
        style={{
          background: 'linear-gradient(155deg, #0F172A 0%, #1E1B4B 55%, #312E81 100%)',
          color: '#F8FAFC',
          padding: '48px 40px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'
        }}
      >
        <div>
          <button
            className="btn btn-ghost btn-sm"
            style={{ color: '#CBD5E1', paddingLeft: 0, marginBottom: 28 }}
            onClick={() => navigate('/')}
          >
            <ArrowLeft size={16} /> Back to Product Overview
          </button>
          <div className="brand-mark" style={{ fontSize: '1.5rem', marginBottom: 14 }}>
            <div className="brand-icon" style={{ width: 44, height: 44 }}>HX</div>
            <span>HumaX HRMS</span>
          </div>
          <p style={{ fontSize: '1.1rem', color: '#C7D2FE', fontWeight: 500, marginTop: 0 }}>
            Empowering People. Simplifying Work.
          </p>

          <div style={{ marginTop: 32, display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[
              '48-employee fictional Nexora Digital Technologies workspace',
              'Server-side RBAC across 4 distinct organizational roles',
              '6 months of realistic attendance, leave & illustrative payroll data',
              'Rule-based HumaX Copilot analytics with zero mandatory paid APIs'
            ].map((item) => (
              <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.9rem', color: '#E2E8F0' }}>
                <CheckCircle2 size={17} color="#10B981" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Simple CSS/SVG illustration card */}
        <div style={{ marginTop: 40, padding: 20, borderRadius: 16, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)' }}>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#A5B4FC', fontWeight: 700 }}>
            Fictional Demonstration Notice
          </div>
          <div style={{ fontSize: '0.84rem', color: '#CBD5E1', marginTop: 6 }}>
            All accounts below authenticate synthetic demonstration records for Nexora Digital Technologies Pvt. Ltd. Default password for manual login: <code>Nexora@2026</code>
          </div>
        </div>
      </div>

      {/* Right Login & Demo Panel */}
      <div style={{ padding: '40px 28px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: '100%', maxWidth: 440 }}>
          <h1 style={{ margin: '0 0 6px', fontSize: '1.65rem', fontWeight: 800 }}>Sign in to HumaX</h1>
          <p style={{ margin: '0 0 24px', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            Enter your Nexora demo credentials or launch a one-click role preview.
          </p>

          {error && (
            <div style={{ background: 'var(--danger-soft)', color: 'var(--danger)', padding: '10px 14px', borderRadius: 10, fontSize: '0.84rem', fontWeight: 600, marginBottom: 16 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Work Email</label>
              <input
                className="input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="neha.patel@nexora.example"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  className="input"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  style={{ paddingRight: 40 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
                  aria-label="Toggle password visibility"
                >
                  {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button className="btn btn-primary" type="submit" style={{ width: '100%', marginTop: 4 }} disabled={submitting}>
              {submitting ? 'Authenticating...' : 'Sign In'}
            </button>
          </form>

          <div style={{ margin: '26px 0 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
              One-Click Fictional Demo Access
            </span>
            <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {DEMO_BUTTONS.map((d) => {
              const Icon = d.icon;
              return (
                <button
                  key={d.role}
                  type="button"
                  className="btn btn-secondary"
                  disabled={submitting}
                  onClick={() => handleDemo(d.role)}
                  style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '12px 14px', gap: 4, textAlign: 'left' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--accent-primary)', fontSize: '0.8rem', fontWeight: 700 }}>
                    <Icon size={15} /> {d.label}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', fontWeight: 500 }}>{d.name}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
