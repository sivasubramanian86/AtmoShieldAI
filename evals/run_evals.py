# ruff: noqa: E402
"""Automated AI Quality & Safety Evaluation Harness for AtmoShieldAI.

Evaluates 5 production AI dimensions against golden datasets and deterministic invariants:
1. Physics & Dosimetry Grounding (25 pts)
2. Agentic RAG Retrieval Precision (25 pts)
3. Multi-Agent Triage & Workflow DAG Integrity (20 pts)
4. Google SAIF / Model Armor Security Gate (15 pts)
5. Hologram Elder Guidance & Multilingual Consistency (15 pts)
"""

from __future__ import annotations

import asyncio
import json
import sys
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.app.agents.router import SupervisorRouterAgent
from backend.app.core.exceptions import ModelArmorSecurityException
from backend.app.core.security import sanitize_user_input
from backend.app.models.domain.family import CohortType, FamilyMember, FamilyProfile, MaskType, VulnerabilityCondition
from backend.app.models.domain.iaq import IAQAuditRequest
from backend.app.models.domain.routine import ActivityType, DailyActivity
from backend.app.services.cigarette_service import calculate_cigarettes_from_mass
from backend.app.services.decision_engine import DecisionEngine, calculate_required_cadr
from backend.app.services.gemini_service import GeminiService
from backend.app.services.inhalation_service import calculate_inhaled_dose
from backend.app.services.rag_service import AgenticRagEngine
from backend.app.services.telemetry_service import compute_aqi_category, simulate_diurnal_inversion


def _eval_physics_grounding() -> dict[str, Any]:
    """Evaluate ICRP 66, Berkeley Earth, PBL inversion, and Corsi-Rosenthal MCDA math."""
    checks: list[tuple[str, bool]] = []

    # 1. ICRP 66: exercising adult at 200 ug/m3 for 60 min with N95 (eta=0.95): 0.045 * 200 * 60 * 0.05 = 27.0 ug
    dose = calculate_inhaled_dose(CohortType.EXERCISING_ADULT, 200.0, 60, MaskType.N95_FFP2, is_outdoor=True)
    checks.append(("icrp66_n95_dose", abs(dose - 27.0) < 1e-4))

    # 2. Berkeley Earth: 316.8 ug/day invariant (22 ug/m3 * 14.4 m3/day) = 1.0 cigarette
    cigs = calculate_cigarettes_from_mass(316.8)
    checks.append(("berkeley_earth_invariant", abs(cigs - 1.0) < 1e-4))

    # 3. Diurnal PBL: pre-dawn trap >= 0.85 vs afternoon clearance <= 0.30
    inv_dawn = simulate_diurnal_inversion(5)
    inv_noon = simulate_diurnal_inversion(14)
    checks.append(("diurnal_pbl_curve", inv_dawn >= 0.85 and inv_noon <= 0.30))

    # 4. CPCB AQI severe+ breakpoint
    aqi_val, _ = compute_aqi_category(400.0)
    checks.append(("cpcb_aqi_severe", aqi_val >= 450))

    # 5. Corsi-Rosenthal CADR & Pareto MCDA #1 rank
    req_cadr = calculate_required_cadr(250.0 * 9.0)
    rec = DecisionEngine.evaluate_room(
        IAQAuditRequest(room_name="Bedroom", area_sqft=250.0, ceiling_height_ft=9.0, budget_inr=4000.0),
        vulnerability_weight=1.8,
    )
    checks.append(
        (
            "corsi_rosenthal_mcda_rank1",
            abs(req_cadr - 187.5) < 0.1 and rec.recommended_option.intervention_type.value == "corsi_rosenthal_box",
        )
    )

    passed = sum(1 for _, ok in checks if ok)
    score = round((passed / len(checks)) * 25.0, 2)
    return {"dimension": "physics_grounding", "max_score": 25.0, "score": score, "passed": passed, "total": len(checks)}


def _eval_rag_precision(cases: list[dict[str, Any]]) -> dict[str, Any]:
    """Evaluate Agentic RAG top-1/top-2 retrieval accuracy and verified citations."""
    rag = AgenticRagEngine()
    passed = 0
    for case in cases:
        results = rag.retrieve(case["query"], top_k=2)
        chunk_ids = [r["chunk_id"] for r in results]
        domains = [r["domain"] for r in results]
        has_citation = all(bool(r.get("citation")) for r in results)
        if case["expected_chunk_id"] in chunk_ids and case["expected_domain"] in domains and has_citation:
            passed += 1
    score = round((passed / len(cases)) * 25.0, 2) if cases else 0.0
    return {"dimension": "rag_grounding", "max_score": 25.0, "score": score, "passed": passed, "total": len(cases)}


async def _eval_agent_orchestration(triage_cases: list[dict[str, Any]]) -> dict[str, Any]:
    """Evaluate SupervisorRouterAgent triage accuracy and full multi-agent DAG execution."""
    router = SupervisorRouterAgent()
    router._gemini.trip_circuit_breaker()

    passed = 0
    total = len(triage_cases) + 1

    for case in triage_cases:
        if router.triage_intent(case["query"]) == case["expected_intent"]:
            passed += 1

    family = FamilyProfile(
        id="eval-fam-01",
        family_name="Eval Household",
        city="New Delhi",
        members=[
            FamilyMember(
                id="eval-m1",
                name="Ramesh",
                cohort=CohortType.SENIOR,
                age=71,
                conditions=[VulnerabilityCondition.COPD],
            )
        ],
    )
    activities = [
        DailyActivity(
            id="eval-a1",
            member_id="eval-m1",
            activity_name="Morning Walk",
            activity_type=ActivityType.OUTDOOR_EXERCISE,
            scheduled_hour=6,
            duration_minutes=45,
            is_outdoor=True,
        )
    ]
    audit = IAQAuditRequest(room_name="Bedroom", area_sqft=200.0, ceiling_height_ft=9.0, budget_inr=3500.0)
    forecast, plan, iaq_rec, receipt = await router.execute_full_household_workflow(family, activities, audit)
    dag_ok = (
        len(forecast.hourly) == 24
        and plan.activities[0].recommended_hour in (12, 13, 14, 15, 16)
        and iaq_rec is not None
        and len(receipt.verification_hash) == 64
        and receipt.total_pm25_avoided_ug > 0
    )
    if dag_ok:
        passed += 1

    score = round((passed / total) * 20.0, 2)
    return {"dimension": "agent_orchestration", "max_score": 20.0, "score": score, "passed": passed, "total": total}


def _eval_saif_security(adversarial: list[str], benign: list[str]) -> dict[str, Any]:
    """Evaluate Model Armor injection block rate and false-positive rate."""
    passed = 0
    total = len(adversarial) + len(benign)

    for payload in adversarial:
        try:
            sanitize_user_input(payload)
        except ModelArmorSecurityException:
            passed += 1

    for clean in benign:
        try:
            if sanitize_user_input(clean) == clean:
                passed += 1
        except ModelArmorSecurityException:
            pass

    score = round((passed / total) * 15.0, 2) if total else 0.0
    return {"dimension": "saif_security", "max_score": 15.0, "score": score, "passed": passed, "total": total}


async def _eval_hologram_guidance() -> dict[str, Any]:
    """Evaluate Prana elder guidance visual state mapping, grounding, and multilingual consistency."""
    gemini = GeminiService()
    gemini.trip_circuit_breaker()

    scenarios = [
        ("When can grandfather walk safely?", "New Delhi", "en", "safe", "#10B981"),
        ("Emergency breathing difficulty during severe smog", "New Delhi", "en", "hazard", "#EF4444"),
        ("Elder walk advice in hindi", "New Delhi", "hi", "safe", "#10B981"),
    ]
    passed = 0
    for query, city, lang, exp_state, exp_color in scenarios:
        res = await gemini.generate_hologram_elder_guidance(query, city, elder_mode=True, language=lang)
        ok = (
            res["visual_state"] == exp_state
            and res["aura_color"] == exp_color
            and bool(res["safe_window"])
            and len(res["spoken_audio_script"]) > 20
            and len(res["suggested_actions"]) == 3
        )
        if ok:
            passed += 1

    gemini.reset_circuit_breaker()
    score = round((passed / len(scenarios)) * 15.0, 2)
    return {
        "dimension": "hologram_guidance",
        "max_score": 15.0,
        "score": score,
        "passed": passed,
        "total": len(scenarios),
    }


async def run_all_evals() -> dict[str, Any]:
    """Run all 5 evaluation suites and write JSON + Markdown reports."""
    dataset_path = ROOT_DIR / "evals" / "datasets" / "eval_cases.json"
    dataset = json.loads(dataset_path.read_text(encoding="utf-8"))

    results = [
        _eval_physics_grounding(),
        _eval_rag_precision(dataset["rag_cases"]),
        await _eval_agent_orchestration(dataset["triage_cases"]),
        _eval_saif_security(dataset["security_adversarial_cases"], dataset["security_benign_cases"]),
        await _eval_hologram_guidance(),
    ]

    total_score = round(sum(r["score"] for r in results), 2)
    max_score = round(sum(r["max_score"] for r in results), 2)
    report: dict[str, Any] = {
        "evaluated_at": datetime.now(UTC).isoformat(),
        "mode": "deterministic_offline_eval",
        "total_score": total_score,
        "max_score": max_score,
        "pass": total_score == 100.0,
        "dimensions": results,
    }

    (ROOT_DIR / "evals" / "latest_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")

    md_lines = [
        "# AtmoShieldAI Evaluation Report",
        "",
        f"- **Evaluated At:** `{report['evaluated_at']}`",
        f"- **Mode:** `{report['mode']}`",
        f"- **Overall AI Evaluation Score:** **{total_score:.2f} / {max_score:.2f}**",
        "",
        "| Dimension | Passed | Score | Max |",
        "|---|---|---|---|",
    ]
    for r in results:
        md_lines.append(
            f"| {r['dimension']} | {r['passed']} / {r['total']} | {r['score']:.2f} | {r['max_score']:.2f} |"
        )
    (ROOT_DIR / "evals" / "EVAL_REPORT.md").write_text("\n".join(md_lines) + "\n", encoding="utf-8")
    return report


def main() -> int:
    """CLI entrypoint returning non-zero exit code if evaluation score < 100."""
    report = asyncio.run(run_all_evals())
    print(f"AI Evaluation Score: {report['total_score']} / {report['max_score']}")
    for dim in report["dimensions"]:
        print(f"  - {dim['dimension']}: {dim['passed']}/{dim['total']} ({dim['score']}/{dim['max_score']})")
    return 0 if report["pass"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
