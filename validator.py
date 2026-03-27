"""
validator.py — Quality assurance and synthesis agent (CodeLlama / Mistral).

Research rationale: The validator closes the loop by integrating critic feedback
and scoring output quality. This mirrors human peer review cycles and allows us
to measure how much critique improves final output — a key dependent variable
in multi-agent research.
"""

from base_agent import BaseAgent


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
