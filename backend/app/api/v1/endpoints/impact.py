"""Impact ledger and cryptographically verified receipt endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Path, status
from pydantic import BaseModel, ConfigDict, Field

from backend.app.agents.impact_ledger_agent import DeterministicImpactLedgerAgent
from backend.app.models.domain.impact import VerifiedImpactReceipt
from backend.app.models.domain.routine import RoutineOptimizationPlan
from backend.app.services.storage_service import StorageService, get_storage_service

router = APIRouter()


class ReceiptIssueRequest(BaseModel):
    """Payload for issuing a cryptographically verified impact receipt."""

    model_config = ConfigDict(extra="ignore")

    family_id: str = Field(..., description="Target family identifier")
    plan: RoutineOptimizationPlan = Field(..., description="Verified optimization plan")


@router.post(
    "/receipt",
    response_model=VerifiedImpactReceipt,
    status_code=status.HTTP_201_CREATED,
    summary="Issue and persist cryptographically hashed impact receipt",
)
async def issue_impact_receipt(
    request: ReceiptIssueRequest,
    storage: StorageService = Depends(get_storage_service),
) -> VerifiedImpactReceipt:
    """Generate tamper-evident impact receipt with SHA-256 cryptographic verification.

    Args:
        request: Receipt request payload.
        storage: Injected storage service.

    Returns:
        Signed VerifiedImpactReceipt.

    Raises:
        HTTPException: If the family profile is not registered (404).
    """
    family = await storage.get_family(request.family_id)
    if not family:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Family profile '{request.family_id}' not found.",
        )

    receipt = DeterministicImpactLedgerAgent.generate_receipt(
        family=family,
        plan=request.plan,
    )
    await storage.save_receipt(receipt)
    return receipt


@router.get(
    "/receipt/{receipt_id}",
    response_model=VerifiedImpactReceipt,
    summary="Retrieve verified impact receipt by unique cryptographic identifier",
)
async def get_impact_receipt(
    receipt_id: str = Path(..., description="Unique receipt identifier"),
    storage: StorageService = Depends(get_storage_service),
) -> VerifiedImpactReceipt:
    """Retrieve saved impact certificate.

    Args:
        receipt_id: Receipt identifier.
        storage: Injected storage service.

    Returns:
        VerifiedImpactReceipt instance.

    Raises:
        HTTPException: If receipt is not found (404).
    """
    receipt = await storage.get_receipt(receipt_id)
    if not receipt:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Impact receipt '{receipt_id}' not found.",
        )
    return receipt
