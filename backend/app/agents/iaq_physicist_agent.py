"""Indoor Air Quality (IAQ) physicist agent for room sizing and DIY filtration."""

from backend.app.models.domain.iaq import IAQAuditRequest, IAQRecommendation
from backend.app.services.decision_engine import DecisionEngine
from backend.app.services.gemini_service import GeminiService


class IndoorIAQPhysicistAgent:
    """Sizes room air volumes, evaluates drafts, and computes MCDA filtration options."""

    def __init__(self, gemini_service: GeminiService | None = None) -> None:
        """Initialize IAQ Physicist agent.

        Args:
            gemini_service: Injected GeminiService or default instance.
        """
        self._gemini = gemini_service or GeminiService()

    async def audit_room(
        self,
        audit_request: IAQAuditRequest,
        vulnerability_weight: float = 1.0,
    ) -> IAQRecommendation:
        """Evaluate room parameters and generate ranked mitigation prescription.

        Args:
            audit_request: Room audit request parameters.
            vulnerability_weight: Demographic clinical vulnerability scaling.

        Returns:
            IAQRecommendation instance with top Pareto option.
        """
        # Execute pure deterministic MCDA decision engine
        recommendation = DecisionEngine.evaluate_room(
            audit=audit_request,
            vulnerability_weight=vulnerability_weight,
        )
        return recommendation


def get_iaq_agent() -> IndoorIAQPhysicistAgent:
    """Return indoor IAQ physicist agent instance.

    Returns:
        IndoorIAQPhysicistAgent instance.
    """
    return IndoorIAQPhysicistAgent()

