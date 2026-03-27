import React, { useState, useEffect } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, Radar, Cell,
} from 'recharts'
import type { Experiment, AgentMessage } from '../App'
import { AGENT_COLORS } from '../App'

interface Props {
  experimentId: string | null
}

const ROLE_EMOJI: Record<string, string> = {
  planner: '📐', researcher: '🔬', writer: '✍️', critic: '🔎', validator: '✅'
}

export default function Visualization({ experimentId }: Props) {
  const [experiments, setExperiments] = useState<Experiment[]>([])
  const [selected, setSelected] = useState<Experiment | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchExperiments() }, [])
  useEffect(() => {
    if (experimentId) fetchExperiment(experimentId)
  }, [experimentId])

  async function fetchExperiments() {
    try {
      const res = await fetch('/api/experiments')
      const data = await res.json()
      setExperiments(data)
      if (!experimentId && data.length > 0) fetchExperiment(data[0].id)
    } finally {
      setLoading(false)
    }
  }

  async function fetchExperiment(id: string) {
    const res = await fetch(`/api/experiments/${id}`)
    setSelected(await res.json())
  }

  const latencyData = selected?.messages?.map(m => ({
    name: m.agent_name,
    latency: m.latency_ms,
    tokens: m.tokens_used,
    role: m.role,
  })) || []

  const agentColor = (role: string) => (AGENT_COLORS as any)[role] || '#888'

  return (
    <div className="page fade-in">
      <h1 className="page-title">Experiment Visualizer</h1>
      <p className="page-subtitle">Analyze agent performance, latency breakdown, and token usage</p>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Experiment list */}
        <div className="card">
          <div className="card-title">Experiments ({experiments.length})</div>
          {loading ? (
            <p style={{ color: 'var(--text2)' }}>Loading…</p>
          ) : experiments.length === 0 ? (
            <p style={{ color: 'var(--text2)', fontSize: 13 }}>No experiments yet. Run one from the "Run Experiment" tab.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 400, overflowY: 'auto' }}>
              {experiments.map(e => (
                <div
                  key={e.id}
                  onClick={() => fetchExperiment(e.id)}
                  style={{
                    padding: '10px 14px',
                    background: selected?.id === e.id ? 'var(--bg3)' : 'transparent',
                    borderRadius: 'var(--radius)',
                    cursor: 'pointer',
                    border: `1px solid ${selected?.id === e.id ? 'var(--accent)' : 'var(--border)'}`,
                    transition: 'all 150ms',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <code style={{ fontSize: 11, color: 'var(--accent)' }}>#{e.id}</code>
                    <span className={`badge ${e.status === 'completed' ? 'badge-green' : e.status === 'error' ? 'badge-red' : 'badge-yellow'}`}>{e.status}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.task}</div>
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

        {/* Charts */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {selected ? (
            <>
              {/* Latency breakdown */}
              <div className="card">
                <div className="card-title">Latency Breakdown (ms)</div>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={latencyData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text2)', fontFamily: 'Space Mono' }} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--text2)', fontFamily: 'Space Mono' }} />
                    <Tooltip
                      contentStyle={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 6, fontSize: 12, fontFamily: 'Space Mono' }}
                      labelStyle={{ color: 'var(--text)' }}
                      formatter={(v: any) => [`${v}ms`, 'Latency']}
                    />
                    <Bar dataKey="latency" radius={[4, 4, 0, 0]}>
                      {latencyData.map((entry, i) => (
                        <Cell key={i} fill={agentColor(entry.role)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Token usage */}
              <div className="card">
                <div className="card-title">Token Usage per Agent</div>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={latencyData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text2)', fontFamily: 'Space Mono' }} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--text2)', fontFamily: 'Space Mono' }} />
                    <Tooltip
                      contentStyle={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 6, fontSize: 12, fontFamily: 'Space Mono' }}
                      formatter={(v: any) => [v, 'Tokens']}
                    />
                    <Bar dataKey="tokens" radius={[4, 4, 0, 0]}>
                      {latencyData.map((entry, i) => (
                        <Cell key={i} fill={agentColor(entry.role)} fillOpacity={0.7} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          ) : (
            <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text2)' }}>
              Select an experiment to view charts
            </div>
          )}
        </div>
      </div>

      {/* Agent messages detail */}
      {selected?.messages && selected.messages.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <div className="card-title" style={{ marginBottom: 12 }}>Agent Conversation Trace — #{selected.id}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text2)', marginBottom: 16, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            Task: {selected.task}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {selected.messages.map((msg, i) => (
              <div key={i} className={`card agent-${msg.role}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 18 }}>{ROLE_EMOJI[msg.role] || '🤖'}</span>
                    <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: agentColor(msg.role) }}>
                      {msg.agent_name}
                    </span>
                    <span className="badge badge-gray">{msg.model}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 12, fontSize: 11, color: 'var(--text2)' }}>
                    <span>{msg.latency_ms}ms</span>
                    <span>{msg.tokens_used} tokens</span>
                    <span>T={msg.temperature}</span>
                  </div>
                </div>
                <div style={{ fontSize: 12, lineHeight: 1.7, whiteSpace: 'pre-wrap', maxHeight: 300, overflowY: 'auto', color: 'var(--text)' }}>
                  {msg.content}
                </div>
              </div>
            ))}
          </div>

          {selected.final_output && (
            <div className="card" style={{ marginTop: 16, border: '1px solid var(--accent)' }}>
              <div className="card-title" style={{ color: 'var(--accent)' }}>✅ Final Validated Output</div>
              <div style={{ fontSize: 12, lineHeight: 1.7, whiteSpace: 'pre-wrap', color: 'var(--text)' }}>
                {selected.final_output}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
