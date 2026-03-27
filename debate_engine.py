import time
from dataclasses import dataclass, field
from typing import AsyncGenerator

from planner import PlannerAgent
from researcher import ResearcherAgent
from agents import WriterAgent, CriticAgent, ValidatorAgent
from experiment_logger import ExperimentLogger


@dataclass
class DebateResult:
    experiment_id: str
    task: str
    messages: list = field(default_factory=list)
    final_output: str = ""
    total_latency_ms: float = 0.0
    total_tokens: int = 0
    baseline_output: str = ""


class DebateEngine:
    def __init__(self, logger=None):
        self.planner    = PlannerAgent()
        self.researcher = ResearcherAgent()
        self.writer     = WriterAgent()
        self.critic     = CriticAgent()
        self.validator  = ValidatorAgent()
        self.logger     = logger or ExperimentLogger()

    async def run(self, task, experiment_id, task_type="general"):
        start = time.perf_counter()
        result = DebateResult(experiment_id=experiment_id, task=task)

        # Stage 1: Plan
        plan_msg = await self.planner.run(task)
        result.messages.append(plan_msg)
        await self.logger.log_message(experiment_id, plan_msg)

        # Stage 2: Research
        research_msg = await self.researcher.run(task, context=plan_msg.content)
        result.messages.append(research_msg)
        await self.logger.log_message(experiment_id, research_msg)

        # Stage 3: Write
        writer_ctx = f"PLAN:\n{plan_msg.content}\n\nRESEARCH:\n{research_msg.content}"
        write_msg = await self.writer.run(task, context=writer_ctx)
        result.messages.append(write_msg)
        await self.logger.log_message(experiment_id, write_msg)

        # Stage 4: Critique
        critic_msg = await self.critic.run(task, context=write_msg.content)
        result.messages.append(critic_msg)
        await self.logger.log_message(experiment_id, critic_msg)

        # Stage 5: Validate
        validator_ctx = f"DRAFT:\n{write_msg.content}\n\nCRITIQUE:\n{critic_msg.content}"
        valid_msg = await self.validator.run(task, context=validator_ctx)
        result.messages.append(valid_msg)
        await self.logger.log_message(experiment_id, valid_msg)

        result.final_output = valid_msg.content
        result.total_latency_ms = (time.perf_counter() - start) * 1000
        result.total_tokens = sum(m.tokens_used for m in result.messages)

        await self.logger.finalize_experiment(
            experiment_id, result.final_output,
            result.total_latency_ms, result.total_tokens,
        )
        return result

    async def run_baseline(self, task, experiment_id):
        baseline = WriterAgent(temperature=0.7)
        msg = await baseline.run(task, context="")
        await self.logger.log_baseline(experiment_id, msg)
        return msg

    async def stream_run(self, task, experiment_id) -> AsyncGenerator[dict, None]:
        stages = [
            ("planning",    self.planner),
            ("researching", self.researcher),
            ("writing",     self.writer),
            ("critiquing",  self.critic),
            ("validating",  self.validator),
        ]
        accumulated_context = ""

        for stage_name, agent in stages:
            yield {"stage": stage_name, "agent": agent.name, "model": agent.model, "token": "", "done": False}
            prompt = agent.build_prompt(task, context=accumulated_context)
            full_response = ""
            async for token in agent.stream_generate(prompt):
                full_response += token
                yield {"stage": stage_name, "agent": agent.name, "model": agent.model, "token": token, "done": False}
            accumulated_context += f"\n\n[{agent.name.upper()}]:\n{full_response}"
            yield {"stage": stage_name, "agent": agent.name, "model": agent.model, "token": "", "done": True}
