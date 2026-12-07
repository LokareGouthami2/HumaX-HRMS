import React, { useEffect, useState } from 'react';
import { Plus, UserPlus, Calendar, Sparkles, Kanban, List } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { StatusBadge, Modal, FormInput, DataTable, LoadingSkeleton, ErrorState } from '../components/UI';

const STAGES = ['Applied', 'Screening', 'Shortlisted', 'Interview', 'Offer', 'Hired', 'Rejected'];

export default function RecruitmentPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [selectedJob, setSelectedJob] = useState('ALL');
  const [viewMode, setViewMode] = useState('kanban');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedApp, setSelectedApp] = useState(null);
  const [aiSummary, setAiSummary] = useState('');
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [candModalOpen, setCandModalOpen] = useState(false);
  const [interviewModal, setInterviewModal] = useState(null);

  const [jobForm, setJobForm] = useState({ title: '', departmentId: '', vacancies: 1, experienceRange: '1-3 years', salaryRange: 'INR 5-8 LPA', skills: 'Python, SQL', description: '' });
  const [candForm, setCandForm] = useState({ jobOpeningId: '', fullName: '', email: '', education: 'B.Tech CSE', experienceYears: 1.5, skills: 'Python, SQL', expectedSalary: 45000, resumeSummary: '' });
  const [intForm, setIntForm] = useState({ interviewerId: '', scheduledAt: '2026-12-10T11:00', mode: 'Video Call', roundName: 'Technical Round' });

  const canEdit = ['SUPER_ADMIN', 'HR_MANAGER'].includes(user?.role);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/recruitment');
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

  const handleStageChange = async (appId, newStage) => {
    try {
      await api.patch(`/recruitment/applications/${appId}/stage`, { stage: newStage });
      showToast(`Moved candidate to ${newStage}`, 'success');
      loadData();
      if (selectedApp?.id === appId) setSelectedApp((p) => ({ ...p, stage: newStage }));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleConvert = async (appId) => {
    try {
      const res = await api.post(`/recruitment/applications/${appId}/convert`, {});
      showToast(res.message, 'success');
      setSelectedApp(null);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleGetSummary = async (appId) => {
    try {
      const res = await api.post(`/recruitment/applications/${appId}/summary`, {});
      setAiSummary(res.summary);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    try {
      await api.post('/recruitment/jobs', {
        ...jobForm,
        departmentId: Number(jobForm.departmentId),
        skills: jobForm.skills.split(',').map((s) => s.trim()).filter(Boolean)
      });
      showToast('Job opening created.', 'success');
      setJobModalOpen(false);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateCand = async (e) => {
    e.preventDefault();
    try {
      await api.post('/recruitment/candidates', {
        ...candForm,
        jobOpeningId: Number(candForm.jobOpeningId),
        skills: candForm.skills.split(',').map((s) => s.trim()).filter(Boolean)
      });
      showToast('Candidate added with rule-based skill match.', 'success');
      setCandModalOpen(false);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleScheduleInterview = async (e) => {
    e.preventDefault();
    try {
      await api.post('/recruitment/interviews', {
        applicationId: interviewModal.id,
        ...intForm
      });
      showToast('Interview scheduled.', 'success');
      setInterviewModal(null);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading && !data) return <LoadingSkeleton count={4} />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const apps = (data?.applications || []).filter((a) => selectedJob === 'ALL' || String(a.jobOpeningId) === selectedJob);

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>Recruitment & ATS</h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Rule-Based Skill Matching • Human-Reviewed Hiring Pipeline • Candidate-to-Employee Conversion
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => setViewMode(viewMode === 'kanban' ? 'table' : 'kanban')}>
            {viewMode === 'kanban' ? <><List size={15} /> Directory View</> : <><Kanban size={15} /> Kanban Pipeline</>}
          </button>
          {canEdit && (
            <>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setCandForm({ ...candForm, jobOpeningId: data.jobs[0]?.id || '' });
                  setCandModalOpen(true);
                }}
              >
                <Plus size={15} /> Add Candidate
              </button>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setJobForm({ ...jobForm, departmentId: data.departments[1]?.id || data.departments[0]?.id || '' });
                  setJobModalOpen(true);
                }}
              >
                <Plus size={15} /> New Job Opening
              </button>
            </>
          )}
        </div>
      </div>

      {/* Active Jobs Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 14, marginBottom: 20 }}>
        {data?.jobs?.map((j) => (
          <div
            key={j.id}
            className="card"
            onClick={() => setSelectedJob(selectedJob === String(j.id) ? 'ALL' : String(j.id))}
            style={{
              padding: 16,
              cursor: 'pointer',
              borderColor: selectedJob === String(j.id) ? 'var(--accent-primary)' : 'var(--border)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span className="badge badge-accent">{j.jobCode}</span>
              <StatusBadge status={j.status} />
            </div>
            <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{j.title}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              {j.department?.name} • {j.vacancies} vac. • {j._count?.applications || 0} applicants
            </div>
          </div>
        ))}
      </div>

      {/* Kanban or Table View */}
      {viewMode === 'kanban' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          {STAGES.map((stage) => {
            const stageApps = apps.filter((a) => a.stage === stage);
            return (
              <div key={stage} className="card" style={{ padding: 14, minHeight: 320 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <strong style={{ fontSize: '0.86rem' }}>{stage}</strong>
                  <span className="badge badge-neutral">{stageApps.length}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {stageApps.map((a) => (
                    <div
                      key={a.id}
                      onClick={() => { setSelectedApp(a); setAiSummary(''); }}
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        border: '1px solid var(--border)',
                        background: 'var(--bg-main)',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{a.candidate.fullName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>{a.jobOpening.title}</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                        <span className="badge badge-info" title="Rule-based skill match">Match: {a.matchScore}%</span>
                        <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>{a.candidate.experienceYears}y</span>
                      </div>
                      {a.convertedEmployeeId && <div className="badge badge-success" style={{ marginTop: 6 }}>Converted</div>}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card">
          <DataTable
            columns={[
              { key: 'cand', label: 'Candidate', render: (r) => `${r.candidate.fullName} (${r.candidate.candidateCode})` },
              { key: 'job', label: 'Role', render: (r) => r.jobOpening.title },
              { key: 'exp', label: 'Exp', render: (r) => `${r.candidate.experienceYears} yrs` },
              { key: 'match', label: 'Rule-Based Match', render: (r) => <span className="badge badge-info">{r.matchScore}%</span> },
              { key: 'stage', label: 'Stage', render: (r) => <StatusBadge status={r.stage} /> },
              {
                key: 'act',
                label: 'Inspect',
                render: (r) => (
                  <button className="btn btn-secondary btn-sm" onClick={() => { setSelectedApp(r); setAiSummary(''); }}>
                    Open
                  </button>
                )
              }
            ]}
            rows={apps}
          />
        </div>
      )}

      {/* Candidate Profile & Actions Modal */}
      <Modal open={Boolean(selectedApp)} onClose={() => setSelectedApp(null)} title={selectedApp ? `${selectedApp.candidate.fullName} — ${selectedApp.jobOpening.title}` : ''}>
        {selectedApp && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
              <StatusBadge status={selectedApp.stage} />
              <span className="badge badge-info">Rule-Based Skill Match: {selectedApp.matchScore}%</span>
            </div>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{selectedApp.candidate.resumeSummary}</p>
            <div className="grid-2" style={{ fontSize: '0.84rem' }}>
              <div><strong>Education:</strong> {selectedApp.candidate.education}</div>
              <div><strong>Experience:</strong> {selectedApp.candidate.experienceYears} years</div>
              <div><strong>Expected Salary:</strong> INR {selectedApp.candidate.expectedSalary.toLocaleString('en-IN')}</div>
              <div><strong>Skills:</strong> {JSON.parse(selectedApp.candidate.skills || '[]').join(', ')}</div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
              <button className="btn btn-secondary btn-sm" onClick={() => handleGetSummary(selectedApp.id)}>
                <Sparkles size={14} /> Generate Reviewer Brief
              </button>
              {canEdit && (
                <>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setIntForm({ ...intForm, interviewerId: data.interviewers[0]?.id || '' });
                      setInterviewModal(selectedApp);
                    }}
                  >
                    <Calendar size={14} /> Schedule Interview
                  </button>
                  {['Offer', 'Hired'].includes(selectedApp.stage) && !selectedApp.convertedEmployeeId && (
                    <button className="btn btn-success btn-sm" onClick={() => handleConvert(selectedApp.id)}>
                      <UserPlus size={14} /> Convert to Employee
                    </button>
                  )}
                </>
              )}
            </div>

            {aiSummary && (
              <div style={{ marginTop: 14, padding: 12, borderRadius: 10, background: 'var(--bg-main)', border: '1px solid var(--border)', fontSize: '0.82rem', whiteSpace: 'pre-wrap' }}>
                {aiSummary}
              </div>
            )}

            {canEdit && (
              <div style={{ marginTop: 18 }}>
                <label className="form-label">Update Recruitment Stage (Human Review Required)</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                  {STAGES.map((st) => (
                    <button
                      key={st}
                      className={`btn btn-sm ${selectedApp.stage === st ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => handleStageChange(selectedApp.id, st)}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* New Job Modal */}
      <Modal open={jobModalOpen} onClose={() => setJobModalOpen(false)} title="Create Job Opening">
        <form onSubmit={handleCreateJob}>
          <FormInput label="Job Title" value={jobForm.title} onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })} required />
          <div className="grid-2" style={{ marginBottom: 0 }}>
            <FormInput label="Department">
              <select className="select" value={jobForm.departmentId} onChange={(e) => setJobForm({ ...jobForm, departmentId: e.target.value })}>
                {data?.departments?.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </FormInput>
            <FormInput label="Vacancies" type="number" value={jobForm.vacancies} onChange={(e) => setJobForm({ ...jobForm, vacancies: e.target.value })} required />
          </div>
          <div className="grid-2" style={{ marginBottom: 0 }}>
            <FormInput label="Experience Range" value={jobForm.experienceRange} onChange={(e) => setJobForm({ ...jobForm, experienceRange: e.target.value })} required />
            <FormInput label="Salary Range" value={jobForm.salaryRange} onChange={(e) => setJobForm({ ...jobForm, salaryRange: e.target.value })} required />
          </div>
          <FormInput label="Required Skills (comma separated)" value={jobForm.skills} onChange={(e) => setJobForm({ ...jobForm, skills: e.target.value })} required />
          <FormInput label="Description">
            <textarea className="textarea" rows={3} value={jobForm.description} onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })} required />
          </FormInput>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setJobModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Create Opening</button>
          </div>
        </form>
      </Modal>

      {/* Add Candidate Modal */}
      <Modal open={candModalOpen} onClose={() => setCandModalOpen(false)} title="Add Fictional Candidate">
        <form onSubmit={handleCreateCand}>
          <FormInput label="Job Opening">
            <select className="select" value={candForm.jobOpeningId} onChange={(e) => setCandForm({ ...candForm, jobOpeningId: e.target.value })}>
              {data?.jobs?.map((j) => <option key={j.id} value={j.id}>{j.jobCode} — {j.title}</option>)}
            </select>
          </FormInput>
          <div className="grid-2" style={{ marginBottom: 0 }}>
            <FormInput label="Full Name" value={candForm.fullName} onChange={(e) => setCandForm({ ...candForm, fullName: e.target.value })} required />
            <FormInput label="Fictional Email" type="email" value={candForm.email} onChange={(e) => setCandForm({ ...candForm, email: e.target.value })} required />
          </div>
          <div className="grid-2" style={{ marginBottom: 0 }}>
            <FormInput label="Education" value={candForm.education} onChange={(e) => setCandForm({ ...candForm, education: e.target.value })} required />
            <FormInput label="Experience (Years)" type="number" step="0.1" value={candForm.experienceYears} onChange={(e) => setCandForm({ ...candForm, experienceYears: e.target.value })} required />
          </div>
          <div className="grid-2" style={{ marginBottom: 0 }}>
            <FormInput label="Skills (comma separated)" value={candForm.skills} onChange={(e) => setCandForm({ ...candForm, skills: e.target.value })} required />
            <FormInput label="Expected Monthly Salary (INR)" type="number" value={candForm.expectedSalary} onChange={(e) => setCandForm({ ...candForm, expectedSalary: e.target.value })} required />
          </div>
          <FormInput label="Resume Summary">
            <textarea className="textarea" rows={2} value={candForm.resumeSummary} onChange={(e) => setCandForm({ ...candForm, resumeSummary: e.target.value })} required />
          </FormInput>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setCandModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Add Candidate</button>
          </div>
        </form>
      </Modal>

      {/* Schedule Interview Modal */}
      <Modal open={Boolean(interviewModal)} onClose={() => setInterviewModal(null)} title="Schedule Interview" maxWidth={460}>
        <form onSubmit={handleScheduleInterview}>
          <FormInput label="Interviewer">
            <select className="select" value={intForm.interviewerId} onChange={(e) => setIntForm({ ...intForm, interviewerId: e.target.value })}>
              {data?.interviewers?.map((iv) => <option key={iv.id} value={iv.id}>{iv.fullName} ({iv.designation})</option>)}
            </select>
          </FormInput>
          <FormInput label="Date & Time" type="datetime-local" value={intForm.scheduledAt} onChange={(e) => setIntForm({ ...intForm, scheduledAt: e.target.value })} required />
          <FormInput label="Round Name" value={intForm.roundName} onChange={(e) => setIntForm({ ...intForm, roundName: e.target.value })} required />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setInterviewModal(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Schedule</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
