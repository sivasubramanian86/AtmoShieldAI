"""Integration tests for multi-agent swarm orchestration and supervisor DAG."""

from datetime import UTC
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from backend.app.agents.chrono_agent import ChronoRoutineAgent
from backend.app.agents.iaq_physicist_agent import IndoorIAQPhysicistAgent
from backend.app.agents.impact_ledger_agent import DeterministicImpactLedgerAgent
from backend.app.agents.router import SupervisorRouterAgent
from backend.app.agents.sentinel_agent import SentinelForecasterAgent
from backend.app.agents.vulnerability_agent import VulnerabilityCopilotAgent
from backend.app.core.exceptions import QuotaExceededException
from backend.app.models.domain.family import (
    CohortType,
    FamilyMember,
    FamilyProfile,
    HousingType,
    MaskType,
    VulnerabilityCondition,
)
from backend.app.models.domain.iaq import IAQAuditRequest
from backend.app.models.domain.routine import ActivityType, DailyActivity
from backend.app.models.domain.telemetry import AQILevel, DiurnalForecast, HourlyTelemetry
from backend.app.services.gemini_service import GeminiService
from backend.app.services.telemetry_service import TelemetryService


@pytest.fixture
def test_household() -> FamilyProfile:
    """Fixture providing a multi-generational household."""
    adult = FamilyMember(
        id="mem_1",
        name="Rajesh Sharma",
        cohort=CohortType.RESTING_ADULT,
        age=38,
        conditions=[VulnerabilityCondition.NONE],
        default_mask=MaskType.SURGICAL,
    )
    asthmatic_child = FamilyMember(
        id="mem_2",
        name="Aanya Sharma",
        cohort=CohortType.CHILD,
        age=8,
        conditions=[VulnerabilityCondition.ASTHMA],
        default_mask=MaskType.NONE,
    )
    senior = FamilyMember(
        id="mem_3",
        name="Devi Sharma",
        cohort=CohortType.SENIOR,
        age=71,
        conditions=[VulnerabilityCondition.CARDIOVASCULAR],
        default_mask=MaskType.SURGICAL,
    )
    return FamilyProfile(
        id="fam_sharma_01",
        family_name="Sharma Household",
        city="New Delhi",
        neighborhood="Rohini Sector 14",
        housing_type=HousingType.APARTMENT,
        members=[adult, asthmatic_child, senior],
        has_purifier=False,
    )


@pytest.fixture
def test_activities() -> list[DailyActivity]:
    """Fixture providing a list of daily routines including outdoor and indoor."""
    return [
        DailyActivity(
            id="act_jog",
            member_id="mem_1",
            activity_name="Morning Outdoor Jog",
            activity_type=ActivityType.OUTDOOR_EXERCISE,
            scheduled_hour=6,
            duration_minutes=45,
            is_outdoor=True,
            mask_used=MaskType.NONE,
        ),
        DailyActivity(
            id="act_school",
            member_id="mem_2",
            activity_name="School Bus Waiting",
            activity_type=ActivityType.SCHOOL_RUN,
            scheduled_hour=7,
            duration_minutes=30,
            is_outdoor=True,
            mask_used=MaskType.NONE,
        ),
        DailyActivity(
            id="act_reading",
            member_id="mem_3",
            activity_name="Indoor Reading",
            activity_type=ActivityType.INDOOR_REST,
            scheduled_hour=15,
            duration_minutes=60,
            is_outdoor=False,
            mask_used=MaskType.NONE,
        ),
    ]


@pytest.mark.integration
def test_vulnerability_copilot(test_household: FamilyProfile) -> None:
    """Verify vulnerability scaling for asthmatic child, senior, infant, and exerciser."""
    copilot = VulnerabilityCopilotAgent()

    # Adult healthy baseline
    adult_risk = copilot.calculate_member_risk(test_household.members[0])
    assert adult_risk == 1.0

    # Asthmatic child: 1.0 + 0.35 (child) + 0.55 (asthma) = 1.90
    child_risk = copilot.calculate_member_risk(test_household.members[1])
    assert child_risk == 1.90

    # Senior with cardiovascular: 1.0 + 0.40 (senior) + 0.45 (cardio) = 1.85
    senior_risk = copilot.calculate_member_risk(test_household.members[2])
    assert senior_risk == 1.85

    # Infant and Exerciser checks
    infant = FamilyMember(id="inf_1", name="Baby", cohort=CohortType.INFANT, age=1)
    exerciser = FamilyMember(id="ex_1", name="Athlete", cohort=CohortType.EXERCISING_ADULT, age=25)
    assert copilot.calculate_member_risk(infant) == 1.50
    assert copilot.calculate_member_risk(exerciser) == 1.20

    # Empty household profile returns 1.0
    empty_profile = FamilyProfile(id="empty", family_name="Empty", members=[])
    assert copilot.calculate_household_vulnerability(empty_profile) == 1.0

    # Aggregate household weight
    household_weight = copilot.calculate_household_vulnerability(test_household)
    assert household_weight > 1.5


@pytest.mark.integration
def test_sentinel_forecaster_alert() -> None:
    """Verify sentinel agent environmental forecast and severe alert triggering."""
    from datetime import datetime

    sentinel = SentinelForecasterAgent()
    forecast = sentinel.get_forecast("New Delhi", "2026-11-22")

    assert forecast.city == "New Delhi"
    assert len(forecast.hourly) == 24
    assert sentinel.is_severe_smog_alert(forecast) is True

    # Low pollution forecast test
    low_hourly = [
        HourlyTelemetry(
            hour=i,
            timestamp=datetime.now(UTC),
            pm25=25.0,
            pm10=40.0,
            aqi=40,
            aqi_level=AQILevel.GOOD,
            temperature_c=20.0,
            humidity_pct=50.0,
            inversion_index=0.1,
        )
        for i in range(24)
    ]
    low_forecast = DiurnalForecast(
        city="Shimla",
        date="2026-11-22",
        hourly=low_hourly,
        average_pm25=25.0,
    )
    assert sentinel.is_severe_smog_alert(low_forecast) is False


@pytest.mark.integration
def test_chrono_routine_optimizer(
    test_household: FamilyProfile,
    test_activities: list[DailyActivity],
) -> None:
    """Verify chrono routine shifts outdoor tasks from pre-dawn peak to afternoon valley."""
    sentinel = SentinelForecasterAgent()
    forecast = sentinel.get_forecast(test_household.city, "2026-11-22")
    chrono = ChronoRoutineAgent()

    plan = chrono.optimize_routine(test_household, test_activities, forecast)

    assert plan.family_id == test_household.id
    assert len(plan.activities) == 3
    # First 2 outdoor activities shifted
    assert plan.activities[0].recommended_hour in [12, 13, 14, 15, 16]
    assert plan.activities[0].recommended_mask == MaskType.N95_FFP2
    # 3rd indoor activity kept at scheduled hour
    assert plan.activities[2].recommended_hour == 15
    assert plan.total_dosage_avoided_ug > 0.0
    assert plan.equivalent_cigarettes_avoided > 0.0


@pytest.mark.integration
@pytest.mark.asyncio
async def test_iaq_physicist_agent() -> None:
    """Verify IAQ Physicist agent executes MCDA audit and returns ranked options."""
    agent = IndoorIAQPhysicistAgent()
    audit_req = IAQAuditRequest(
        room_name="Children Bedroom",
        area_sqft=180.0,
        ceiling_height_ft=9.0,
        budget_inr=3500.0,
        current_pm25=360.0,
    )
    rec = await agent.audit_room(audit_req, vulnerability_weight=1.8)

    assert rec.room_name == "Children Bedroom"
    assert rec.projected_pm25_reduction_pct > 50.0
    assert len(rec.options) == 4


@pytest.mark.integration
def test_deterministic_impact_ledger(
    test_household: FamilyProfile,
    test_activities: list[DailyActivity],
) -> None:
    """Verify impact ledger produces verified receipt with SHA-256 hash."""
    sentinel = SentinelForecasterAgent()
    forecast = sentinel.get_forecast(test_household.city, "2026-11-22")
    chrono = ChronoRoutineAgent()
    plan = chrono.optimize_routine(test_household, test_activities, forecast)

    receipt = DeterministicImpactLedgerAgent.generate_receipt(test_household, plan)

    assert receipt.receipt_id.startswith("atmoshield_rec_")
    assert len(receipt.verification_hash) == 64
    assert receipt.total_pm25_avoided_ug == plan.total_dosage_avoided_ug
    assert len(receipt.member_records) == len(test_household.members)


@pytest.mark.integration
@pytest.mark.asyncio
async def test_supervisor_router_workflow(
    test_household: FamilyProfile,
    test_activities: list[DailyActivity],
) -> None:
    """Verify supervisor router coordinates entire household resilience workflow."""
    router = SupervisorRouterAgent()
    audit_req = IAQAuditRequest(
        room_name="Living Room",
        area_sqft=220.0,
        ceiling_height_ft=9.5,
        budget_inr=4000.0,
    )

    forecast, plan, iaq_rec, receipt = await router.execute_full_household_workflow(
        family=test_household,
        activities=test_activities,
        room_audit=audit_req,
    )

    assert forecast.city == test_household.city
    assert len(plan.activities) == len(test_activities)
    assert iaq_rec is not None
    assert receipt.total_pm25_avoided_ug > 0.0

    # Test intent triage
    assert router.triage_intent("Please optimize my family commute schedule") == "routine_shift"
    assert router.triage_intent("How do I build a Corsi-Rosenthal filter in my bedroom?") == "iaq_audit"
    assert router.triage_intent("Show my verified impact receipt and saved dose") == "receipt_verification"
    assert router.triage_intent("What is the air quality outside today?") == "general_advisory"


@pytest.mark.integration
@pytest.mark.asyncio
async def test_chrono_routine_agent_with_adk_and_rag(
    test_household: FamilyProfile, test_activities: list[DailyActivity]
) -> None:
    """Verify ChronoRoutineAgent invokes ADK Agent with Agentic RAG grounding."""
    chrono = ChronoRoutineAgent()
    telemetry = TelemetryService()
    forecast = telemetry.generate_diurnal_forecast(test_household.city)

    plan = await chrono.optimize_routine_with_adk_agent(
        family=test_household,
        activities=test_activities,
        forecast=forecast,
    )
    assert plan.family_id == test_household.id
    assert len(plan.activities) == len(test_activities)
    assert plan.total_dosage_avoided_ug > 0.0
    shifted = [a for a in plan.activities if a.original_hour != a.recommended_hour]
    assert len(shifted) > 0
    assert len(shifted[0].rationale) > 20


@pytest.mark.integration
@pytest.mark.asyncio
async def test_gemini_service_resilience() -> None:
    """Verify Gemini service multi-tier routing and circuit breaker."""
    gemini = GeminiService()
    gemini.trip_circuit_breaker()

    # Offline deterministic fallback across tiers
    resp_routine = await gemini.generate_response("optimize routine schedule", tier=2)
    assert "convective window" in resp_routine

    resp_iaq = await gemini.generate_response("how to size bedroom purifier corsi", tier=1)
    assert "Corsi-Rosenthal Box" in resp_iaq

    resp_general = await gemini.generate_response("general question", tier=3)
    assert "Guardian Sentinel" in resp_general

    # Circuit breaker behavior
    gemini.reset_circuit_breaker()
    assert gemini.is_circuit_broken() is False
    gemini.trip_circuit_breaker()
    assert gemini.is_circuit_broken() is True
    resp_cb = await gemini.generate_response("routine advice", tier=2)
    assert len(resp_cb) > 0
    gemini.reset_circuit_breaker()
    assert gemini.is_circuit_broken() is False

    # Simulate QuotaExceededException triggering circuit breaker
    with patch.object(gemini, "_call_gemini_api", new_callable=AsyncMock) as mock_call:
        gemini._settings.gemini_api_key = "mock_key"
        mock_call.side_effect = QuotaExceededException("Quota exceeded 429")
        resp_quota = await gemini.generate_response("routine task")
        assert gemini.is_circuit_broken() is True
        assert "convective window" in resp_quota
        gemini.reset_circuit_breaker()

    # Simulate generic exception in _call_gemini_api cascading to fallback
    with patch.object(gemini, "_call_gemini_api", new_callable=AsyncMock) as mock_call:
        gemini._settings.gemini_api_key = "mock_key"
        mock_call.side_effect = RuntimeError("Generic network exception")
        resp_err = await gemini.generate_response("routine task")
        assert "convective window" in resp_err
        gemini._settings.gemini_api_key = ""


@pytest.mark.integration
@pytest.mark.asyncio
async def test_gemini_service_live_api_mock() -> None:
    """Verify live API call path across Tier 1, 2, and 3."""
    gemini = GeminiService()
    gemini._settings.gemini_api_key = "mock_live_api_key"
    gemini._settings.use_vertex_ai = False

    mock_client_instance = MagicMock()
    mock_response = MagicMock()
    mock_response.text = "Live model generation result."
    mock_client_instance.models.generate_content.return_value = mock_response

    with patch("google.genai.Client", return_value=mock_client_instance):
        # Tier 1 call
        res_t1 = await gemini.generate_response("deep analysis prompt", tier=1)
        assert res_t1 == "Live model generation result."

        # Tier 2 call
        res_t2 = await gemini.generate_response("routine flash prompt", tier=2)
        assert res_t2 == "Live model generation result."

        # Tier 3 call
        res_t3 = await gemini.generate_response("telemetry json prompt", tier=3)
        assert res_t3 == "Live model generation result."

    gemini._settings.gemini_api_key = ""
    gemini._settings.use_vertex_ai = True
