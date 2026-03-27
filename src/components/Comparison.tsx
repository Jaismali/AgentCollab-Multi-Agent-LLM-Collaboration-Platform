import React, { useState, useEffect } from 'react'
import type { Experiment } from '../App'

export default function Comparison() {
  const [experiments, setExperiments] = useState<Experiment[]>([])
  const [leftId, setLeftId] = useState<string>('')
  const [rightId, setRightId] = useState<string>('')
  const [leftExp, setLeftExp] = useState<Experiment | null>(null)
  const [rightExp, setRightExp] = useState<Experiment | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/experiments')
      .then(r => r.json())
      .then(data => {
        setExperiments(data.filter((e: Experiment) => e.status === 'completed'))
        if (data.length >= 1) setLeftId(data[0].id)
        if (data.length >= 2) setRightId(data[1].id)
      })
      .finally(() => setLoading(false))
  }, [])

  async function loadExp(id: string, side: 'left' | 'right') {
    if (!id) return
    const res = await fetch(`/api/experiments/${id}`)
    const data = await res.json()
    side === 'left' ? setLeftExp(data) : setRightExp(data)
  }

  useEffect(() => { if (leftId) loadExp(leftId, 'left') }, [leftId])
  useEffect(() => { if (rightId) loadExp(rightId, 'right') }, [rightId])

  function wordCount(text: string | null) {
    return text ? text.split(/\s+/).filter(Boolean).length : 0
  }

  return (
    <div className="page fade-in">
      <h1 className="page-title">Compare Outputs</h1>
      <p className="page-subtitle">
        Side-by-side comparison — multi-agent pipeline vs. single-model baseline, or any two experiments
      </p>

      {loading ? (
        <p style={{ color: 'var(--text2)' }}>Loading experiments…</p>
      ) : experiments.length < 1 ? (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <p style={{ color: 'var(--text2)' }}>No completed experiments yet. Run some first!</p>
        </div>
      ) : (
        <>
          {/* Selectors */}
          <div className="grid-2" style={{ marginBottom: 20 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Left Experiment</label>
              <select className="input" value={leftId} onChange={e => setLeftId(e.target.value)}>
                <option value="">Select…</option>
                {experiments.map(e => (
                  <option key={e.id} value={e.id}>#{e.id} — {e.task.slice(0, 60)}…</option>
                ))}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Right Experiment</label>
              <select className="input" value={rightId} onChange={e => setRightId(e.target.value)}>
                <option value="">Select…</option>
                {experiments.map(e => (
                  <option key={e.id} value={e.id}>#{e.id} — {e.task.slice(0, 60)}…</option>
                ))}
              </select>
            </div>
          </div>

          {/* Stats comparison */}
          {(leftExp || rightExp) && (
            <div className="card" style={{ marginBottom: 20 }}>
              <div className="card-title">Quick Stats</div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    <th style={{ textAlign: 'left', padding: '6px 0', color: 'var(--text2)', fontFamily: 'var(--font-display)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Metric</th>
                    <th style={{ textAlign: 'center', padding: '6px 16px', color: '#6EE7B7' }}>Left #{leftExp?.id || '—'}</th>
                    <th style={{ textAlign: 'center', padding: '6px 0', color: '#93C5FD' }}>Right #{rightExp?.id || '—'}</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: 'Status', l: leftExp?.status, r: rightExp?.status },
                    { label: 'Task Type', l: leftExp?.task_type, r: rightExp?.task_type },
                    { label: 'Total Latency', l: leftExp?.total_latency_ms ? `${(leftExp.total_latency_ms/1000).toFixed(1)}s` : '—', r: rightExp?.total_latency_ms ? `${(rightExp.total_latency_ms/1000).toFixed(1)}s` : '—' },
                    { label: 'Total Tokens', l: leftExp?.total_tokens ?? '—', r: rightExp?.total_tokens ?? '—' },
                    { label: 'Agent Steps', l: leftExp?.messages?.length ?? '—', r: rightExp?.messages?.length ?? '—' },
                    { label: 'Output Words (Multi-agent)', l: wordCount(leftExp?.final_output ?? null), r: wordCount(rightExp?.final_output ?? null) },
                    { label: 'Output Words (Baseline)', l: wordCount(leftExp?.baseline_output ?? null), r: wordCount(rightExp?.baseline_output ?? null) },
                  ].map(row => (
                    <tr key={row.label} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '8px 0', color: 'var(--text2)' }}>{row.label}</td>
                      <td style={{ textAlign: 'center', padding: '8px 16px', color: 'var(--text)' }}>{String(row.l ?? '—')}</td>
                      <td style={{ textAlign: 'center', padding: '8px 0', color: 'var(--text)' }}>{String(row.r ?? '—')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Side-by-side output comparison */}
          <div className="grid-2" style={{ alignItems: 'start' }}>
            {/* Left */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {leftExp ? (
                <>
                  <div style={{ fontSize: 11, fontFamily: 'var(--font-display)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#6EE7B7' }}>
                    LEFT · #{leftExp.id}
                  </div>
                  <div className="card" style={{ borderColor: '#6EE7B788' }}>
                    <div className="card-title">Task</div>
                    <p style={{ fontSize: 12, lineHeight: 1.6, color: 'var(--text)' }}>{leftExp.task}</p>
                  </div>
                  {leftExp.final_output && (
                    <div className="card" style={{ borderLeft: '3px solid #6EE7B7' }}>
                      <div className="card-title">Multi-Agent Output</div>
                      <div style={{ fontSize: 12, lineHeight: 1.7, whiteSpace: 'pre-wrap', maxHeight: 500, overflowY: 'auto', color: 'var(--text)' }}>
                        {leftExp.final_output}
                      </div>
                    </div>
                  )}
                  {leftExp.baseline_output && (
                    <div className="card" style={{ borderLeft: '3px solid var(--border)' }}>
                      <div className="card-title">Single-Model Baseline</div>
                      <div style={{ fontSize: 12, lineHeight: 1.7, whiteSpace: 'pre-wrap', maxHeight: 500, overflowY: 'auto', color: 'var(--text)' }}>
                        {leftExp.baseline_output}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--text2)' }}>Select left experiment</div>
              )}
            </div>

            {/* Right */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {rightExp ? (
                <>
                  <div style={{ fontSize: 11, fontFamily: 'var(--font-display)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#93C5FD' }}>
                    RIGHT · #{rightExp.id}
                  </div>
                  <div className="card" style={{ borderColor: '#93C5FD88' }}>
                    <div className="card-title">Task</div>
                    <p style={{ fontSize: 12, lineHeight: 1.6, color: 'var(--text)' }}>{rightExp.task}</p>
                  </div>
                  {rightExp.final_output && (
                    <div className="card" style={{ borderLeft: '3px solid #93C5FD' }}>
                      <div className="card-title">Multi-Agent Output</div>
                      <div style={{ fontSize: 12, lineHeight: 1.7, whiteSpace: 'pre-wrap', maxHeight: 500, overflowY: 'auto', color: 'var(--text)' }}>
                        {rightExp.final_output}
                      </div>
                    </div>
                  )}
                  {rightExp.baseline_output && (
                    <div className="card" style={{ borderLeft: '3px solid var(--border)' }}>
                      <div className="card-title">Single-Model Baseline</div>
                      <div style={{ fontSize: 12, lineHeight: 1.7, whiteSpace: 'pre-wrap', maxHeight: 500, overflowY: 'auto', color: 'var(--text)' }}>
                        {rightExp.baseline_output}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--text2)' }}>Select right experiment</div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
