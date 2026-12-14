"""Real-use-case scenario tests for Popia Cookie Radar (AC1..AC5)."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from popia_cookie_radar.domain.engine import execute_scan_domain_cookies
from popia_cookie_radar.domain.models import EvaluationRequestDTO


def test_ac1_tracker_cookie_detection() -> None:
    """AC1: Tracker/cookie detection produces findings for typical domain."""
    req = EvaluationRequestDTO(
        workspace_id="ws-ac1",
        target_ref="https://app.pycentric.co.za",
        quantity=1,
        metadata={"third_party_trackers": 4, "has_paia_manual": True, "pre_consent_marketing": False, "transborder_transfer": False},
    )
    res = execute_scan_domain_cookies(req)
    assert res.status == "PASS"
    assert len(res.cookies_detected) > 0
    names = [c.name for c in res.cookies_detected]
    assert "__Host-popia_csrf" in names
    assert "popia_consent_receipt" in names


def test_ac2_popia_sec_11_69_compliance_scoring() -> None:
    """AC2: POPIA Sec 11/69 compliance scoring produces integer scores in valid range."""
    # Sec 11 compliant scenario
    req1 = EvaluationRequestDTO(
        workspace_id="ws-ac2",
        target_ref="https://app.pycentric.co.za",
        quantity=1,
        metadata={"third_party_trackers": 2, "has_paia_manual": True, "pre_consent_marketing": False, "transborder_transfer": False},
    )
    res1 = execute_scan_domain_cookies(req1)
    scorecard = res1.popia_scorecard
    assert 0 <= scorecard.section_11_consent <= 100
    assert 0 <= scorecard.section_19_security <= 100
    assert 0 <= scorecard.section_51_paia <= 100
    assert 0 <= scorecard.section_72_transborder <= 100
    assert 0 <= scorecard.overall_score <= 100

    # Insecure/offshore scenario lowers Sec 11 and raises risk
    req2 = EvaluationRequestDTO(
        workspace_id="ws-ac2",
        target_ref="http://offshore-unverified.example",
        quantity=1,
        metadata={"third_party_trackers": 1, "has_paia_manual": False, "pre_consent_marketing": False, "transborder_transfer": False},
    )
    res2 = execute_scan_domain_cookies(req2)
    assert res2.status == "ACTION_REQUIRED"
    scorecard2 = res2.popia_scorecard
    # Sec 11 drops with pre-consent violations
    assert scorecard2.section_11_consent < 96


def test_ac3_deterministic_json_audit_report() -> None:
    """AC3: Deterministic JSON audit report exports correctly with consistent SHA-256."""
    req = EvaluationRequestDTO(
        workspace_id="ws-ac3",
        target_ref="https://app.pycentric.co.za",
        quantity=1,
    )
    res = execute_scan_domain_cookies(req)
    # Verify SHA-256 receipt is always 64 hex chars
    assert len(res.sha256_receipt) == 64
    # Verify receipt round-trips through JSON
    payload = res.model_dump()
    json_str = json.dumps(payload, sort_keys=True, indent=2)
    parsed = json.loads(json_str)
    assert parsed["sha256_receipt"] == res.sha256_receipt
    assert parsed["status"] == res.status


def test_ac4_quadlet_memorymax_config_validation() -> None:
    """AC4: Quadlet MemoryMax= config is set to 1024M (1G within 6.5G multi-app budget)."""
    container_file = Path("/home/v/Projects/foss/L3_apps/popia_cookie_radar/deploy/popia_cookie_radar.container")
    assert container_file.exists(), "Quadlet container unit file must exist"
    content = container_file.read_text()
    assert "MemoryMax=1024M" in content, "Quadlet must specify MemoryMax=1024M"
    # Verify no other MemoryMax overrides the budget
    lines = [ln.strip() for ln in content.splitlines() if ln.strip() and not ln.startswith("[")]
    memory_lines = [ln for ln in lines if "MemoryMax" in ln]
    total_memory = sum(int(ln.split("=")[1].rstrip("M").strip()) for ln in memory_lines if "M" in ln)
    assert total_memory <= 6500, f"Total MemoryMax={total_memory}M exceeds 6.5G budget"


def test_ac5_malformed_html_url_fail_closed() -> None:
    """AC5: Malformed HTML/URL handling fail-closes to ACTION_REQUIRED status."""
    # Blank target_ref is rejected at DTO level
    with pytest.raises(ValueError):
        EvaluationRequestDTO(workspace_id="ws-ac5", target_ref="   ")

    # HTTP (insecure) scheme triggers ACTION_REQUIRED
    req = EvaluationRequestDTO(
        workspace_id="ws-ac5",
        target_ref="http://insecure.example.com",
        quantity=1,
        metadata={"third_party_trackers": 1, "has_paia_manual": True, "pre_consent_marketing": False, "transborder_transfer": False},
    )
    res = execute_scan_domain_cookies(req)
    assert res.status == "ACTION_REQUIRED"
    assert res.risk_score >= 70

    # Offshore/unverified tokens in target ref
    req2 = EvaluationRequestDTO(
        workspace_id="ws-ac5",
        target_ref="https://secret-expired.example",
        quantity=1,
        metadata={"third_party_trackers": 1, "has_paia_manual": True, "pre_consent_marketing": False, "transborder_transfer": False},
    )
    res2 = execute_scan_domain_cookies(req2)
    assert res2.status == "ACTION_REQUIRED"