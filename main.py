import asyncio
import json
from contextlib import asynccontextmanager
from typing import AsyncGenerator

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, Response
from pydantic import BaseModel

from experiment_logger import ExperimentLogger
from debate_engine import DebateEngine

logger = ExperimentLogger()
engine = DebateEngine(logger=logger)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await logger.init_db()
    yield


app = FastAPI(title="AgentCollab API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class RunRequest(BaseModel):
    task: str
    task_type: str = "general"
    run_baseline: bool = True


class BaselineRequest(BaseModel):
    task: str


@app.get("/api/health")
async def health_check():
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get("http://localhost:11434/api/tags")
            models = [m["name"] for m in resp.json().get("models", [])]
        return {"status": "ok", "ollama": "connected", "models": models}
    except Exception as e:
        return {"status": "degraded", "ollama": "unavailable", "error": str(e)}


@app.post("/api/experiments")
async def create_experiment(req: RunRequest):
    exp_id = await logger.create_experiment(req.task, req.task_type)
    asyncio.create_task(_run_bg(exp_id, req.task, req.task_type, req.run_baseline))
    return {"experiment_id": exp_id, "status": "started"}


async def _run_bg(exp_id, task, task_type, run_baseline):
    try:
        await engine.run(task, exp_id, task_type)
        if run_baseline:
            await engine.run_baseline(task, exp_id)
    except Exception as e:
        import aiosqlite
        async with aiosqlite.connect(logger.db_path) as db:
            await db.execute("UPDATE experiments SET status='error' WHERE id=?", (exp_id,))
            await db.commit()


@app.get("/api/experiments/{experiment_id}/stream")
async def stream_experiment(experiment_id: str, task: str):
    async def event_generator() -> AsyncGenerator[str, None]:
        async for update in engine.stream_run(task, experiment_id):
            yield f"data: {json.dumps(update)}\n\n"
        yield 'data: {"done": true}\n\n'

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@app.get("/api/experiments")
async def list_experiments():
    return await logger.list_experiments()


@app.get("/api/experiments/{experiment_id}")
async def get_experiment(experiment_id: str):
    exp = await logger.get_experiment(experiment_id)
    if not exp:
        raise HTTPException(404, f"Experiment {experiment_id} not found")
    return exp


@app.post("/api/baseline")
async def run_baseline(req: BaselineRequest):
    exp_id = await logger.create_experiment(req.task, "baseline")
    msg = await engine.run_baseline(req.task, exp_id)
    await logger.finalize_experiment(exp_id, msg.content, msg.latency_ms, msg.tokens_used)
    return {"experiment_id": exp_id, "output": msg.content, "latency_ms": msg.latency_ms, "tokens": msg.tokens_used}


@app.get("/api/export/csv")
async def export_csv():
    csv_data = await logger.export_csv()
    return Response(content=csv_data, media_type="text/csv",
                    headers={"Content-Disposition": "attachment; filename=agentcollab_data.csv"})


@app.get("/api/export/json")
async def export_json():
    return await logger.list_experiments(limit=1000)
