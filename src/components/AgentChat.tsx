import React, { useState, useRef, useEffect } from 'react'
import { AGENT_COLORS } from '../App'

interface Props {
  onComplete: (experimentId: string) => void
}

interface StreamUpdate {
  stage: string
  agent: string
  model: string
  token: string
  done: boolean
}

interface LiveMessage {
  stage: string
  agent: string
  model: string
  content: string
  done: boolean
}

const TASK_PRESETS = [
  { label: 'Literature Review', task: 'Generate a comprehensive literature review on transformer attention mechanisms and their evolution from 2017 to present.' },
  { label: 'Code + Debugging', task: 'Write a Python implementation of a binary search tree with insert, delete, search, and in-order traversal. Include docstrings and error handling.' },
  { label: 'Research Hypothesis', task: 'Generate three novel research hypotheses about the relationship between sleep quality and cognitive performance in graduate students.' },
  { label: 'Abstract Rewriting', task: 'Improve this abstract: "We studied how AI affects jobs. We found that AI replaces some jobs but creates others. The results show mixed effects on employment rates across sectors."' },
]

const ROLE_EMOJI: Record<string, string> = {
  planner: '📐', researcher: '🔬', writer: '✍️', critic: '🔎', validator: '✅'
}

export default function AgentChat({ onComplete }: Props) {
  const [task, setTask] = useState('')
  const [taskType, setTaskType] = useState('general')
  const [runBaseline, setRunBaseline] = useState(true)
  const [isRunning, setIsRunning] = useState(false)
  const [messages, setMessages] = useState<LiveMessage[]>([])
  const [currentStage, setCurrentStage] = useState<string | null>(null)
  const [expId, setExpId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const esRef = useRef<EventSource | null>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function startExperiment() {
    if (!task.trim()) return
    setIsRunning(true)
    setMessages([])
    setCurrentStage(null)
    setError(null)

    try {
      // 1. Create experiment
      const res = await fetch('/api/experiments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task: task.trim(), task_type: taskType, run_baseline: runBaseline }),
      })
      const { experiment_id } = await res.json()
      setExpId(experiment_id)

      // 2. Connect to SSE stream
      const url = `/api/experiments/${experiment_id}/stream?task=${encodeURIComponent(task.trim())}`
      const es = new EventSource(url)
      esRef.current = es

      es.onmessage = (event) => {
        const update: StreamUpdate & { done?: boolean } = JSON.parse(event.data)

        if (update.done === true && !update.stage) {
          // Final "all done" signal
          es.close()
          setIsRunning(false)
          setCurrentStage(null)
          onComplete(experiment_id)
          return
        }

        if (!update.stage) return

        if (update.token === '' && !update.done) {
          // New stage starting
          setCurrentStage(update.stage)
          setMessages(prev => [...prev, {
            stage: update.stage,
            agent: update.agent,
            model: update.model,
            content: '',
            done: false,
          }])
        } else if (update.token && !update.done) {
          // Append token to last message of this stage
          setMessages(prev => {
            const next = [...prev]
            const idx = next.map(m => m.stage).lastIndexOf(update.stage)
            if (idx >= 0) {
              next[idx] = { ...next[idx], content: next[idx].content + update.token }
            }
            return next
          })
        } else if (update.done) {
          // Stage finished
          setMessages(prev => {
            const next = [...prev]
            const idx = next.map(m => m.stage).lastIndexOf(update.stage)
            if (idx >= 0) next[idx] = { ...next[idx], done: true }
            return next
          })
        }
      }

      es.onerror = () => {
        es.close()
        setIsRunning(false)
        setCurrentStage(null)
      }
    } catch (err: any) {
      setError(err.message)
      setIsRunning(false)
    }
  }

  function stop() {
    esRef.current?.close()
    setIsRunning(false)
    setCurrentStage(null)
  }

  const agentColor = (role: string) => (AGENT_COLORS as any)[role] || '#888'

  return (
    <div className="page fade-in" style={{ maxWidth: 900 }}>
      <h1 className="page-title">Run Experiment</h1>
      <p className="page-subtitle">Configure and launch a multi-agent debate — all models run locally via Ollama</p>

      {!isRunning && messages.length === 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-title">Quick Presets</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {TASK_PRESETS.map(p => (
              <button
                key={p.label}
                className="btn btn-ghost"
                style={{ fontSize: 12 }}
                onClick={() => setTask(p.task)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {!isRunning && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="form-group">
            <label>Task / Research Question</label>
            <textarea
              className="textarea"
              placeholder="Describe the task for the agent pipeline…"
              value={task}
              onChange={e => setTask(e.target.value)}
              style={{ minHeight: 100 }}
            />
          </div>

          <div className="grid-2" style={{ marginBottom: 16 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Task Type</label>
              <select
                className="input"
                value={taskType}
                onChange={e => setTaskType(e.target.value)}
              >
                <option value="general">General</option>
                <option value="review">Literature Review</option>
                <option value="code">Code Generation</option>
                <option value="hypothesis">Research Hypothesis</option>
                <option value="writing">Writing / Abstract</option>
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0, display: 'flex', alignItems: 'flex-end' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginBottom: 0 }}>
                <input
                  type="checkbox"
                  checked={runBaseline}
                  onChange={e => setRunBaseline(e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: 'var(--accent)' }}
                />
                <span>Run single-model baseline for A/B comparison</span>
              </label>
            </div>
          </div>

          <button
            className="btn btn-primary"
            onClick={startExperiment}
            disabled={!task.trim()}
            style={{ width: '100%', justifyContent: 'center', padding: '12px' }}
          >
            ▷ Start Multi-Agent Debate
          </button>
        </div>
      )}

      {error && (
        <div style={{ padding: '12px 16px', background: 'rgba(252,165,165,0.1)', border: '1px solid var(--danger)', borderRadius: 'var(--radius)', color: 'var(--danger)', marginBottom: 16 }}>
          Error: {error}. Is Ollama running? Try: <code>ollama serve</code>
        </div>
      )}

      {/* Live agent messages */}
      {messages.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {isRunning && <span className="dot dot-yellow" />}
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14 }}>
                {isRunning ? `Running: ${currentStage || '…'}` : '✓ Pipeline Complete'}
              </span>
            </div>
            {isRunning ? (
              <button className="btn btn-ghost" style={{ fontSize: 12 }} onClick={stop}>⏹ Stop</button>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-ghost" style={{ fontSize: 12 }} onClick={() => { setMessages([]); setExpId(null) }}>← New Run</button>
                {expId && <button className="btn btn-primary" style={{ fontSize: 12 }} onClick={() => onComplete(expId)}>View Full Results →</button>}
              </div>
            )}
          </div>

          {messages.map((msg, i) => (
            <div
              key={i}
              className={`card agent-${msg.stage} fade-in`}
              style={{ position: 'relative' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 20 }}>{ROLE_EMOJI[msg.stage] || '🤖'}</span>
                  <div>
                    <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: agentColor(msg.stage) }}>
                      {msg.agent}
                    </span>
                    <span className="badge badge-gray" style={{ marginLeft: 8 }}>{msg.model}</span>
                  </div>
                </div>
                {!msg.done && isRunning ? (
                  <span className="dot dot-yellow" />
                ) : msg.done ? (
                  <span style={{ color: 'var(--accent)', fontSize: 12 }}>✓ done</span>
                ) : null}
              </div>
              <div style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
                lineHeight: 1.7,
                color: 'var(--text)',
                whiteSpace: 'pre-wrap',
                maxHeight: msg.done ? '400px' : 'none',
                overflowY: msg.done ? 'auto' : 'visible',
              }}>
                {msg.content || <span style={{ color: 'var(--text2)' }}>Generating…</span>}
                {!msg.done && isRunning && (
                  <span style={{
                    display: 'inline-block',
                    width: 8, height: 14,
                    background: agentColor(msg.stage),
                    marginLeft: 2,
                    animation: 'pulse 0.8s infinite',
                    verticalAlign: 'text-bottom',
                    borderRadius: 1,
                  }} />
                )}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      )}
    </div>
  )
}
