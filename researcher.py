from base_agent import BaseAgent


class ResearcherAgent(BaseAgent):
    def __init__(self, temperature=0.6):
        super().__init__(
            name="Researcher", model="phi3", temperature=temperature,
            system_prompt="You are a rigorous academic researcher. Provide relevant background knowledge, identify key concepts, and synthesize what is known about a topic.",
        )

    def get_role(self): return "researcher"

    def build_prompt(self, task, context=""):
        ctx = f"\n\nPlanning context:\n{context}" if context else ""
        return f"Research topic:\n{task}{ctx}\n\nProvide key background concepts, relevant prior work, current state of knowledge, and open challenges."
