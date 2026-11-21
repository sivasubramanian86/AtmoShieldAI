"""Multi-Criteria Decision Analysis (MCDA) engine for indoor air quality mitigation."""

from backend.app.models.domain.iaq import (
    IAQAuditRequest,
    IAQInterventionOption,
    IAQRecommendation,
    InterventionType,
)

# Target Air Changes per Hour (ACH) for severe smog scenarios
_TARGET_ACH: float = 5.0


def calculate_required_cadr(volume_cuft: float, ach: float = _TARGET_ACH) -> float:
    """Calculate minimum Clean Air Delivery Rate (CADR in CFM).

    Formula:
        CADR (CFM) = (Volume in cu ft * ACH) / 60

    Args:
        volume_cuft: Enclosed room volume in cubic feet.
        ach: Target air changes per hour.

    Returns:
        Required CADR in cubic feet per minute rounded to one decimal place.
    """
    return round((volume_cuft * ach) / 60.0, 1)


def score_intervention(
    cadr_cfm: float,
    cost_inr: float,
    noise_dba: float,
    req_cadr: float,
    budget_inr: float,
    vulnerability_weight: float = 1.0,
) -> float:
    """Compute Multi-Attribute Utility Score for an intervention candidate.

    Formula:
        Score = w1*(CADR/req_CADR) - w2*(Cost/Budget) - w3*(Noise/60) + w4*Vulnerability

    Args:
        cadr_cfm: Clean air delivery rate in CFM.
        cost_inr: Total capital cost in INR.
        noise_dba: Operational acoustic noise level in dBA.
        req_cadr: Sized CADR requirement for the room.
        budget_inr: Maximum budget available in INR.
        vulnerability_weight: Multiplier reflecting clinical demographic risks.

    Returns:
        Computed utility score rounded to three decimal places.
    """
    w_cadr = 0.45
    w_cost = 0.30
    w_noise = 0.15
    w_vuln = 0.10

    cadr_ratio = min(2.0, cadr_cfm / max(1.0, req_cadr))
    cost_ratio = min(3.0, cost_inr / max(100.0, budget_inr))
    noise_ratio = min(2.0, noise_dba / 60.0)

    score = (w_cadr * cadr_ratio) - (w_cost * cost_ratio) - (w_noise * noise_ratio) + (w_vuln * vulnerability_weight)
    return round(score, 3)


class DecisionEngine:
    """Evaluates and ranks IAQ mitigation options deterministically."""

    @staticmethod
    def evaluate_room(audit: IAQAuditRequest, vulnerability_weight: float = 1.0) -> IAQRecommendation:
        """Evaluate room parameters and return ranked Pareto-optimal intervention options.

        Args:
            audit: Room audit request containing dimensions, draftiness, and budget.
            vulnerability_weight: Clinical vulnerability weight of room occupants.

        Returns:
            Complete IAQRecommendation including sorted options and top recommendation.
        """
        volume_cuft = audit.area_sqft * audit.ceiling_height_ft
        req_cadr = calculate_required_cadr(volume_cuft)
        baseline_pm25 = audit.current_pm25 if audit.current_pm25 is not None else 350.0

        candidates: list[IAQInterventionOption] = [
            IAQInterventionOption(
                intervention_type=InterventionType.CORSI_ROSENTHAL_BOX,
                title="DIY Corsi-Rosenthal Cube (4x MERV-13 Filters + 20-inch Box Fan)",
                estimated_cadr_cfm=320.0,
                cost_inr=3200.0,
                noise_dba=51.0,
                mcda_score=0.0,
                materials_bom=[
                    "1x 20-inch High-Velocity Box Fan",
                    "4x MERV-13 Pleated HVAC Filters (20x20x1 or 20x20x2)",
                    "1x Heavy-Duty Duct Tape Roll",
                    "1x Cardboard Shroud Ring (15-inch aperture for zero backflow)",
                ],
                assembly_steps=[
                    "Tape 4 filters into an open cube with arrows pointing inward toward the center.",
                    "Tape bottom cardboard floor piece firmly to seal airflow.",
                    "Seat 20-inch box fan facing upward; seal edges with duct tape.",
                    "Cut cardboard shroud with 15-inch center hole and mount on top face to boost laminar flow.",
                ],
            ),
            IAQInterventionOption(
                intervention_type=InterventionType.COMMERCIAL_HEPA,
                title="Commercial True-HEPA Smart Purifier (H13 Grade)",
                estimated_cadr_cfm=240.0,
                cost_inr=11500.0,
                noise_dba=42.0,
                mcda_score=0.0,
                materials_bom=["1x Pre-assembled True-HEPA H13 Smart Purifier", "1x Replacement filter cartridge"],
                assembly_steps=[
                    "Unbox unit and strip protective plastic from H13 HEPA barrel.",
                    "Position unit 18 inches away from walls in central living zone.",
                    "Power on in Auto-Boost mode during thermal inversion spikes.",
                ],
            ),
            IAQInterventionOption(
                intervention_type=InterventionType.WET_MOPPING_SEAL,
                title="Zero-Electric Wet-Mopping & Micro-Draft Weatherstripping",
                estimated_cadr_cfm=85.0,
                cost_inr=450.0,
                noise_dba=0.0,
                mcda_score=0.0,
                materials_bom=[
                    "Self-adhesive EPDM rubber foam weatherstripping tape (10m)",
                    "Microfiber mop with saline electrostatic wetting solution",
                    "Heavy cotton door sweep draft stopper",
                ],
                assembly_steps=[
                    "Apply EPDM foam weatherstrip along all window sash contacts.",
                    "Install door draft stopper at base of main entryway.",
                    "Perform wet electrostatic mopping twice daily (10:00 and 18:00) to suppress settled resuspension.",
                ],
            ),
            IAQInterventionOption(
                intervention_type=InterventionType.NASA_PLANT_CLUSTER,
                title="NASA Clean-Air Phyto-Remediation Cluster (Snake Plant + Areca Palm + Peace Lily)",
                estimated_cadr_cfm=45.0,
                cost_inr=1600.0,
                noise_dba=0.0,
                mcda_score=0.0,
                materials_bom=[
                    "2x Sansevieria Trifasciata (Snake Plant - nocturnal Crassulacean oxygenator)",
                    "1x Dypsis Lutescens (Areca Palm - particulate transpiration humectant)",
                    "1x Spathiphyllum (Peace Lily - VOC & benzene bio-absorber)",
                ],
                assembly_steps=[
                    "Place Snake Plants in bedroom for nighttime CO2 reduction and negative ion generation.",
                    "Position Areca Palm near living room window boundary.",
                    "Maintain soil moisture without overwatering to prevent mold spores.",
                ],
            ),
        ]

        # Calculate MCDA scores for all candidates
        for candidate in candidates:
            candidate.mcda_score = score_intervention(
                cadr_cfm=candidate.estimated_cadr_cfm,
                cost_inr=candidate.cost_inr,
                noise_dba=candidate.noise_dba,
                req_cadr=req_cadr,
                budget_inr=audit.budget_inr,
                vulnerability_weight=vulnerability_weight,
            )

        # Sort descending by MCDA score
        candidates.sort(key=lambda x: x.mcda_score, reverse=True)
        top_option = candidates[0]

        # Project reduction based on CADR delivery relative to required CADR
        reduction_ratio = min(0.92, (top_option.estimated_cadr_cfm / max(1.0, req_cadr)) * 0.75)
        projected_pct = round(reduction_ratio * 100.0, 1)

        return IAQRecommendation(
            room_name=audit.room_name,
            room_volume_cuft=volume_cuft,
            baseline_estimated_pm25=baseline_pm25,
            projected_pm25_reduction_pct=projected_pct,
            options=candidates,
            recommended_option=top_option,
        )
