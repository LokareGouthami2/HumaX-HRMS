import React, { useState } from 'react';
import { Bot, Send, Sparkles, Database } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const SUGGESTED_QUESTIONS = [
  'How many employees work here?',
  'How many employees are present today?',
  'Which department has the most employees?',
  'How many leave requests are pending?',
  'What is the monthly payroll expenditure?',
  'How many job openings are active?',
  'How many candidates are awaiting interviews?',
  'What is my remaining leave balance?',
  'Show my team\'s attendance summary.'
];

export default function CopilotPage() {
  const { user } = useAuth();
  const [question, setQuestion] = useState('');
  const [useGemini, setUseGemini] = useState(false);
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      mode: 'Rule-Based Smart Analytics Mode',
      databaseFacts: `Hello ${user?.employee?.firstName || 'there'}! I am HumaX Copilot. Ask me about Nexora headcount, today's attendance, leave balances, pending approvals, payroll, or recruitment—filtered strictly by your ${user?.role} permissions.`,
      aiAdvice: null
    }
  ]);

  const askQuestion = async (qText) => {
    const text = (qText || question).trim();
    if (!text) return;
    setMessages((prev) => [...prev, { sender: 'user', text }]);
    setQuestion('');
    setLoading(true);
    try {
      const res = await api.post('/copilot/ask', { question: text, useGemini });
      setMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          mode: res.mode,
          databaseFacts: res.databaseFacts,
          aiAdvice: res.aiAdvice,
          metricsUsed: res.metricsUsed
        }
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { sender: 'bot', mode: 'Error', databaseFacts: err.message, aiAdvice: null }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>HumaX Copilot</h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Smart Analytics Assistant — Rule-Based Mode by default (optional Gemini API commentary when configured on backend)
          </div>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', cursor: 'pointer' }} className="card">
          <input type="checkbox" checked={useGemini} onChange={(e) => setUseGemini(e.target.checked)} />
          <Sparkles size={15} color="var(--accent-primary)" />
          <span>Include Optional Gemini Advice (if key configured)</span>
        </label>
      </div>

      <div className="grid-2" style={{ gridTemplateColumns: '1fr 320px' }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', height: 540 }}>
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14, paddingRight: 6 }}>
            {messages.map((m, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '85%',
                  padding: '12px 16px',
                  borderRadius: 14,
                  background: m.sender === 'user' ? 'var(--accent-primary)' : 'var(--bg-main)',
                  color: m.sender === 'user' ? '#fff' : 'var(--text-primary)',
                  border: m.sender === 'user' ? 'none' : '1px solid var(--border)'
                }}
              >
                {m.sender === 'user' ? (
                  <div>{m.text}</div>
                ) : (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-primary)', marginBottom: 6 }}>
                      <Bot size={14} /> {m.mode}
                    </div>
                    <div style={{ fontSize: '0.88rem', lineHeight: 1.5 }}>
                      <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Database size={13} /> Database Facts:
                      </strong>{' '}
                      {m.databaseFacts}
                    </div>
                    {m.aiAdvice && (
                      <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px solid var(--border)', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                        <strong>AI Commentary:</strong> {m.aiAdvice}
                      </div>
                    )}
                    {m.metricsUsed && (
                      <div style={{ marginTop: 8, fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                        Sources: {m.metricsUsed.join(', ')}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
            {loading && <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Querying authorized records...</div>}
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); askQuestion(); }}
            style={{ display: 'flex', gap: 10, borderTop: '1px solid var(--border)', paddingTop: 14, marginTop: 14 }}
          >
            <input
              className="input"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask HumaX Copilot an HR or workforce question..."
            />
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <Send size={16} /> Ask
            </button>
          </form>
        </div>

        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 12 }}>Suggested Questions</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {SUGGESTED_QUESTIONS.map((sq) => (
              <button
                key={sq}
                className="btn btn-secondary btn-sm"
                style={{ justifyContent: 'flex-start', textAlign: 'left', whiteSpace: 'normal', height: 'auto', padding: '9px 12px' }}
                onClick={() => askQuestion(sq)}
              >
                {sq}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
