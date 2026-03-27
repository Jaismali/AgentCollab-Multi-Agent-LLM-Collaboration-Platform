from base_agent import BaseAgent


class PlannerAgent(BaseAgent):
    def __init__(self, temperature=0.4):
        super().__init__(
            name="Planner", model="phi3", temperature=temperature,
            system_prompt="You are a research planning agent. Decompose complex tasks into clear, ordered subtasks. Output a numbered list with brief rationale for each step.",
        )

    def get_role(self): return "planner"

    def build_prompt(self, task, context=""):
        ctx = f"\n\nContext:\n{context}" if context else ""
        return f"Task:\n{task}{ctx}\n\nBreak this into 4-6 concrete subtasks as a numbered list."
