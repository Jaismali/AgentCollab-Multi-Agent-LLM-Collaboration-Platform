# AgentCollab

**Multi-Agent LLM Collaboration Platform**

A full-stack system where multiple locally deployed LLMs collaborate through a structured debate pipeline to produce higher-quality responses than any single model. Agents specialize in planning, research, writing, critique, and validation, passing context through a sequential reasoning loop.

---

## How It Works

```
Task Input
    |
    v
Planner        — Decomposes task into 4-6 ordered subtasks
    |
    v
Researcher     — Provides background knowledge and key concepts
    |
    v
Writer         — Produces a structured draft using plan + research
    |
    v
Critic         — Reviews draft for logical flaws and missing reasoning
    |
    v
Validator      — Integrates critique, scores quality (1-10), outputs final response
```

Each agent runs the same base model (Phi-3 via Ollama) with different system prompts, temperatures, and roles. The pipeline is compared against a single-agent baseline on every run.

---

## Agent Roles

**PlannerAgent** (temp 0.4) breaks the task into concrete subtasks with rationale. Deterministic temperature keeps planning structured.

**ResearcherAgent** (temp 0.6) synthesizes background knowledge, prior work, and open challenges relevant to the task.

**WriterAgent** (temp 0.75) produces a comprehensive structured draft using the plan and research context.

**CriticAgent** (temp 0.5) performs rigorous peer review, identifying logical flaws, unsupported claims, and gaps in reasoning.

**ValidatorAgent** (temp 0.3) integrates critique feedback, scores response quality 1-10 with justification, and outputs the final improved response.

---

## Tech Stack

- **Backend:** FastAPI, Python 3.11, aiosqlite, uvicorn
- **Frontend:** React, TypeScript, Vite
- **LLM Runtime:** Ollama (local, no API key required)
- **Model:** Phi-3 (swappable to any Ollama-supported model)
- **Streaming:** Server-Sent Events (SSE) for real-time agent output
- **Logging:** SQLite with CSV and JSON export
- **Containerization:** Docker

---

## Quick Start

### Prerequisites

```bash
# Install Ollama
https://ollama.com/download

# Pull the model
ollama pull phi3

# Install Python dependencies
pip install -r requirements.txt

# Install frontend dependencies
npm install
```

### Run

Open three terminals:

```bash
# Terminal 1: LLM runtime
ollama serve

# Terminal 2: Backend
uvicorn main:app --reload

# Terminal 3: Frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/health | Ollama connection status and available models |
| POST | /api/experiments | Start a new multi-agent run |
| GET | /api/experiments | List all past experiments |
| GET | /api/experiments/{id} | Get full experiment with agent messages |
| GET | /api/experiments/{id}/stream | Stream live agent output via SSE |
| POST | /api/baseline | Run single-agent baseline for comparison |
| GET | /api/export/csv | Export all agent messages as CSV |
| GET | /api/export/json | Export all experiments as JSON |

---

## Project Structure

```
agentcollab/
├── main.py                  # FastAPI app and API routes
├── debate_engine.py         # Multi-agent pipeline orchestration
├── base_agent.py            # Base agent class
├── agents.py                # Writer, Critic, Validator agents
├── planner.py               # Planner agent
├── researcher.py            # Researcher agent
├── validator.py             # Validator agent
├── experiment_logger.py     # SQLite logging and CSV export
├── src/                     # React/TypeScript frontend
└── HOW_TO_RUN.md            # Detailed setup instructions
```

---

## Platform

Python 3.11+, Node.js 18+, Windows / macOS / Linux. Runs entirely locally, no external API keys required. Swap Phi-3 for any model supported by Ollama.
