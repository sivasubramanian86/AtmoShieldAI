"""Workflow orchestration endpoints."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field

from backend.app.agents.router import SupervisorRouterAgent, get_router_agent
from backend.app.core.security import sanitize_user_input
from backend.app.models.domain.family import FamilyProfile
from backend.app.models.domain.iaq import IAQAuditRequest, IAQRecommendation
from backend.app.models.domain.impact import VerifiedImpactReceipt
from backend.app.models.domain.routine import DailyActivity, RoutineOptimizationPlan
from backend.app.models.domain.telemetry import DiurnalForecast
from backend.app.services.gemini_service import GeminiService, get_gemini_service
from backend.app.services.storage_service import StorageService, get_storage_service

router = APIRouter()


class FullWorkflowRequest(BaseModel):
    """Payload for executing end-to-end multi-agent household resilience workflow."""

    model_config = ConfigDict(extra="ignore")

    family: FamilyProfile = Field(..., description="Target family demographic profile")
    activities: list[DailyActivity] = Field(..., description="Household routine tasks")
    room_audit: IAQAuditRequest | None = Field(default=None, description="Optional indoor room audit")


class FullWorkflowResponse(BaseModel):
    """Aggregated response from full multi-agent orchestration DAG."""

    model_config = ConfigDict(extra="ignore")

    forecast: DiurnalForecast
    plan: RoutineOptimizationPlan
    iaq_recommendation: IAQRecommendation | None = None
    receipt: VerifiedImpactReceipt


class TriageRequest(BaseModel):
    """Payload for intent classification and prompt triage."""

    model_config = ConfigDict(extra="ignore")

    query: str = Field(..., min_length=1, description="Raw user prompt string")


class TriageResponse(BaseModel):
    """Intent triage result."""

    model_config = ConfigDict(extra="ignore")

    query: str
    intent: str


@router.post(
    "/execute",
    response_model=FullWorkflowResponse,
    summary="Execute end-to-end multi-agent household resilience workflow DAG",
)
async def execute_workflow(
    request: FullWorkflowRequest,
    storage: StorageService = Depends(get_storage_service),
    router_agent: SupervisorRouterAgent = Depends(get_router_agent),
) -> FullWorkflowResponse:
    """Execute end-to-end workflow DAG across sentinel, chrono, IAQ, and impact ledger agents.

    Args:
        request: FullWorkflowRequest containing family, activities, and optional room audit.
        storage: Injected storage service.
        router_agent: Injected supervisor router agent.

    Returns:
        FullWorkflowResponse with forecast, plan, IAQ recommendations, and signed receipt.
    """
    await storage.save_family(request.family)
    forecast, plan, iaq_rec, receipt = await router_agent.execute_full_household_workflow(
        family=request.family,
        activities=request.activities,
        room_audit=request.room_audit,
    )
    await storage.save_receipt(receipt)
    return FullWorkflowResponse(
        forecast=forecast,
        plan=plan,
        iaq_recommendation=iaq_rec,
        receipt=receipt,
    )


@router.post(
    "/triage",
    response_model=TriageResponse,
    summary="Triage user intent and route to specialized agent handler",
)
def triage_intent(
    request: TriageRequest,
    router_agent: SupervisorRouterAgent = Depends(get_router_agent),
) -> TriageResponse:
    """Classify user query and identify target agent handler.

    Args:
        request: TriageRequest containing user prompt.
        router_agent: Injected supervisor router agent.

    Returns:
        TriageResponse with classified intent.
    """
    intent = router_agent.triage_intent(request.query)
    return TriageResponse(query=request.query, intent=intent)


class HologramChatRequest(BaseModel):
    """Request payload for Prana Hologram Live Assistant voice and guidance interaction."""

    model_config = ConfigDict(extra="forbid")

    query: str = Field(..., min_length=1, max_length=1000, description="Spoken or typed user question")
    city: str = Field(default="New Delhi", max_length=100, description="Current city location")
    elder_mode: bool = Field(default=True, description="Enable simplified warm elder advice mode")
    language: str = Field(default="en", max_length=10, description="Target ISO language code (e.g. 'hi', 'ta', 'en')")
    voice_persona: str = Field(
        default="kore", max_length=20, description="Gemini Live voice persona: 'kore' or 'aoede'"
    )


class HologramChatResponse(BaseModel):
    """Response payload returned by Prana Hologram Live Assistant."""

    model_config = ConfigDict(extra="ignore")

    model_used: str
    city: str
    language: str
    voice_persona: str = "kore"
    spoken_audio_script: str
    audio_base64: str | None = None
    audio_format: str = "audio/wav"
    visual_state: str
    aura_color: str
    safe_window: str
    suggested_actions: list[str]


@router.post(
    "/hologram/chat",
    response_model=HologramChatResponse,
    summary="Prana 3D Hologram Live Assistant multimodal voice and elder guidance endpoint",
)
async def hologram_chat(
    request: HologramChatRequest,
    gemini: GeminiService = Depends(get_gemini_service),
) -> HologramChatResponse:
    """Invoke Prana 3D Hologram Live Assistant with Gemini Live Native Audio and RAG grounding.

    Args:
        request: HologramChatRequest containing query, city, language, and voice_persona.
        gemini: Injected GeminiService.

    Returns:
        HologramChatResponse with synthesized audio script, 24kHz audio_base64, visual state, and safe window.
    """
    clean_query = sanitize_user_input(request.query)
    guidance = await gemini.generate_hologram_elder_guidance(
        query=clean_query,
        city=request.city,
        elder_mode=request.elder_mode,
        language=request.language,
        voice_persona=request.voice_persona,
    )
    return HologramChatResponse(**guidance)
