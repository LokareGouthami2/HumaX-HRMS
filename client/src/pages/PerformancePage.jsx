import React, { useEffect, useState } from 'react';
import { Plus, Award } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { StatusBadge, Modal, FormInput, LoadingSkeleton, ErrorState } from '../components/UI';

export default function PerformancePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [goalModal, setGoalModal] = useState(false);
  const [editGoal, setEditGoal] = useState(null);
  const [reviewModal, setReviewModal] = useState(false);

  const [goalForm, setGoalForm] = useState({ employeeId: '', title: '', description: '', category: 'Delivery', targetDate: '2026-12-31' });
  const [updateForm, setUpdateForm] = useState({ progressPercent: 0, selfAssessment: '', managerFeedback: '' });
  const [reviewForm, setReviewForm] = useState({ employeeId: '', quarter: 'Q4', year: 2026, rating: 4.5, strengths: '', improvements: '', trainingRecommendations: '' });

  const canManage = ['SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER'].includes(user?.role);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/performance');
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    try {
      await api.post('/performance/goals', goalForm);
      showToast('Goal assigned.', 'success');
      setGoalModal(false);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleUpdateGoal = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/performance/goals/${editGoal.id}`, updateForm);
      showToast('Goal progress updated.', 'success');
      setEditGoal(null);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateReview = async (e) => {
    e.preventDefault();
    try {
      await api.post('/performance/reviews', reviewForm);
      showToast('Quarterly review saved.', 'success');
      setReviewModal(false);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading && !data) return <LoadingSkeleton count={4} />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>Performance & Goals</h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Human-reviewed OKRs, self-assessments, and quarterly performance feedback
          </div>
        </div>
        {canManage && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setGoalForm({ ...goalForm, employeeId: data.teamMembers[0]?.id || '' });
                setGoalModal(true);
              }}
            >
              <Plus size={14} /> Assign Goal
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setReviewForm({ ...reviewForm, employeeId: data.teamMembers[0]?.id || '' });
                setReviewModal(true);
              }}
            >
              <Award size={14} /> Add Review
            </button>
          </div>
        )}
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 14 }}>Employee Goals ({data?.goals?.length || 0})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {data?.goals?.map((g) => (
              <div key={g.id} style={{ padding: 14, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg-main)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong>{g.title}</strong>
                  <StatusBadge status={g.status} />
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  {g.employee?.fullName} • {g.category} • Due: {g.targetDate}
                </div>
                <p style={{ fontSize: '0.82rem', margin: '8px 0' }}>{g.description}</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ flex: 1, height: 7, background: 'var(--bg-elevated)', borderRadius: 99 }}>
                    <div style={{ width: `${g.progressPercent}%`, height: '100%', background: 'var(--accent-primary)', borderRadius: 99 }} />
                  </div>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>{g.progressPercent}%</span>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setEditGoal(g);
                      setUpdateForm({ progressPercent: g.progressPercent, selfAssessment: g.selfAssessment || '', managerFeedback: g.managerFeedback || '' });
                    }}
                  >
                    Update
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 14 }}>Quarterly Performance Reviews ({data?.reviews?.length || 0})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {data?.reviews?.map((r) => (
              <div key={r.id} style={{ padding: 14, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg-main)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{r.employee?.fullName} ({r.quarter} {r.year})</strong>
                  <span className="badge badge-accent">Rating: {r.rating}/5</span>
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  Reviewed by {r.reviewer?.fullName}
                </div>
                <div style={{ fontSize: '0.82rem', marginTop: 8 }}><strong>Strengths:</strong> {r.strengths}</div>
                <div style={{ fontSize: '0.82rem', marginTop: 4 }}><strong>Growth Areas:</strong> {r.improvements}</div>
                {r.trainingRecommendations && (
                  <div style={{ fontSize: '0.78rem', color: 'var(--accent-primary)', marginTop: 6 }}>
                    Recommended Training: {r.trainingRecommendations}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal open={Boolean(editGoal)} onClose={() => setEditGoal(null)} title={`Update Goal: ${editGoal?.title}`} maxWidth={480}>
        <form onSubmit={handleUpdateGoal}>
          <FormInput label={`Progress (${updateForm.progressPercent}%)`} type="range" min="0" max="100" value={updateForm.progressPercent} onChange={(e) => setUpdateForm({ ...updateForm, progressPercent: Number(e.target.value) })} />
          <FormInput label="Self Assessment">
            <textarea className="textarea" rows={2} value={updateForm.selfAssessment} onChange={(e) => setUpdateForm({ ...updateForm, selfAssessment: e.target.value })} />
          </FormInput>
          {canManage && (
            <FormInput label="Manager Feedback">
              <textarea className="textarea" rows={2} value={updateForm.managerFeedback} onChange={(e) => setUpdateForm({ ...updateForm, managerFeedback: e.target.value })} />
            </FormInput>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setEditGoal(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save</button>
          </div>
        </form>
      </Modal>

      <Modal open={goalModal} onClose={() => setGoalModal(false)} title="Assign New Goal" maxWidth={480}>
        <form onSubmit={handleCreateGoal}>
          <FormInput label="Employee">
            <select className="select" value={goalForm.employeeId} onChange={(e) => setGoalForm({ ...goalForm, employeeId: e.target.value })}>
              {data?.teamMembers?.map((m) => <option key={m.id} value={m.id}>{m.fullName} ({m.designation})</option>)}
            </select>
          </FormInput>
          <FormInput label="Goal Title" value={goalForm.title} onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })} required />
          <FormInput label="Target Date" type="date" value={goalForm.targetDate} onChange={(e) => setGoalForm({ ...goalForm, targetDate: e.target.value })} required />
          <FormInput label="Description">
            <textarea className="textarea" rows={2} value={goalForm.description} onChange={(e) => setGoalForm({ ...goalForm, description: e.target.value })} required />
          </FormInput>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setGoalModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Assign Goal</button>
          </div>
        </form>
      </Modal>

      <Modal open={reviewModal} onClose={() => setReviewModal(false)} title="Add Quarterly Review" maxWidth={500}>
        <form onSubmit={handleCreateReview}>
          <FormInput label="Employee">
            <select className="select" value={reviewForm.employeeId} onChange={(e) => setReviewForm({ ...reviewForm, employeeId: e.target.value })}>
              {data?.teamMembers?.map((m) => <option key={m.id} value={m.id}>{m.fullName}</option>)}
            </select>
          </FormInput>
          <div className="grid-3" style={{ marginBottom: 0 }}>
            <FormInput label="Quarter">
              <select className="select" value={reviewForm.quarter} onChange={(e) => setReviewForm({ ...reviewForm, quarter: e.target.value })}>
                <option value="Q1">Q1</option><option value="Q2">Q2</option><option value="Q3">Q3</option><option value="Q4">Q4</option>
              </select>
            </FormInput>
            <FormInput label="Year" type="number" value={reviewForm.year} onChange={(e) => setReviewForm({ ...reviewForm, year: e.target.value })} />
            <FormInput label="Rating (1-5)" type="number" step="0.1" min="1" max="5" value={reviewForm.rating} onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })} />
          </div>
          <FormInput label="Strengths"><textarea className="textarea" rows={2} value={reviewForm.strengths} onChange={(e) => setReviewForm({ ...reviewForm, strengths: e.target.value })} required /></FormInput>
          <FormInput label="Areas for Improvement"><textarea className="textarea" rows={2} value={reviewForm.improvements} onChange={(e) => setReviewForm({ ...reviewForm, improvements: e.target.value })} required /></FormInput>
          <FormInput label="Training Recommendation" value={reviewForm.trainingRecommendations} onChange={(e) => setReviewForm({ ...reviewForm, trainingRecommendations: e.target.value })} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setReviewModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Submit Review</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
