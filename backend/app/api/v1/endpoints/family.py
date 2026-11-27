"""Household profile management endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Path, status

from backend.app.core.security import sanitize_user_input
from backend.app.models.domain.family import FamilyProfile
from backend.app.services.storage_service import StorageService, get_storage_service

router = APIRouter()


@router.post(
    "",
    response_model=FamilyProfile,
    status_code=status.HTTP_201_CREATED,
    summary="Register or update household family profile",
)
async def create_family_profile(
    family: FamilyProfile,
    storage: StorageService = Depends(get_storage_service),
) -> FamilyProfile:
    """Save or update family demographic and health profile.

    Args:
        family: FamilyProfile request entity.
        storage: Injected storage service.

    Returns:
        Persisted FamilyProfile.
    """
    sanitized_members = [
        m.model_copy(update={"name": sanitize_user_input(m.name, max_chars=120)}) for m in family.members
    ]
    clean_family = family.model_copy(
        update={
            "family_name": sanitize_user_input(family.family_name, max_chars=150),
            "city": sanitize_user_input(family.city, max_chars=100),
            "neighborhood": sanitize_user_input(family.neighborhood, max_chars=150),
            "members": sanitized_members,
        }
    )
    await storage.save_family(clean_family)
    return clean_family


@router.get(
    "/{family_id}",
    response_model=FamilyProfile,
    summary="Retrieve registered family profile by identifier",
)
async def get_family_profile(
    family_id: str = Path(..., description="Unique household identifier"),
    storage: StorageService = Depends(get_storage_service),
) -> FamilyProfile:
    """Retrieve family profile from storage.

    Args:
        family_id: Household ID.
        storage: Injected storage service.

    Returns:
        FamilyProfile instance.

    Raises:
        HTTPException: If family ID is not found (404).
    """
    family = await storage.get_family(family_id)
    if not family:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Family profile with ID '{family_id}' not found.",
        )
    return family
