import time
import httpx
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import AsyncGenerator


@dataclass
class AgentMessage:
    agent_name: str
    model: str
    role: str
    content: str
    timestamp: float = field(default_factory=time.time)
    tokens_used: int = 0
    latency_ms: float = 0.0
    temperature: float = 0.7


class BaseAgent(ABC):
    OLLAMA_URL = "http://localhost:11434/api"

    def __init__(self, name, model, temperature=0.7, system_prompt=""):
        self.name = name
        self.model = model
        self.temperature = temperature
        self.system_prompt = system_prompt
        self._client = httpx.AsyncClient(timeout=120.0)

    @abstractmethod
    def get_role(self): ...

    @abstractmethod
    def build_prompt(self, task, context=""): ...

    async def generate(self, prompt):
        start = time.perf_counter()
        payload = {
            "model": self.model,
            "prompt": prompt,
            "system": self.system_prompt,
            "stream": False,
            "options": {"temperature": self.temperature, "num_predict": 1024},
        }
        try:
            response = await self._client.post(f"{self.OLLAMA_URL}/generate", json=payload)
            response.raise_for_status()
            data = response.json()
            latency = (time.perf_counter() - start) * 1000
            return AgentMessage(
                agent_name=self.name,
                model=self.model,
                role=self.get_role(),
                content=data.get("response", ""),
                tokens_used=data.get("eval_count", 0),
                latency_ms=round(latency, 2),
                temperature=self.temperature,
            )
        except httpx.ConnectError:
            raise RuntimeError("Cannot reach Ollama. Run: ollama serve")

    async def stream_generate(self, prompt) -> AsyncGenerator[str, None]:
        payload = {
            "model": self.model,
            "prompt": prompt,
            "system": self.system_prompt,
            "stream": True,
            "options": {"temperature": self.temperature, "num_predict": 1024},
        }
        import json
        async with self._client.stream("POST", f"{self.OLLAMA_URL}/generate", json=payload) as resp:
            async for line in resp.aiter_lines():
                if line:
                    chunk = json.loads(line)
                    token = chunk.get("response", "")
                    if token:
                        yield token
                    if chunk.get("done"):
                        break

    async def run(self, task, context=""):
        prompt = self.build_prompt(task, context)
        return await self.generate(prompt)
