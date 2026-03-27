from base_agent import BaseAgent


class WriterAgent(BaseAgent):
    def __init__(self, temperature=0.75):
        super().__init__(
            name="Writer", model="phi3", temperature=temperature,
            system_prompt="You are an expert technical writer. Given a task, plan, and research context, produce a comprehensive well-organized response with clear sections.",
        )

    def get_role(self): return "writer"

    def build_prompt(self, task, context=""):
        return f"Task:\n{task}\n\nContext:\n{context}\n\nWrite a comprehensive response with headers to organize sections."


class CriticAgent(BaseAgent):
    def __init__(self, temperature=0.5):
        super().__init__(
            name="Critic", model="phi3", temperature=temperature,
            system_prompt="You are a rigorous peer reviewer. Identify weaknesses: logical flaws, unsupported claims, missing perspectives, gaps in reasoning. Be specific and constructive.",
        )

    def get_role(self): return "critic"

    def build_prompt(self, task, context=""):
        return f"Original task:\n{task}\n\nDraft to critique:\n{context}\n\nProvide a numbered list of specific critiques with suggestions."


class ValidatorAgent(BaseAgent):
    def __init__(self, temperature=0.3):
        super().__init__(
            name="Validator", model="phi3", temperature=temperature,
            system_prompt="You are a quality assurance agent. Integrate critique feedback into an improved response. Score quality 1-10 with justification.",
        )

    def get_role(self): return "validator"

    def build_prompt(self, task, context=""):
        return (
            f"Original task:\n{task}\n\nDraft + Critique:\n{context}\n\n"
            "Produce:\n## Quality Score\n[X/10 with justification]\n\n"
            "## Final Improved Response\n[Complete revised response]"
        )
