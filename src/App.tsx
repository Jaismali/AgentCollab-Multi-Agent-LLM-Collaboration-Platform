import React, { useState, useEffect, createContext, useContext } from 'react'
import Dashboard from './components/Dashboard'
import AgentChat from './components/AgentChat'
import Visualization from './components/Visualization'
import Comparison from './components/Comparison'

// ── Theme Context ──────────────────────────────────────────────────────────
type Theme = 'dark' | 'light'
const ThemeContext = createContext<{ theme: Theme; toggle: () => void }>({
  theme: 'dark', toggle: () => {}
})
export const useTheme = () => useContext(ThemeContext)

// ── Types shared across components ────────────────────────────────────────
export interface AgentMessage {
  id?: number
  experiment_id: string
  agent_name: string
  model: string
  role: string
  content: string
  tokens_used: number
  latency_ms: number
  temperature: number
  timestamp: number
}

export interface Experiment {
  id: string
  task: string
  task_type: string
  status: 'running' | 'completed' | 'error'
  final_output: string | null
  baseline_output: string | null
  total_latency_ms: number | null
  total_tokens: number | null
  created_at: number
  messages?: AgentMessage[]
}

type Page = 'dashboard' | 'run' | 'viz' | 'compare'

const AGENT_COLORS: Record<string, string> = {
  planner:    '#6EE7B7',
  researcher: '#93C5FD',
  writer:     '#FCD34D',
  critic:     '#FCA5A5',
  validator:  '#C4B5FD',
}
export { AGENT_COLORS }

// Global CSS injected once
const GLOBAL_CSS = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --font-display: 'Syne', sans-serif;
    --font-mono: 'Space Mono', monospace;

    /* Dark theme */
    --bg: #0A0A0F;
    --bg2: #111118;
    --bg3: #1A1A25;
    --border: #2A2A3A;
    --text: #E8E8F0;
    --text2: #8888AA;
    --accent: #6EE7B7;
    --accent2: #93C5FD;
    --danger: #FCA5A5;

    --radius: 8px;
    --transition: 200ms cubic-bezier(0.4,0,0.2,1);
  }

  [data-theme="light"] {
    --bg: #F5F5F8;
    --bg2: #FFFFFF;
    --bg3: #EBEBF0;
    --border: #D8D8E0;
    --text: #111118;
    --text2: #666680;
    --accent: #059669;
    --accent2: #2563EB;
    --danger: #DC2626;
  }

  html, body { height: 100%; }
  body {
    background: var(--bg);
    color: var(--text);
    font-family: var(--font-mono);
    font-size: 14px;
    line-height: 1.6;
    -webkit-font-smoothing: antialiased;
  }

  #root { height: 100%; display: flex; flex-direction: column; }

  /* Scrollbar */
  ::-webkit-scrollbar { width: 6px; height: 6px; }
  ::-webkit-scrollbar-track { background: var(--bg); }
  ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }
  ::-webkit-scrollbar-thumb:hover { background: var(--text2); }

  /* Layout */
  .layout { display: flex; height: 100vh; overflow: hidden; }
  .sidebar {
    width: 220px;
    flex-shrink: 0;
    background: var(--bg2);
    border-right: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    padding: 0;
  }
  .main { flex: 1; overflow-y: auto; background: var(--bg); }

  /* Sidebar branding */
  .sidebar-brand {
    padding: 24px 20px 16px;
    border-bottom: 1px solid var(--border);
  }
  .sidebar-brand h1 {
    font-family: var(--font-display);
    font-size: 18px;
    font-weight: 800;
    letter-spacing: -0.5px;
    color: var(--accent);
  }
  .sidebar-brand p {
    font-size: 10px;
    color: var(--text2);
    margin-top: 2px;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  /* Nav */
  .nav { padding: 16px 0; flex: 1; }
  .nav-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 20px;
    font-size: 13px;
    color: var(--text2);
    cursor: pointer;
    border-left: 2px solid transparent;
    transition: all var(--transition);
    user-select: none;
  }
  .nav-item:hover { color: var(--text); background: var(--bg3); }
  .nav-item.active {
    color: var(--accent);
    border-left-color: var(--accent);
    background: var(--bg3);
  }
  .nav-label { font-family: var(--font-display); font-weight: 600; }

  /* Theme toggle */
  .theme-toggle {
    margin: 0 16px 20px;
    padding: 8px 12px;
    background: var(--bg3);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    color: var(--text2);
    cursor: pointer;
    font-family: var(--font-mono);
    font-size: 12px;
    transition: all var(--transition);
    text-align: center;
  }
  .theme-toggle:hover { color: var(--text); border-color: var(--accent); }

  /* Cards */
  .card {
    background: var(--bg2);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 20px;
  }
  .card-title {
    font-family: var(--font-display);
    font-size: 13px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--text2);
    margin-bottom: 12px;
  }

  /* Buttons */
  .btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 9px 18px;
    border-radius: var(--radius);
    font-family: var(--font-display);
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    border: none;
    transition: all var(--transition);
    text-decoration: none;
  }
  .btn-primary {
    background: var(--accent);
    color: #0A0A0F;
  }
  .btn-primary:hover { filter: brightness(1.1); transform: translateY(-1px); }
  .btn-primary:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }
  .btn-ghost {
    background: transparent;
    color: var(--text2);
    border: 1px solid var(--border);
  }
  .btn-ghost:hover { color: var(--text); border-color: var(--text2); }

  /* Inputs */
  .input, .textarea {
    width: 100%;
    background: var(--bg3);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    color: var(--text);
    font-family: var(--font-mono);
    font-size: 13px;
    padding: 10px 14px;
    outline: none;
    transition: border-color var(--transition);
    resize: vertical;
  }
  .input:focus, .textarea:focus { border-color: var(--accent); }
  .textarea { min-height: 120px; }
  label {
    display: block;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--text2);
    margin-bottom: 6px;
    font-family: var(--font-display);
  }
  .form-group { margin-bottom: 16px; }

  /* Badge */
  .badge {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 4px;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
  .badge-green { background: rgba(110,231,183,0.15); color: #6EE7B7; }
  .badge-blue  { background: rgba(147,197,253,0.15); color: #93C5FD; }
  .badge-red   { background: rgba(252,165,165,0.15); color: #FCA5A5; }
  .badge-yellow{ background: rgba(252,211,77,0.15);  color: #FCD34D; }
  .badge-purple{ background: rgba(196,181,253,0.15); color: #C4B5FD; }
  .badge-gray  { background: var(--bg3); color: var(--text2); }

  /* Status dots */
  .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; }
  .dot-green  { background: #6EE7B7; }
  .dot-red    { background: #FCA5A5; }
  .dot-yellow { background: #FCD34D; animation: pulse 1.5s infinite; }

  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.3; }
  }

  /* Divider */
  .divider { border: none; border-top: 1px solid var(--border); margin: 20px 0; }

  /* Fade-in animation */
  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(8px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .fade-in { animation: fadeIn 300ms ease forwards; }

  /* Agent bubble colors (border accent) */
  .agent-planner    { border-left: 3px solid #6EE7B7; }
  .agent-researcher { border-left: 3px solid #93C5FD; }
  .agent-writer     { border-left: 3px solid #FCD34D; }
  .agent-critic     { border-left: 3px solid #FCA5A5; }
  .agent-validator  { border-left: 3px solid #C4B5FD; }

  /* Page padding */
  .page { padding: 32px; max-width: 1200px; }
  .page-title {
    font-family: var(--font-display);
    font-size: 28px;
    font-weight: 800;
    letter-spacing: -1px;
    margin-bottom: 4px;
  }
  .page-subtitle { color: var(--text2); font-size: 13px; margin-bottom: 32px; }

  /* Grid */
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
  .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; }
  .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }

  /* Stat card */
  .stat-value {
    font-family: var(--font-display);
    font-size: 32px;
    font-weight: 800;
    letter-spacing: -1px;
    color: var(--accent);
  }
  .stat-label { font-size: 11px; color: var(--text2); text-transform: uppercase; letter-spacing: 0.08em; margin-top: 4px; }

  /* Code block */
  pre, code {
    font-family: var(--font-mono);
    font-size: 12px;
    background: var(--bg3);
    border-radius: 4px;
  }
  pre { padding: 16px; overflow-x: auto; border: 1px solid var(--border); }
  code { padding: 2px 6px; }
`

export default function App() {
  const [theme, setTheme] = useState<Theme>('dark')
  const [page, setPage] = useState<Page>('dashboard')
  const [activeExperiment, setActiveExperiment] = useState<string | null>(null)

  const toggle = () => setTheme(t => t === 'dark' ? 'light' : 'dark')

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  useEffect(() => {
    // Inject global styles once
    if (!document.getElementById('agentcollab-styles')) {
      const style = document.createElement('style')
      style.id = 'agentcollab-styles'
      style.textContent = GLOBAL_CSS
      document.head.appendChild(style)
    }
  }, [])

  const navItems: { id: Page; label: string; icon: string }[] = [
    { id: 'dashboard', label: 'Dashboard',    icon: '◈' },
    { id: 'run',       label: 'Run Experiment',icon: '▷' },
    { id: 'viz',       label: 'Visualize',    icon: '◉' },
    { id: 'compare',   label: 'Compare',      icon: '⇔' },
  ]

  return (
    <ThemeContext.Provider value={{ theme, toggle }}>
      <div className="layout">
        {/* Sidebar */}
        <aside className="sidebar">
          <div className="sidebar-brand">
            <h1>AgentCollab</h1>
            <p>Multi-Agent Research Platform</p>
          </div>
          <nav className="nav">
            {navItems.map(n => (
              <div
                key={n.id}
                className={`nav-item ${page === n.id ? 'active' : ''}`}
                onClick={() => setPage(n.id)}
              >
                <span style={{ fontSize: 16 }}>{n.icon}</span>
                <span className="nav-label">{n.label}</span>
              </div>
            ))}
          </nav>
          <button className="theme-toggle" onClick={toggle}>
            {theme === 'dark' ? '☀ Light Mode' : '◑ Dark Mode'}
          </button>
        </aside>

        {/* Main content */}
        <main className="main">
          {page === 'dashboard' && (
            <Dashboard
              onRunNew={() => setPage('run')}
              onViewExperiment={(id) => { setActiveExperiment(id); setPage('viz') }}
            />
          )}
          {page === 'run' && (
            <AgentChat
              onComplete={(id) => { setActiveExperiment(id); setPage('viz') }}
            />
          )}
          {page === 'viz' && (
            <Visualization experimentId={activeExperiment} />
          )}
          {page === 'compare' && (
            <Comparison />
          )}
        </main>
      </div>
    </ThemeContext.Provider>
  )
}
