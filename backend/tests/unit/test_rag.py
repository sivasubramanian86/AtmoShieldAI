"""Unit tests for the Agentic RAG scientific and regulatory retrieval engine."""

import pytest

from backend.app.services.rag_service import (
    AgenticRagEngine,
    get_rag_engine,
)


@pytest.mark.asyncio
async def test_rag_engine_initialization() -> None:
    """Verify default singleton RAG engine instance contains verified scientific chunks."""
    engine = get_rag_engine()
    assert len(engine._corpus) >= 6
    assert any(c.domain == "meteorology" for c in engine._corpus)
    assert any(c.domain == "dosimetry" for c in engine._corpus)
    assert any(c.domain == "diy_filtration" for c in engine._corpus)


@pytest.mark.asyncio
async def test_rag_retrieval_by_keyword() -> None:
    """Verify retrieval of boundary layer inversion chunks for meteorological query."""
    engine = AgenticRagEngine()
    results = engine.retrieve("thermal inversion boundary layer height lid", domain="meteorology", top_k=2)
    assert len(results) >= 1
    assert "Inversion" in results[0]["title"]
    assert results[0]["relevance_score"] > 0
    assert "citation" in results[0]


@pytest.mark.asyncio
async def test_rag_retrieval_by_dosimetry() -> None:
    """Verify retrieval of ICRP 66 and cigarette equivalence knowledge."""
    engine = AgenticRagEngine()
    results = engine.retrieve("ICRP pediatric alveolar minute ventilation", domain="dosimetry", top_k=2)
    assert len(results) >= 1
    assert "ICRP" in results[0]["title"] or "Berkeley Earth" in results[0]["title"]


@pytest.mark.asyncio
async def test_rag_retrieval_by_diy_filtration() -> None:
    """Verify retrieval of Corsi-Rosenthal box CADR and shroud physics."""
    engine = AgenticRagEngine()
    results = engine.retrieve("Corsi Rosenthal CADR shroud box fan", domain="diy_filtration", top_k=1)
    assert len(results) == 1
    assert "Corsi-Rosenthal" in results[0]["title"]
    assert "MERV-13" in results[0]["content"]


@pytest.mark.asyncio
async def test_rag_retrieval_fallback() -> None:
    """Verify fallback response when query has zero keyword match."""
    engine = AgenticRagEngine()
    results = engine.retrieve("xyz12345nonexistenttoken987654321", top_k=1)
    assert len(results) == 1
    assert results[0]["relevance_score"] == 1.0


@pytest.mark.asyncio
async def test_rag_retrieval_phytoremediation_and_dermatology() -> None:
    """Verify retrieval of phytoremediation plants and skin/mucosal barrier protection."""
    engine = AgenticRagEngine()
    bio_results = engine.retrieve("snake plant areca palm nocturnal oxygen CAM", domain="phytoremediation", top_k=1)
    assert len(bio_results) == 1
    assert "NASA Clean Air" in bio_results[0]["title"]
    assert "Sansevieria" in bio_results[0]["content"]

    derm_results = engine.retrieve(
        "ceramide moisturizer eye drops jal neti mucosal", domain="dermatology_mucosal", top_k=1
    )
    assert len(derm_results) == 1
    assert "Dermatological" in derm_results[0]["title"]
    assert "ceramide" in derm_results[0]["content"]
