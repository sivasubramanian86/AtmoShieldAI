"""Household routine chrono-optimization agent."""

from backend.app.core.logging import get_logger
from backend.app.models.domain.family import CohortType, FamilyProfile, MaskType
from backend.app.models.domain.routine import DailyActivity, OptimizedActivity, RoutineOptimizationPlan
from backend.app.models.domain.telemetry import DiurnalForecast
from backend.app.services.cigarette_service import calculate_cigarettes_from_mass
from backend.app.services.gemini_service import GeminiService, get_gemini_service
from backend.app.services.inhalation_service import calculate_avoided_dose
from backend.app.services.rag_service import AgenticRagEngine, get_rag_engine

_LOGGER = get_logger(__name__)


class ChronoRoutineAgent:
    """Synchronizes family outdoor and commute schedules into diurnal clean-air valleys."""

    def __init__(
        self,
        gemini_service: GeminiService | None = None,
        rag_engine: AgenticRagEngine | None = None,
    ) -> None:
        """Initialize ChronoRoutineAgent with optional Gemini and RAG dependencies."""
        self._gemini = gemini_service or get_gemini_service()
        self._rag = rag_engine or get_rag_engine()

    @staticmethod
    def _find_best_valley_hour(forecast: DiurnalForecast, fallback_hour: int) -> int:
        """Find the hour with the lowest thermal inversion and particulate concentration.

        Args:
            forecast: DiurnalForecast with 24 hourly readings.
            fallback_hour: Original scheduled hour.

        Returns:
            Optimal hour index (0-23).
        """
        # Search primarily within afternoon convective clearance window (12:00 - 16:00)
        window_hours = [12, 13, 14, 15, 16]
        min_reading = min((forecast.hourly[h] for h in window_hours), key=lambda r: r.pm25)
        return min_reading.hour

    def optimize_routine(
        self,
        family: FamilyProfile,
        activities: list[DailyActivity],
        forecast: DiurnalForecast,
    ) -> RoutineOptimizationPlan:
        """Optimize daily household activities by shifting high-exposure tasks.

        Args:
            family: Target FamilyProfile.
            activities: List of scheduled activities.
            forecast: 24-hour diurnal air quality forecast.

        Returns:
            Complete RoutineOptimizationPlan.
        """
        member_map = {m.id: m for m in family.members}
        optimized_list: list[OptimizedActivity] = []
        total_dosage_avoided = 0.0

        for act in activities:
            member = member_map.get(act.member_id)
            cohort = member.cohort if member else CohortType.RESTING_ADULT
            baseline_pm25 = forecast.hourly[act.scheduled_hour].pm25

            if act.is_outdoor and baseline_pm25 >= 150.0:
                rec_hour = self._find_best_valley_hour(forecast, act.scheduled_hour)
                mitigated_pm25 = forecast.hourly[rec_hour].pm25
                rec_mask = MaskType.N95_FFP2
                rationale = (
                    f"Shifted from hour {act.scheduled_hour}:00 (PM2.5 {baseline_pm25} ug/m3, severe nocturnal trap) "
                    f"to convective valley at {rec_hour}:00 (PM2.5 {mitigated_pm25} ug/m3) with N95 mask protection."
                )
            else:
                rec_hour = act.scheduled_hour
                mitigated_pm25 = baseline_pm25
                rec_mask = MaskType.N95_FFP2 if act.is_outdoor else act.mask_used
                rationale = "Retained at current hour with recommended personal protective barrier."

            avoided_dose, _ = calculate_avoided_dose(
                cohort=cohort,
                baseline_pm25=baseline_pm25,
                mitigated_pm25=mitigated_pm25,
                duration_minutes=act.duration_minutes,
                baseline_mask=act.mask_used,
                mitigated_mask=rec_mask,
                is_outdoor=act.is_outdoor,
            )
            total_dosage_avoided += avoided_dose

            optimized_list.append(
                OptimizedActivity(
                    id=act.id,
                    member_id=act.member_id,
                    activity_name=act.activity_name,
                    activity_type=act.activity_type,
                    original_hour=act.scheduled_hour,
                    recommended_hour=rec_hour,
                    duration_minutes=act.duration_minutes,
                    recommended_mask=rec_mask,
                    baseline_pm25=baseline_pm25,
                    mitigated_pm25=mitigated_pm25,
                    dosage_saved_ug=avoided_dose,
                    rationale=rationale,
                )
            )

        cigs_avoided = calculate_cigarettes_from_mass(total_dosage_avoided)
        return RoutineOptimizationPlan(
            family_id=family.id,
            plan_date=forecast.date,
            activities=optimized_list,
            total_dosage_avoided_ug=round(total_dosage_avoided, 4),
            equivalent_cigarettes_avoided=cigs_avoided,
        )

    async def optimize_routine_with_adk_agent(
        self,
        family: FamilyProfile,
        activities: list[DailyActivity],
        forecast: DiurnalForecast,
    ) -> RoutineOptimizationPlan:
        """Optimize daily household activities using Agentic RAG and Vertex AI Gemini inference.

        Args:
            family: Target FamilyProfile.
            activities: List of scheduled activities.
            forecast: 24-hour diurnal air quality forecast.

        Returns:
            RoutineOptimizationPlan with AI-synthesized clinical rationales grounded in RAG.
        """
        plan = self.optimize_routine(family, activities, forecast)
        member_map = {m.id: m for m in family.members}
        updated_activities: list[OptimizedActivity] = []

        for item in plan.activities:
            if item.original_hour != item.recommended_hour:
                member = member_map.get(item.member_id)
                member_desc = (
                    f"{member.name} ({member.cohort.value}, conditions: {[c.value for c in member.conditions]})"
                    if member
                    else "Family member"
                )
                chunks = self._rag.retrieve(f"{item.activity_name} {member_desc} inversion diurnal window", top_k=2)
                grounding = " ".join([c["content"] for c in chunks])

                system_instruction = (
                    "You are the Google ADK Chrono-Optimization Agent in AtmoShieldAI. "
                    "Provide a concise 1-sentence clinical rationale explaining why this task was shifted "
                    "from morning inversion to afternoon convective lift. "
                    f"Ground your rationale in: {grounding}"
                )
                prompt = (
                    f"Member: {member_desc}. Task: '{item.activity_name}' scheduled at {item.original_hour}:00 "
                    f"(PM2.5 {item.baseline_pm25} ug/m3) shifted to {item.recommended_hour}:00 "
                    f"(PM2.5 {item.mitigated_pm25} ug/m3) with {item.recommended_mask.value}."
                )
                try:
                    ai_rationale = await self._gemini.generate_response(
                        prompt, system_instruction=system_instruction, tier=1
                    )
                    if ai_rationale and len(ai_rationale.strip()) > 10:
                        item = item.model_copy(update={"rationale": ai_rationale.strip()})
                except Exception as exc:
                    _LOGGER.warning(
                        "Chrono ADK Gemini rationale unavailable; retaining deterministic rationale: %s", exc
                    )
            updated_activities.append(item)

        return plan.model_copy(update={"activities": updated_activities})
