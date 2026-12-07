import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { api } from '../services/api';
import { EmployeeAvatar, StatusBadge, LoadingSkeleton, ErrorState } from '../components/UI';

function OrgNode({ node, childrenMap, level = 0 }) {
  const [expanded, setExpanded] = useState(level < 2);
  const navigate = useNavigate();
  const kids = childrenMap.get(node.id) || [];

  return (
    <div style={{ marginLeft: level > 0 ? 28 : 0, marginTop: 10 }}>
      <div
        className="card"
        style={{
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          borderLeft: `4px solid ${node.avatarColor || 'var(--accent-primary)'}`
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {kids.length > 0 ? (
            <button className="btn btn-ghost btn-sm" style={{ padding: 4 }} onClick={() => setExpanded((v) => !v)}>
              {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
          ) : (
            <span style={{ width: 24 }} />
          )}
          <EmployeeAvatar initials={node.avatarInitials} color={node.avatarColor} size={36} />
          <div style={{ cursor: 'pointer' }} onClick={() => navigate(`/employees/${node.id}`)}>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
              {node.fullName} <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>({node.employeeCode})</span>
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {node.designation} • {node.department?.name}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {kids.length > 0 && <span className="badge badge-accent">{kids.length} direct</span>}
          <StatusBadge status={node.workMode} />
        </div>
      </div>

      {expanded && kids.length > 0 && (
        <div style={{ borderLeft: '1px dashed var(--border)', marginLeft: 14, paddingLeft: 4 }}>
          {kids.map((child) => (
            <OrgNode key={child.id} node={child} childrenMap={childrenMap} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function OrgChartPage() {
  const [nodes, setNodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/employees/org-chart')
      .then((d) => setNodes(d.nodes || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSkeleton count={4} />;
  if (error) return <ErrorState message={error} />;

  const childrenMap = new Map();
  const roots = [];
  for (const n of nodes) {
    if (!n.managerId) {
      roots.push(n);
    } else {
      if (!childrenMap.has(n.managerId)) childrenMap.set(n.managerId, []);
      childrenMap.get(n.managerId).push(n);
    }
  }

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>Interactive Organizational Chart</h1>
        <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
          Nexora Digital Technologies reporting hierarchy ({nodes.length} active employees across 6 departments)
        </div>
      </div>
      {roots.map((r) => (
        <OrgNode key={r.id} node={r} childrenMap={childrenMap} />
      ))}
    </div>
  );
}
