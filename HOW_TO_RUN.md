# HOW TO RUN — AgentCollab

## Prerequisites (one-time setup)
- Ollama installed: https://ollama.com/download
- Python 3.11+ installed
- Node.js 18+ installed
- phi3 model downloaded: `ollama pull phi3`

---

## Every Time You Want to Run the Project

You need **3 PowerShell windows** open at the same time.

---

### Window 1 — Ollama
```
ollama serve
```
> If you see "bind: Only one usage of each socket address" — that's fine, Ollama is already running. Close this window.

---

### Window 2 — Backend
```
cd "D:\Devlopment\Projects\TRIALS\GEN AI Multagent LLM"
python -m uvicorn main:app --reload
```
> You should see: `Uvicorn running on http://127.0.0.1:8000`

---

### Window 3 — Frontend
```
cd "D:\Devlopment\Projects\TRIALS\GEN AI Multagent LLM"
npm run dev
```
> You should see: `Local: http://localhost:5173`

---

### Open in Browser
```
http://localhost:5173
```

---

## To Stop the Project
Press `Ctrl + C` in each PowerShell window.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| Ollama not connected on dashboard | Run `ollama serve` in a new window |
| Backend errors | Make sure you're in the project folder before running uvicorn |
| Frontend not loading | Run `npm run dev` again from the project folder |
| Models missing | Run `ollama pull phi3` |
| Experiments erroring | Check Window 1 and 2 are both running |
