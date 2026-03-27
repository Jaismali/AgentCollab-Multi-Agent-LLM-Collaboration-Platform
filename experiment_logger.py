import json
import time
import uuid
import csv
import io
import aiosqlite
from pathlib import Path

DB_PATH = Path(__file__).parent / "experiments.db"


class ExperimentLogger:
    def __init__(self, db_path=DB_PATH):
        self.db_path = db_path

    async def init_db(self):
        async with aiosqlite.connect(self.db_path) as db:
            await db.execute("""
                CREATE TABLE IF NOT EXISTS experiments (
                    id TEXT PRIMARY KEY,
                    task TEXT NOT NULL,
                    task_type TEXT DEFAULT 'general',
                    status TEXT DEFAULT 'running',
                    final_output TEXT,
                    baseline_output TEXT,
                    total_latency_ms REAL,
                    total_tokens INTEGER,
                    created_at REAL DEFAULT (unixepoch('now'))
                )
            """)
            await db.execute("""
                CREATE TABLE IF NOT EXISTS agent_messages (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    experiment_id TEXT NOT NULL,
                    agent_name TEXT NOT NULL,
                    model TEXT NOT NULL,
                    role TEXT NOT NULL,
                    content TEXT NOT NULL,
                    tokens_used INTEGER DEFAULT 0,
                    latency_ms REAL DEFAULT 0,
                    temperature REAL DEFAULT 0.7,
                    timestamp REAL
                )
            """)
            await db.commit()

    async def create_experiment(self, task, task_type="general"):
        exp_id = str(uuid.uuid4())[:8]
        async with aiosqlite.connect(self.db_path) as db:
            await db.execute(
                "INSERT INTO experiments (id, task, task_type) VALUES (?, ?, ?)",
                (exp_id, task, task_type),
            )
            await db.commit()
        return exp_id

    async def log_message(self, experiment_id, message):
        async with aiosqlite.connect(self.db_path) as db:
            await db.execute(
                """INSERT INTO agent_messages
                   (experiment_id, agent_name, model, role, content, tokens_used, latency_ms, temperature, timestamp)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (experiment_id, message.agent_name, message.model, message.role,
                 message.content, message.tokens_used, message.latency_ms,
                 message.temperature, message.timestamp),
            )
            await db.commit()

    async def log_baseline(self, experiment_id, message):
        async with aiosqlite.connect(self.db_path) as db:
            await db.execute(
                "UPDATE experiments SET baseline_output = ? WHERE id = ?",
                (message.content, experiment_id),
            )
            await db.commit()

    async def finalize_experiment(self, experiment_id, final_output, total_latency_ms, total_tokens):
        async with aiosqlite.connect(self.db_path) as db:
            await db.execute(
                "UPDATE experiments SET status='completed', final_output=?, total_latency_ms=?, total_tokens=? WHERE id=?",
                (final_output, total_latency_ms, total_tokens, experiment_id),
            )
            await db.commit()

    async def get_experiment(self, experiment_id):
        async with aiosqlite.connect(self.db_path) as db:
            db.row_factory = aiosqlite.Row
            async with db.execute("SELECT * FROM experiments WHERE id = ?", (experiment_id,)) as c:
                row = await c.fetchone()
                if not row:
                    return None
                exp = dict(row)
            async with db.execute(
                "SELECT * FROM agent_messages WHERE experiment_id = ? ORDER BY timestamp",
                (experiment_id,),
            ) as c:
                exp["messages"] = [dict(r) for r in await c.fetchall()]
            return exp

    async def list_experiments(self, limit=50):
        async with aiosqlite.connect(self.db_path) as db:
            db.row_factory = aiosqlite.Row
            async with db.execute(
                "SELECT * FROM experiments ORDER BY created_at DESC LIMIT ?", (limit,)
            ) as c:
                return [dict(r) for r in await c.fetchall()]

    async def export_csv(self):
        async with aiosqlite.connect(self.db_path) as db:
            db.row_factory = aiosqlite.Row
            async with db.execute("SELECT * FROM agent_messages ORDER BY experiment_id, timestamp") as c:
                rows = [dict(r) for r in await c.fetchall()]
        output = io.StringIO()
        if rows:
            writer = csv.DictWriter(output, fieldnames=rows[0].keys())
            writer.writeheader()
            writer.writerows(rows)
        return output.getvalue()
