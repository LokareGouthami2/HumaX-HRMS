import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { StatusBadge, DataTable, LoadingSkeleton, ErrorState } from '../components/UI';

export default function CalendarPage() {
  const [events, setEvents] = useState([]);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/operations/calendar')
      .then((d) => setEvents(d.events || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSkeleton count={3} />;
  if (error) return <ErrorState message={error} />;

  const filtered = events.filter((e) => typeFilter === 'ALL' || e.type === typeFilter);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>Company Calendar</h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Holidays, interviews, approved leave, birthdays, and anniversaries</div>
        </div>
        <select className="select" style={{ width: 'auto' }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="ALL">All Event Types</option>
          <option value="Holiday">Holidays</option>
          <option value="Interview">Interviews</option>
          <option value="Leave">Approved Leave</option>
          <option value="Birthday">Birthdays</option>
          <option value="Anniversary">Work Anniversaries</option>
        </select>
      </div>

      <div className="card">
        <DataTable
          columns={[
            { key: 'date', label: 'Date' },
            { key: 'type', label: 'Category', render: (r) => <StatusBadge status={r.type} /> },
            { key: 'title', label: 'Event' },
            { key: 'details', label: 'Details' }
          ]}
          rows={filtered}
        />
      </div>
    </div>
  );
}
