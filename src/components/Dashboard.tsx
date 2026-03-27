import React, { useState, useEffect } from 'react'
import type { Experiment } from '../App'
import { AGENT_COLORS } from '../App'

interface Props {
  onRunNew: () => void
  onViewExperiment: (id: string) => void
}

const TASK_PRESETS = [
  { label: 'Literature Review', task: 'Generate a comprehensive literature review on transformer attention mechanisms and their evolution from 2017 to present.', type: 'review' },
  { label: 'Code Generation', task: 'Write a Python implementation of a binary search tree with insert, delete, search, and in-order traversal. Include docstrings and error handling.', type: 'code' },
  { label: 'Research Hypothesis', task: 'Generate three novel research hypotheses about the relationship between sleep quality and cognitive performance in graduate students.', type: 'hypothesis' },
  { label: 'Abstract Improvement', task: 'Improve this abstract: "We studied how AI affects jobs. We found that AI replaces some jobs but creates others. The results show mixed effects."', type: 'writing' },
]

export default function Dashboard({ onRunNew, onViewExperiment }: Props) {
  const [experiments, setExperiments] = useState<Experiment[]>([])
  const [health, setHealth] = useState<{ status: string; models: string[] } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 5000)
    return () => clearInterval(interval)
  }, [])

  async function fetchData() {
    try {
      const [expRes, healthRes] = await Promise.all([
        fetch('/api/experiments'),
        fetch('/api/health'),
      ])
      setExperiments(await expRes.json())
      setHealth(await healthRes.json())
    } catch {
      // Ollama might not be running yet
    } finally {
      setLoading(false)
    }
  }

  async function exportCSV() {
    const res = await fetch('/api/export/csv')
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = 'agentcollab_data.csv'; a.click()
  }

  const completed = experiments.filter(e => e.status === 'completed')
  const totalTokens = completed.reduce((s, e) => s + (e.total_tokens || 0), 0)
  const avgLatency = completed.length
    ? Math.round(completed.reduce((s, e) => s + (e.total_latency_ms || 0), 0) / completed.length / 1000)
    : 0

  return (
    <div className="page fade-in">
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 32 }}>
        <div>
          <h1 className="page-title">Research Dashboard</h1>
          <p className="page-subtitle">Local multi-agent debate platform — zero API costs, fully reproducible</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost" onClick={exportCSV}>↓ Export CSV</button>
          <button className="btn btn-primary" onClick={onRunNew}>▷ New Experiment</button>
        </div>
      </div>

      {/* System Health */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-title">System Status</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className={`dot ${health?.status === 'ok' ? 'dot-green' : health ? 'dot-red' : 'dot-yellow'}`} />
            <span style={{ fontSize: 13 }}>
              Ollama: <strong>{health?.status === 'ok' ? 'Connected' : health?.status === 'degraded' ? 'Unavailable' : 'Checking…'}</strong>
            </span>
          </div>
          {health?.models && health.models.length > 0 && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {health.models.map(m => (
                <span key={m} className="badge badge-green">{m}</span>
              ))}
            </div>
          )}
          {health?.status === 'degraded' && (
            <span style={{ color: 'var(--danger)', fontSize: 12 }}>
              Run <code>ollama serve</code> to start Ollama
            </span>
          )}
        </div>
      </div>

      {/* Stats row */}
      <div className="grid-4" style={{ marginBottom: 20 }}>
        {[
          { label: 'Total Experiments', value: experiments.length },
          { label: 'Completed', value: completed.length },
          { label: 'Avg Latency', value: `${avgLatency}s` },
          { label: 'Total Tokens', value: totalTokens > 1000 ? `${(totalTokens/1000).toFixed(1)}k` : totalTokens },
        ].map(s => (
          <div key={s.label} className="card">
            <div className="stat-value">{loading ? '—' : s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid-2">
        {/* Quick-start presets */}
        <div className="card">
          <div className="card-title">Sample Tasks</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {TASK_PRESETS.map(p => (
              <button
                key={p.label}
                className="btn btn-ghost"
                style={{ justifyContent: 'flex-start', textAlign: 'left', padding: '10px 14px' }}
                onClick={onRunNew}
              >
                <span style={{ color: 'var(--accent)' }}>▷</span>
                <div>
                  <div style={{ color: 'var(--text)', fontWeight: 700 }}>{p.label}</div>
                  <div style={{ color: 'var(--text2)', fontSize: 11, marginTop: 2, fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 340 }}>{p.task}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Recent experiments */}
        <div className="card">
          <div className="card-title">Recent Experiments</div>
          {experiments.length === 0 ? (
            <p style={{ color: 'var(--text2)', fontSize: 13 }}>No experiments yet. Run your first one! →</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {experiments.slice(0, 6).map(e => (
                <div
                  key={e.id}
                  onClick={() => onViewExperiment(e.id)}
                  style={{
                    padding: '10px 14px',
                    background: 'var(--bg3)',
                    borderRadius: 'var(--radius)',
                    cursor: 'pointer',
                    border: '1px solid var(--border)',
                    transition: 'border-color 200ms',
                  }}
                  onMouseEnter={ev => (ev.currentTarget.style.borderColor = 'var(--accent)')}
                  onMouseLeave={ev => (ev.currentTarget.style.borderColor = 'var(--border)')}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <code style={{ fontSize: 11, color: 'var(--accent)' }}>#{e.id}</code>
                    <span className={`badge ${e.status === 'completed' ? 'badge-green' : e.status === 'error' ? 'badge-red' : 'badge-yellow'}`}>
                      {e.status}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {e.task}
                  </div>
                  {e.total_latency_ms && (
                    <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 4 }}>
                      {(e.total_latency_ms / 1000).toFixed(1)}s · {e.total_tokens} tokens
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Agent pipeline diagram */}
      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-title">Pipeline Architecture</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 0, overflowX: 'auto', padding: '8px 0' }}>
          {[
            { role: 'planner', label: 'Planner', model: 'mistral' },
            { role: 'researcher', label: 'Researcher', model: 'orca-mini' },
            { role: 'writer', label: 'Writer', model: 'mistral' },
            { role: 'critic', label: 'Critic', model: 'mixtral' },
            { role: 'validator', label: 'Validator', model: 'codellama' },
          ].map((a, i, arr) => (
            <React.Fragment key={a.role}>
              <div style={{ textAlign: 'center', minWidth: 100 }}>
                <div style={{
                  width: 60, height: 60, borderRadius: '50%',
                  background: `${(AGENT_COLORS as any)[a.role]}22`,
                  border: `2px solid ${(AGENT_COLORS as any)[a.role]}`,
                  margin: '0 auto 8px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 22,
                }}>
                  {['📐','🔬','✍️','🔎','✅'][i]}
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, fontFamily: 'var(--font-display)', color: (AGENT_COLORS as any)[a.role] }}>{a.label}</div>
                <div style={{ fontSize: 10, color: 'var(--text2)' }}>{a.model}</div>
              </div>
              {i < arr.length - 1 && (
                <div style={{ flex: 1, height: 2, background: 'var(--border)', margin: '0 4px', minWidth: 20, position: 'relative', top: -18 }}>
                  <div style={{ position: 'absolute', right: -4, top: -5, color: 'var(--text2)', fontSize: 12 }}>›</div>
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  )
}
