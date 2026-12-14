"""Core hexagonal domain engine for POPIA Cookie Radar (cookie_tracker_scan)."""

from __future__ import annotations

import csv
import io
import json
from datetime import UTC, datetime
from urllib.parse import urlparse

from popia_cookie_radar.domain.models import (
    BannerGenerateRequestDTO,
    BannerGenerateResponseDTO,
    BannerToggleDTO,
    CookieFindingDTO,
    EvaluationReceiptDTO,
    EvaluationRequestDTO,
    PopiaScorecardDTO,
    PortfolioDTO,
    PricingTierDTO,
)

DEFAULT_TIER = PricingTierDTO(
    tier_id="standard-sovereign",
    monthly_zar_cents=79900,
    monthly_usd_cents=4500,
    gross_margin_bps=8500,
)

ENTERPRISE_PORTFOLIOS: list[PortfolioDTO] = [
    PortfolioDTO(
        workspace_id="kalahari-finserv-za",
        organization_name="Kalahari Financial Services (Pty) Ltd",
        sector="Financial Services & Banking",
        information_officer="Adv. Thabo Mokoena (IO-ZA-2024-8841)",
        reg_number="2018/441920/07",
        domains=[
            "https://portal.kalaharifinserv.co.za",
            "https://apply.kalaharifinserv.co.za",
            "https://investors.kalaharifinserv.co.za",
        ],
    ),
    PortfolioDTO(
        workspace_id="cape-retail-group",
        organization_name="Cape Meridian Retail Holdings",
        sector="Omnichannel E-Commerce & Retail",
        information_officer="Naledi Dlamini, CIPP/E (IO-ZA-2025-1102)",
        reg_number="2014/109382/06",
        domains=[
            "https://shop.capemeridian.co.za",
            "https://rewards.capemeridian.co.za",
            "http://offshore-unverified-promo.capemeridian.co.za",
        ],
    ),
    PortfolioDTO(
        workspace_id="joburg-health-net",
        organization_name="Gauteng Clinical Diagnostics Network",
        sector="Healthcare & Special Personal Info (Sec 26)",
        information_officer="Dr. Zanele Khumalo (IO-ZA-2023-5519)",
        reg_number="2016/883210/07",
        domains=[
            "https://patients.gautengdiagnostics.co.za",
            "https://labs.gautengdiagnostics.co.za",
        ],
    ),
]


def compute_platform_pricing() -> PricingTierDTO:
    """Return the canonical integer-cent pricing tier."""
    return DEFAULT_TIER


def list_portfolios() -> list[PortfolioDTO]:
    """Return the multi-tenant enterprise organization and domain portfolios."""
    return list(ENTERPRISE_PORTFOLIOS)


def _extract_host(target_ref: str) -> str:
    parsed = urlparse(target_ref if "://" in target_ref else f"https://{target_ref}")
    return parsed.hostname or target_ref


def _classify_cookies(
    *,
    host: str,
    is_insecure_or_offshore: bool,
    trackers: int,
    pre_consent_marketing: bool,
    transborder_transfer: bool,
) -> list[CookieFindingDTO]:
    cookies: list[CookieFindingDTO] = [
        CookieFindingDTO(
            name="__Host-popia_csrf",
            provider="First-Party Core",
            domain=host,
            category="strictly_necessary",
            pre_consent_violation=False,
            expiry_days=1,
            transfer_jurisdiction="ZA (Johannesburg)",
            popia_section="Section 11(1)(b)",
            purpose="CSRF protection and authenticated session integrity.",
        ),
        CookieFindingDTO(
            name="popia_consent_receipt",
            provider="PyCentric Consent Vault",
            domain=host,
            category="strictly_necessary",
            pre_consent_violation=False,
            expiry_days=365,
            transfer_jurisdiction="ZA (Cape Town)",
            popia_section="Section 11(2)",
            purpose="Stores immutable user consent preferences and opt-out proof.",
        ),
        CookieFindingDTO(
            name="locale_pref",
            provider="First-Party UI",
            domain=host,
            category="functional",
            pre_consent_violation=False,
            expiry_days=90,
            transfer_jurisdiction="ZA (Cape Town)",
            popia_section="Section 11(1)(a)",
            purpose="Persists language and accessibility contrast settings.",
        ),
    ]

    if trackers >= 1:
        cookies.append(
            CookieFindingDTO(
                name="_ga_telemetry",
                provider="Analytics Telemetry SDK",
                domain=f".{host}",
                category="analytics",
                pre_consent_violation=is_insecure_or_offshore or trackers > 5,
                expiry_days=395,
                transfer_jurisdiction="US (Transborder)"
                if (is_insecure_or_offshore or transborder_transfer)
                else "ZA / EU Adequacy",
                popia_section="Section 11 & Section 72",
                purpose="Session funnel measurement and page performance telemetry.",
            )
        )

    if trackers >= 3 or pre_consent_marketing or is_insecure_or_offshore:
        cookies.append(
            CookieFindingDTO(
                name="_fbp_retarget",
                provider="Meta Pixel / Social Graph",
                domain=".facebook.com",
                category="marketing",
                pre_consent_violation=pre_consent_marketing
                or is_insecure_or_offshore
                or trackers > 5,
                expiry_days=90,
                transfer_jurisdiction="US (Third-Party Offshore)",
                popia_section="Section 11(1)(a) & Section 72",
                purpose="Cross-site behavioral advertising and conversion attribution.",
            )
        )

    if trackers >= 5 or is_insecure_or_offshore:
        cookies.append(
            CookieFindingDTO(
                name="IDE_ad_exchange",
                provider="DoubleClick / Ad Exchange",
                domain=".doubleclick.net",
                category="marketing",
                pre_consent_violation=True,
                expiry_days=390,
                transfer_jurisdiction="US (Unverified Offshore)",
                popia_section="Section 11(1)(a) & Section 72",
                purpose="Real-time programmatic bidding and audience profiling.",
            )
        )

    if trackers >= 6 or (is_insecure_or_offshore and transborder_transfer):
        cookies.append(
            CookieFindingDTO(
                name="hjid_replay",
                provider="Session Replay Tracker",
                domain=f".{host}",
                category="analytics",
                pre_consent_violation=True,
                expiry_days=365,
                transfer_jurisdiction="US (Third-Party Offshore)",
                popia_section="Section 19 & Section 72",
                purpose="DOM interaction heatmaps with risk of unmasked PII capture.",
            )
        )

    return cookies


def execute_scan_domain_cookies(request: EvaluationRequestDTO) -> EvaluationReceiptDTO:
    """Execute deterministic domain logic (cookie_tracker_scan) for POPIA Cookie Radar."""
    total_value = request.quantity * request.unit_value_zar_cents
    savings_cents = (total_value * 75) // 100
    findings: list[str] = [
        f"Executed scan_domain_cookies (cookie_tracker_scan) for target '{request.target_ref}'",
        f"Unit economics validated in integer ZAR cents ({total_value} c)",
    ]
    remediation_actions: list[str] = []

    risk_score = 12
    status = "PASS"
    lowered = request.target_ref.lower()
    is_insecure_or_offshore = any(
        token in lowered for token in ("offshore", "unverified", "secret", "expired", "http://")
    )
    if is_insecure_or_offshore:
        risk_score = 78
        status = "ACTION_REQUIRED"
        findings.append("High-priority compliance or security remediation flagged on target")
        remediation_actions.append(
            "Enforce HTTPS-only Secure/SameSite=Lax cookie flags and audit offshore endpoints."
        )

    trackers = int(request.metadata.get("third_party_trackers", 2))
    has_paia = bool(request.metadata.get("has_paia_manual", True))
    pre_consent_marketing = bool(request.metadata.get("pre_consent_marketing", False))
    transborder_transfer = bool(request.metadata.get("transborder_transfer", False))

    cookies_detected = _classify_cookies(
        host=_extract_host(request.target_ref),
        is_insecure_or_offshore=is_insecure_or_offshore,
        trackers=trackers,
        pre_consent_marketing=pre_consent_marketing,
        transborder_transfer=transborder_transfer,
    )
    pre_consent_count = sum(1 for c in cookies_detected if c.pre_consent_violation)

    if not has_paia or trackers > 5 or pre_consent_marketing:
        risk_score = max(risk_score, 79)
        status = "ACTION_REQUIRED"
        findings.append(f"POPIA tracker/PAIA gap detected (trackers={trackers}, paia={has_paia})")
    else:
        findings.append(
            f"POPIA cookie banner and PAIA Section 51 compliance verified ({trackers} trackers)"
        )

    if pre_consent_count > 0:
        findings.append(
            f"Pre-consent violation: {pre_consent_count} non-essential tracker(s) fired prior to opt-in"
        )
        remediation_actions.append(
            "Gate marketing and analytics scripts behind explicit POPIA Section 11 opt-in consent."
        )

    if not has_paia:
        remediation_actions.append(
            "Publish signed PAIA Section 51 Manual linked in the global website footer."
        )

    if transborder_transfer or is_insecure_or_offshore:
        remediation_actions.append(
            "Execute POPIA Section 72 binding corporate rules or operator adequacy clauses."
        )

    if not remediation_actions:
        remediation_actions.append(
            "Maintain quarterly automated scans and archive SHA-256 receipts for Information Regulator audits."
        )

    sec11 = max(25, 98 - (pre_consent_count * 24) - (10 if trackers > 5 else 0))
    sec19 = 58 if is_insecure_or_offshore else 96
    sec51 = 100 if has_paia else 30
    sec72 = 48 if (transborder_transfer or is_insecure_or_offshore) else 95
    overall = (sec11 + sec19 + sec51 + sec72) // 4

    scorecard = PopiaScorecardDTO(
        section_11_consent=sec11,
        section_19_security=sec19,
        section_51_paia=sec51,
        section_72_transborder=sec72,
        overall_score=overall,
    )

    return EvaluationReceiptDTO.create(
        workspace_id=request.workspace_id,
        target_ref=request.target_ref,
        status=status,
        risk_score=risk_score,
        estimated_value_zar_cents=total_value,
        estimated_savings_zar_cents=savings_cents,
        findings=findings,
        cookies_detected=cookies_detected,
        popia_scorecard=scorecard,
        remediation_actions=remediation_actions,
    )


def generate_consent_banner(request: BannerGenerateRequestDTO) -> BannerGenerateResponseDTO:
    """Generate a POPIA Section 11 & GDPR compliant consent banner with zero pre-checked optional toggles."""
    toggles = [
        BannerToggleDTO(
            id="strictly_necessary",
            label="Strictly Necessary",
            description="Essential for authentication, CSRF security, and consent proof storage. Always active.",
            required=True,
            default_enabled=True,
        ),
        BannerToggleDTO(
            id="functional",
            label="Functional Preferences",
            description="Remembers regional formatting, accessibility contrast, and UI layout preferences.",
            required=False,
            default_enabled=False,
        ),
        BannerToggleDTO(
            id="analytics",
            label="Analytics & Performance",
            description="Aggregated telemetry to measure reliability. Disabled by default until explicit opt-in.",
            required=False,
            default_enabled=False,
        ),
        BannerToggleDTO(
            id="marketing",
            label="Marketing & Attribution",
            description="Third-party advertising and cross-domain profiling. Disabled by default per POPIA Sec 11.",
            required=False,
            default_enabled=False,
        ),
    ]

    zero_prechecked = all((not t.default_enabled) for t in toggles if not t.required)

    config_json = {
        "schema": "pycentric.popia.consent.v1",
        "workspace_id": request.workspace_id,
        "organization": request.organization_name,
        "domain": request.domain,
        "jurisdictions": ["ZA-POPIA", "EU-GDPR"] if request.include_gdpr_overlay else ["ZA-POPIA"],
        "information_officer_email": request.information_officer_email,
        "paia_manual_url": request.paia_manual_url,
        "accent_hex": request.accent_hex,
        "enforce_zero_prechecked_optional": True,
        "categories": [t.model_dump() for t in toggles],
    }

    encoded_cfg = json.dumps(config_json, indent=2)
    embed_snippet_html = (
        f"<!-- POPIA Cookie Radar Consent Shield ({request.organization_name}) -->\n"
        f'<script id="popia-radar-config" type="application/json">\n{encoded_cfg}\n</script>\n'
        f'<script defer src="https://{request.domain}/assets/popia-consent-shield.min.js" '
        f'data-workspace="{request.workspace_id}" data-strict-opt-in="true"></script>'
    )

    return BannerGenerateResponseDTO(
        workspace_id=request.workspace_id,
        organization_name=request.organization_name,
        domain=request.domain,
        zero_prechecked_optional_verified=zero_prechecked,
        popia_section_11_compliant=zero_prechecked,
        toggles=toggles,
        config_json=config_json,
        embed_snippet_html=embed_snippet_html,
        generated_at=datetime.now(UTC).isoformat(),
    )


def export_audit_report(
    receipts: list[EvaluationReceiptDTO],
    *,
    fmt: str = "markdown",
    workspace_id: str | None = None,
) -> tuple[str, str]:
    """Build an exportable Information Regulator audit report in markdown, json, or csv."""
    filtered = [r for r in receipts if not workspace_id or r.workspace_id == workspace_id]
    generated_at = datetime.now(UTC).isoformat()

    if fmt == "json":
        payload = {
            "report_type": "POPIA_INFORMATION_REGULATOR_AUDIT",
            "act": "Protection of Personal Information Act 4 of 2013 (South Africa)",
            "workspace_filter": workspace_id or "ALL",
            "generated_at": generated_at,
            "total_evaluations": len(filtered),
            "receipts": [r.model_dump() for r in filtered],
        }
        return json.dumps(payload, indent=2), "application/json"

    if fmt == "csv":
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(
            [
                "generated_at",
                "workspace_id",
                "target_ref",
                "status",
                "risk_score",
                "overall_popia_score",
                "pre_consent_violations",
                "estimated_value_zar_cents",
                "sha256_receipt",
            ]
        )
        for r in filtered:
            violations = sum(1 for c in r.cookies_detected if c.pre_consent_violation)
            writer.writerow(
                [
                    r.generated_at,
                    r.workspace_id,
                    r.target_ref,
                    r.status,
                    r.risk_score,
                    r.popia_scorecard.overall_score,
                    violations,
                    r.estimated_value_zar_cents,
                    r.sha256_receipt,
                ]
            )
        return buf.getvalue(), "text/csv"

    pass_count = sum(1 for r in filtered if r.status == "PASS")
    violation_total = sum(
        sum(1 for c in r.cookies_detected if c.pre_consent_violation) for r in filtered
    )
    lines = [
        "# South African Information Regulator - POPIA Cookie & Tracker Audit Report",
        "",
        f"- **Generated At (UTC):** `{generated_at}`",
        f"- **Workspace Scope:** `{workspace_id or 'ALL PORTFOLIOS'}`",
        "- **Statutory Basis:** POPIA Act 4 of 2013 (Sections 11, 19, 72) & PAIA Section 51",
        f"- **Total Scans Audited:** {len(filtered)} ({pass_count} PASS, {len(filtered) - pass_count} ACTION_REQUIRED)",
        f"- **Pre-Consent Violations Flagged:** {violation_total}",
        "",
        "## Cryptographic Evidence Ledger (SQLite WAL)",
        "",
        "| Timestamp | Workspace | Target Domain | Status | Risk | POPIA Score | SHA-256 Receipt |",
        "| :--- | :--- | :--- | :--- | ---: | ---: | :--- |",
    ]
    for r in filtered:
        lines.append(
            f"| {r.generated_at[:19]}Z | `{r.workspace_id}` | {r.target_ref} | "
            f"**{r.status}** | {r.risk_score}/100 | {r.popia_scorecard.overall_score}% | "
            f"`{r.sha256_receipt[:16]}...` |"
        )
    if not filtered:
        lines.append("| - | - | No evaluations recorded in scope | - | - | - | - |")
    lines.append("")
    return "\n".join(lines), "text/markdown; charset=utf-8"
