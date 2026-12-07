import React from 'react';
import { Search, X, AlertCircle, Inbox } from 'lucide-react';

export function DashboardCard({ title, value, subtitle, icon: Icon, accent = 'var(--accent-primary)', onClick }) {
  return (
    <div className="kpi-card" onClick={onClick} style={{ cursor: onClick ? 'pointer' : 'default' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span className="kpi-label">{title}</span>
        {Icon && (
          <div style={{ width: 34, height: 34, borderRadius: 10, background: 'var(--accent-soft)', color: accent, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon size={18} />
          </div>
        )}
      </div>
      <div className="kpi-value">{value}</div>
      {subtitle && <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{subtitle}</div>}
    </div>
  );
}

export function ChartCard({ title, subtitle, action, children }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">{title}</h3>
          {subtitle && <p className="card-subtitle">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div>{children}</div>
    </div>
  );
}

export function EmployeeAvatar({ initials, color = '#6366F1', size = 38 }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: color,
        color: '#fff',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 700,
        fontSize: Math.max(11, Math.round(size * 0.36)),
        flexShrink: 0
      }}
    >
      {initials || 'NX'}
    </div>
  );
}

export function StatusBadge({ status }) {
  const s = String(status || '').toLowerCase();
  let cls = 'badge-neutral';
  if (['active', 'present', 'approved', 'completed', 'paid', 'hired', 'resolved', 'verified', 'acknowledged'].includes(s)) {
    cls = 'badge-success';
  } else if (['pending', 'probation', 'in progress', 'screening', 'shortlisted', 'interview', 'half day', 'preview', 'on notice'].includes(s)) {
    cls = 'badge-warning';
  } else if (['absent', 'rejected', 'inactive', 'cancelled', 'needs repair', 'high'].includes(s)) {
    cls = 'badge-danger';
  } else if (['remote', 'offer', 'open', 'assigned', 'holiday'].includes(s)) {
    cls = 'badge-info';
  } else if (['hybrid'].includes(s)) {
    cls = 'badge-accent';
  }
  return <span className={`badge ${cls}`}>{status}</span>;
}

export function Modal({ open, onClose, title, children, maxWidth = 620 }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" style={{ maxWidth }} onClick={(e) => e.stopPropagation()}>
        <div className="card-header" style={{ marginBottom: 18 }}>
          <h3 className="card-title" style={{ fontSize: '1.1rem' }}>{title}</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmText = 'Confirm', danger = false }) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth={440}>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 0 }}>{message}</p>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
        <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
        <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>{confirmText}</button>
      </div>
    </Modal>
  );
}

export function FormInput({ label, error, children, ...props }) {
  return (
    <div className="form-group">
      {label && <label className="form-label">{label}</label>}
      {children || <input className="input" {...props} />}
      {error && <span style={{ fontSize: '0.75rem', color: 'var(--danger)' }}>{error}</span>}
    </div>
  );
}

export function SearchBar({ value, onChange, placeholder = 'Search...' }) {
  return (
    <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
      <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
      <input
        className="input"
        style={{ paddingLeft: 36 }}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

export function FilterPanel({ children }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginBottom: 18 }}>
      {children}
    </div>
  );
}

export function DataTable({ columns, rows, emptyTitle = 'No records found', emptyMessage = 'Try adjusting your filters.' }) {
  if (!rows || rows.length === 0) {
    return <EmptyState title={emptyTitle} message={emptyMessage} />;
  }
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key || c.label}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={row.id || idx}>
              {columns.map((c) => (
                <td key={c.key || c.label}>{c.render ? c.render(row) : row[c.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', message = 'Records will appear here once added.', action }) {
  return (
    <div style={{ textAlign: 'center', padding: '42px 16px', color: 'var(--text-secondary)' }}>
      <Inbox size={36} style={{ opacity: 0.55, marginBottom: 10 }} />
      <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>{title}</div>
      <div style={{ fontSize: '0.85rem', marginBottom: action ? 14 : 0 }}>{message}</div>
      {action}
    </div>
  );
}

export function ErrorState({ message = 'Unable to load data.', onRetry }) {
  return (
    <div className="card" style={{ textAlign: 'center', padding: 32, borderColor: 'var(--danger)' }}>
      <AlertCircle size={32} color="var(--danger)" style={{ marginBottom: 8 }} />
      <div style={{ fontWeight: 700, marginBottom: 6 }}>Something went wrong</div>
      <div style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 14 }}>{message}</div>
      {onRetry && <button className="btn btn-secondary btn-sm" onClick={onRetry}>Retry</button>}
    </div>
  );
}

export function LoadingSkeleton({ count = 4 }) {
  return (
    <div className="kpi-grid">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="kpi-card">
          <div className="skeleton" style={{ height: 14, width: '55%' }} />
          <div className="skeleton" style={{ height: 32, width: '40%', marginTop: 8 }} />
          <div className="skeleton" style={{ height: 12, width: '75%', marginTop: 6 }} />
        </div>
      ))}
    </div>
  );
}
