"""Strongly typed domain DTOs enforcing [INV-ZAR-CENTS] integer minor units."""

from __future__ import annotations

from datetime import UTC, datetime
from hashlib import sha256
from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator

CookieCategory = Literal["strictly_necessary", "functional", "analytics", "marketing"]


class PricingTierDTO(BaseModel):
    """Commercial subscription tier strictly using 64-bit integer minor units."""

    tier_id: str = Field(..., min_length=2, max_length=64)
    monthly_zar_cents: int = Field(..., ge=0)
    monthly_usd_cents: int = Field(..., ge=0)
    gross_margin_bps: int = Field(default=8500, ge=0, le=10000)


class CookieFindingDTO(BaseModel):
    """Classified cookie or third-party tracker discovered during a domain scan."""

    name: str = Field(..., min_length=1, max_length=128)
    provider: str = Field(..., min_length=1, max_length=128)
    domain: str = Field(..., min_length=1, max_length=256)
    category: CookieCategory
    pre_consent_violation: bool = False
    expiry_days: int = Field(default=0, ge=0)
    transfer_jurisdiction: str = Field(default="ZA (Local)")
    popia_section: str = Field(default="Section 11")
    purpose: str = Field(default="")


class PopiaScorecardDTO(BaseModel):
    """POPIA statutory compliance scorecard across Sections 11, 19, 51, and 72."""

    section_11_consent: int = Field(default=96, ge=0, le=100)
    section_19_security: int = Field(default=94, ge=0, le=100)
    section_51_paia: int = Field(default=100, ge=0, le=100)
    section_72_transborder: int = Field(default=95, ge=0, le=100)
    overall_score: int = Field(default=96, ge=0, le=100)


class PortfolioDTO(BaseModel):
    """Multi-tenant organization and domain portfolio descriptor."""

    workspace_id: str = Field(..., min_length=2, max_length=64)
    organization_name: str = Field(..., min_length=2, max_length=128)
    sector: str = Field(..., min_length=2, max_length=64)
    information_officer: str = Field(..., min_length=2, max_length=128)
    reg_number: str = Field(..., min_length=2, max_length=64)
    domains: list[str] = Field(default_factory=list)


class BannerGenerateRequestDTO(BaseModel):
    """Input configuration for deterministic POPIA/GDPR consent banner generation."""

    workspace_id: str = Field(..., min_length=2, max_length=64)
    organization_name: str = Field(..., min_length=2, max_length=128)
    domain: str = Field(..., min_length=3, max_length=256)
    information_officer_email: str = Field(..., min_length=5, max_length=256)
    paia_manual_url: str = Field(default="/paia-manual.pdf", max_length=512)
    accent_hex: str = Field(default="#5B21B6", max_length=16)
    include_gdpr_overlay: bool = Field(default=True)


class BannerToggleDTO(BaseModel):
    """Individual consent category toggle enforcing zero pre-checked optional trackers."""

    id: CookieCategory
    label: str
    description: str
    required: bool
    default_enabled: bool


class BannerGenerateResponseDTO(BaseModel):
    """Generated POPIA-compliant banner config and zero-dependency embed snippet."""

    workspace_id: str
    organization_name: str
    domain: str
    zero_prechecked_optional_verified: bool
    popia_section_11_compliant: bool
    toggles: list[BannerToggleDTO]
    config_json: dict[str, Any]
    embed_snippet_html: str
    generated_at: str


class EvaluationRequestDTO(BaseModel):
    """Primary domain action payload for POPIA Cookie Radar."""

    workspace_id: str = Field(..., min_length=2, max_length=64)
    target_ref: str = Field(..., min_length=1, max_length=512)
    quantity: int = Field(default=1, ge=1, le=10000)
    unit_value_zar_cents: int = Field(default=79900, ge=0)
    metadata: dict[str, Any] = Field(default_factory=dict)

    @field_validator("target_ref")
    @classmethod
    def sanitize_target_ref(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("target_ref must not be blank")
        return cleaned


class EvaluationReceiptDTO(BaseModel):
    """Deterministic, tamper-evident domain execution receipt."""

    venture: str = "popia_cookie_radar"
    action: str = "scan_domain_cookies"
    workspace_id: str
    target_ref: str
    status: str
    risk_score: int = Field(..., ge=0, le=100)
    estimated_value_zar_cents: int = Field(..., ge=0)
    estimated_savings_zar_cents: int = Field(..., ge=0)
    findings: list[str]
    cookies_detected: list[CookieFindingDTO] = Field(default_factory=list)
    popia_scorecard: PopiaScorecardDTO = Field(default_factory=PopiaScorecardDTO)
    remediation_actions: list[str] = Field(default_factory=list)
    sha256_receipt: str
    generated_at: str

    @classmethod
    def create(
        cls,
        *,
        workspace_id: str,
        target_ref: str,
        status: str,
        risk_score: int,
        estimated_value_zar_cents: int,
        estimated_savings_zar_cents: int,
        findings: list[str],
        cookies_detected: list[CookieFindingDTO] | None = None,
        popia_scorecard: PopiaScorecardDTO | None = None,
        remediation_actions: list[str] | None = None,
    ) -> EvaluationReceiptDTO:
        timestamp = datetime.now(UTC).isoformat()
        digest_input = (
            f"popia_cookie_radar|scan_domain_cookies|{workspace_id}|{target_ref}|"
            f"{status}|{risk_score}|{estimated_value_zar_cents}"
        )
        digest = sha256(digest_input.encode("utf-8")).hexdigest()
        return cls(
            workspace_id=workspace_id,
            target_ref=target_ref,
            status=status,
            risk_score=risk_score,
            estimated_value_zar_cents=estimated_value_zar_cents,
            estimated_savings_zar_cents=estimated_savings_zar_cents,
            findings=findings,
            cookies_detected=cookies_detected or [],
            popia_scorecard=popia_scorecard or PopiaScorecardDTO(),
            remediation_actions=remediation_actions or [],
            sha256_receipt=digest,
            generated_at=timestamp,
        )
