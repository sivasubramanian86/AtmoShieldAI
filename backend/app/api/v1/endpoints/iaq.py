"""Indoor Air Quality (IAQ) and DIY intervention endpoints."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field

from backend.app.agents.iaq_physicist_agent import IndoorIAQPhysicistAgent, get_iaq_agent
from backend.app.core.security import sanitize_user_input
from backend.app.models.domain.iaq import IAQAuditRequest, IAQRecommendation

router = APIRouter()


class IAQAuditApiRequest(BaseModel):
    """Payload for room air exchange evaluation and DIY purifier sizing."""

    model_config = ConfigDict(extra="ignore")

    room_name: str = Field(default="Living Room", description="Name of the room")
    area_sqft: float = Field(gt=0.0, description="Floor area in square feet")
    ceiling_height_ft: float = Field(default=9.0, gt=0.0, description="Ceiling height in feet")
    draft_risk: str = Field(default="moderate", description="Perceived draftiness: low|moderate|high")
    budget_inr: float = Field(default=3000.0, ge=0.0, description="Available budget in INR")
    vulnerability_weight: float = Field(default=1.0, ge=0.5, description="Clinical demographic scaling")


@router.post(
    "/audit",
    response_model=IAQRecommendation,
    summary="Audit room dimensions and synthesize Pareto-optimal filtration options",
)
async def audit_room_iaq(
    request: IAQAuditApiRequest,
    iaq_agent: IndoorIAQPhysicistAgent = Depends(get_iaq_agent),
) -> IAQRecommendation:
    """Execute MCDA room sizing and DIY Corsi-Rosenthal bill of materials synthesis.

    Args:
        request: IAQ audit payload.
        iaq_agent: Injected IAQ physicist agent.

    Returns:
        Synthesized IAQRecommendation entity.
    """
    audit = IAQAuditRequest(
        room_name=sanitize_user_input(request.room_name, max_chars=120),
        area_sqft=request.area_sqft,
        ceiling_height_ft=request.ceiling_height_ft,
        draft_risk=request.draft_risk,
        budget_inr=request.budget_inr,
    )
    return await iaq_agent.audit_room(audit, vulnerability_weight=request.vulnerability_weight)
