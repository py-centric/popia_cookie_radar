"""FastMCP-compatible tool definitions for POPIA Cookie Radar."""

from __future__ import annotations

from typing import Any

from popia_cookie_radar.domain.engine import compute_platform_pricing, execute_scan_domain_cookies
from popia_cookie_radar.domain.models import EvaluationRequestDTO


def list_mcp_tools() -> list[dict[str, str]]:
    return [
        {
            "name": "popia_cookie_radar_scan_domain_cookies",
            "description": "Audits SME websites for unconsented third-party trackers, missing PAIA Section 51 manuals, and offshore cookie leaks, emitting a lightweight consent banner config.",
        },
        {
            "name": "popia_cookie_radar_get_pricing",
            "description": "Return canonical integer ZAR-cent pricing tier.",
        },
    ]


def invoke_mcp_tool(name: str, arguments: dict[str, Any]) -> dict[str, Any]:
    if name == "popia_cookie_radar_get_pricing":
        return compute_platform_pricing().model_dump()
    if name == "popia_cookie_radar_scan_domain_cookies":
        req = EvaluationRequestDTO(**arguments)
        return execute_scan_domain_cookies(req).model_dump()
    raise ValueError(f"Unknown MCP tool: {name}")
