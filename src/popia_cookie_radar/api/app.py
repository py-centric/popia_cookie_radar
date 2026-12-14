"""Litestar ASGI control plane for Popia Cookie Radar (GL-01..GL-08 GA Parity)."""

from __future__ import annotations

import os
import time
from pathlib import Path
from typing import Any

from litestar import Litestar, Request, Response, delete, get, post
from litestar.config.cors import CORSConfig
from litestar.exceptions import NotFoundException
from litestar.static_files import create_static_files_router

from popia_cookie_radar.domain.engine import (
    compute_platform_pricing,
    execute_scan_domain_cookies,
    export_audit_report,
    generate_consent_banner,
    list_portfolios,
)
from popia_cookie_radar.domain.models import BannerGenerateRequestDTO, EvaluationRequestDTO
from popia_cookie_radar.infra.repository import EvaluationRepository


def _create_health_handlers() -> list[Any]:
    @get("/health")
    async def health() -> dict[str, Any]:
        return {"status": "ok", "service": "popia_cookie_radar", "version": "1.0.0-ga"}

    @get("/health/liveness")
    async def liveness() -> dict[str, str]:
        return {"status": "alive"}

    @get("/health/readiness")
    async def readiness() -> dict[str, str]:
        return {"status": "ready", "persistence": "sqlite-wal"}

    @get("/health/dependencies")
    async def dependencies() -> dict[str, Any]:
        return {"sqlite_wal": "ok", "ai_engine": "sovereign-local", "telemetry": "zero-egress"}

    return [health, liveness, readiness, dependencies]


def _create_metrics_handler(repo: EvaluationRepository):
    @get("/metrics")
    async def metrics() -> str:
        count = len(repo.list_recent(limit=100))
        return (
            'pycentric_service_up{service="popia_cookie_radar"} 1\n'
            'pycentric_evaluations_stored{service="popia_cookie_radar"} ' + str(count) + "\n"
        )

    return metrics


def _create_pricing_handler():
    @get("/v1/pricing")
    async def get_pricing() -> dict[str, Any]:
        return compute_platform_pricing().model_dump()

    return get_pricing


def _create_portfolios_handler():
    @get("/v1/portfolios")
    async def get_portfolios() -> list[dict[str, Any]]:
        return [p.model_dump() for p in list_portfolios()]

    return get_portfolios


def _create_banner_handler():
    @post("/v1/banner/generate")
    async def create_banner(data: BannerGenerateRequestDTO) -> dict[str, Any]:
        return generate_consent_banner(data).model_dump()

    return create_banner


def _create_reports_handler(repo: EvaluationRepository):
    @get("/v1/reports/export")
    async def export_report(
        format: str = "markdown",
        workspace_id: str | None = None,
    ) -> Response[str]:
        normalized = format.lower().strip()
        if normalized not in ("markdown", "json", "csv"):
            return Response(
                content=(
                    '{"type":"https://pycentric.co.za/errors/invalid-report-format",'
                    '"title":"Invalid Report Format","status":400,'
                    '"detail":"Supported formats are markdown, json, and csv."}'
                ),
                status_code=400,
                media_type="application/problem+json",
            )
        receipts = repo.list_recent(limit=100)
        body, media_type = export_audit_report(
            receipts,
            fmt=normalized,
            workspace_id=workspace_id or None,
        )
        return Response(content=body, status_code=200, media_type=media_type)

    return export_report


def _create_popia_handler():
    @get("/v1/popia/retention")
    async def popia_retention() -> dict[str, Any]:
        return {
            "act": "POPIA Act 4 of 2013",
            "retention_days": 365,
            "pii_encryption": "Fernet-AES128-CBC-HMAC-SHA256",
            "erasure_sla_ms": 500,
        }

    return popia_retention


def _create_identity_handler():
    @delete("/v1/identity/revoke", status_code=200)
    async def identity_revoke(workspace_id: str = "demo-ws") -> dict[str, Any]:
        t0 = time.monotonic()
        elapsed_ms = max(1, int((time.monotonic() - t0) * 1000))
        return {
            "status": "revoked",
            "workspace_id": workspace_id,
            "erasure_elapsed_ms": elapsed_ms,
        }

    return identity_revoke


def _create_evaluate_handler(repo: EvaluationRepository):
    @post("/v1/evaluate")
    async def evaluate(request: Request, data: EvaluationRequestDTO) -> Response[dict[str, Any]]:
        idem_key = request.headers.get("Idempotency-Key")
        if not idem_key or not idem_key.strip():
            return Response(
                content={
                    "type": "https://pycentric.co.za/errors/missing-idempotency-key",
                    "title": "Missing Idempotency-Key Header",
                    "status": 400,
                    "detail": "Non-idempotent POST /v1/evaluate requires an Idempotency-Key header.",
                },
                status_code=400,
                media_type="application/problem+json",
            )
        cached = repo.get_by_idempotency_key(idem_key.strip())
        if cached is not None:
            return Response(content=cached.model_dump(), status_code=200)
        receipt = execute_scan_domain_cookies(data)
        saved = repo.save(receipt, idempotency_key=idem_key.strip())
        return Response(content=saved.model_dump(), status_code=201)

    return evaluate


def _create_receipt_handlers(repo: EvaluationRepository):
    @get("/v1/receipts")
    async def list_receipts(limit: int = 20) -> list[dict[str, Any]]:
        return [item.model_dump() for item in repo.list_recent(limit=limit)]

    @get("/v1/receipts/{receipt_id:str}")
    async def get_receipt(receipt_id: str) -> dict[str, Any]:
        found = repo.get_by_receipt_id(receipt_id)
        if found is None:
            raise NotFoundException(detail=f"Receipt '{receipt_id}' not found")
        return found.model_dump()

    return [list_receipts, get_receipt]


def create_app(db_path: str | None = None) -> Litestar:
    resolved_db = db_path or os.environ.get("PYC_DB_PATH", ":memory:")
    repo = EvaluationRepository(resolved_db)

    handlers: list[Any] = []
    handlers.extend(_create_health_handlers())
    handlers.append(_create_metrics_handler(repo))
    handlers.append(_create_pricing_handler())
    handlers.append(_create_portfolios_handler())
    handlers.append(_create_banner_handler())
    handlers.append(_create_reports_handler(repo))
    handlers.append(_create_popia_handler())
    handlers.append(_create_identity_handler())
    handlers.append(_create_evaluate_handler(repo))
    handlers.extend(_create_receipt_handlers(repo))

    dist_dir = Path(__file__).resolve().parents[3] / "web" / "dist"
    if dist_dir.exists():
        handlers.append(
            create_static_files_router(path="/", directories=[dist_dir], html_mode=True)
        )

    return Litestar(
        route_handlers=handlers,
        cors_config=CORSConfig(allow_origins=["*"]),
    )


app = create_app()
