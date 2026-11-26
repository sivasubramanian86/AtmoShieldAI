"""Supervisor router agent orchestrating multi-agent execution DAGs."""

from backend.app.agents.chrono_agent import ChronoRoutineAgent
from backend.app.agents.iaq_physicist_agent import IndoorIAQPhysicistAgent
from backend.app.agents.impact_ledger_agent import DeterministicImpactLedgerAgent
from backend.app.agents.sentinel_agent import SentinelForecasterAgent
from backend.app.agents.vulnerability_agent import VulnerabilityCopilotAgent
from backend.app.core.security import sanitize_user_input
from backend.app.models.domain.family import FamilyProfile
from backend.app.models.domain.iaq import IAQAuditRequest, IAQRecommendation
from backend.app.models.domain.impact import VerifiedImpactReceipt
from backend.app.models.domain.routine import DailyActivity, RoutineOptimizationPlan
from backend.app.models.domain.telemetry import DiurnalForecast
from backend.app.services.gemini_service import GeminiService
from backend.app.services.telemetry_service import TelemetryService


class SupervisorRouterAgent:
    """Triage supervisor orchestrating specialized environmental agent sub-graphs."""

    def __init__(
        self,
        gemini_service: GeminiService | None = None,
        telemetry_service: TelemetryService | None = None,
    ) -> None:
        """Initialize supervisor router and its specialized leaf agent mesh.

        Args:
            gemini_service: Injected Gemini inference wrapper.
            telemetry_service: Injected telemetry ingestion service.
        """
        self._gemini = gemini_service or GeminiService()
        self._telemetry = telemetry_service or TelemetryService()
        self._sentinel = SentinelForecasterAgent(self._telemetry)
        self._vulnerability = VulnerabilityCopilotAgent()
        self._chrono = ChronoRoutineAgent(gemini_service=self._gemini)
        self._iaq_physicist = IndoorIAQPhysicistAgent(self._gemini)
        self._impact_ledger = DeterministicImpactLedgerAgent()

    async def execute_full_household_workflow(
        self,
        family: FamilyProfile,
        activities: list[DailyActivity],
        room_audit: IAQAuditRequest | None = None,
    ) -> tuple[DiurnalForecast, RoutineOptimizationPlan, IAQRecommendation | None, VerifiedImpactReceipt]:
        """Execute unified multi-agent resilience workflow DAG.

        Workflow DAG:
            1. SentinelForecasterAgent in parallel with VulnerabilityCopilotAgent.
            2. ChronoRoutineAgent shifts outdoor exposure to diurnal valleys.
            3. IndoorIAQPhysicistAgent evaluates room filtration and air changes.
            4. DeterministicImpactLedgerAgent issues cryptographically signed receipt.

        Args:
            family: Household demographic profile.
            activities: Submitted daily family routines.
            room_audit: Optional room audit request.

        Returns:
            Tuple of (DiurnalForecast, RoutineOptimizationPlan, IAQRecommendation, VerifiedImpactReceipt).
        """
        # Step 1: Ingest environmental forecast & assess demographic vulnerability
        forecast = self._sentinel.get_forecast(family.city)
        vuln_weight = self._vulnerability.calculate_household_vulnerability(family)

        # Step 2: Chrono-optimize routines with ADK Agent and RAG grounding
        plan = await self._chrono.optimize_routine_with_adk_agent(family, activities, forecast)

        # Step 3: IAQ optimization if requested
        iaq_rec: IAQRecommendation | None = None
        if room_audit is not None:
            iaq_rec = await self._iaq_physicist.audit_room(room_audit, vulnerability_weight=vuln_weight)

        # Step 4: Issue deterministic impact receipt
        receipt = self._impact_ledger.generate_receipt(family, plan)

        return forecast, plan, iaq_rec, receipt

    def triage_intent(self, user_query: str) -> str:
        """Sanitize query and route to specialized agent handler.

        Args:
            user_query: Raw user prompt string.

        Returns:
            Target workflow intent classification.
        """
        cleaned = sanitize_user_input(user_query).lower()
        if any(w in cleaned for w in ["routine", "schedule", "commute", "walk", "jog", "school"]):
            return "routine_shift"
        if any(w in cleaned for w in ["iaq", "purifier", "room", "corsi", "filter", "draft", "plant"]):
            return "iaq_audit"
        if any(w in cleaned for w in ["receipt", "certificate", "proof", "impact", "saved"]):
            return "receipt_verification"
        return "general_advisory"


def get_router_agent() -> SupervisorRouterAgent:
    """Return supervisor router instance.

    Returns:
        SupervisorRouterAgent instance.
    """
    return SupervisorRouterAgent()
