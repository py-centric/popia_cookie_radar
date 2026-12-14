# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-10

### General Availability (GA) Release

This release marks the General Availability (GA) of popia_cookie_radar v1.0.0.

### Added
- Core hexagonal domain engine for POPIA Cookie Radar: SA SME PAIA and POPIA Cookie and Privacy-Notice Auto-Scanner Widget
- Litestar ASGI control plane with health, metrics, pricing, POPIA retention, and identity revocation endpoints
- SQLite WAL persistence layer with Idempotency-Key deduplication (RFC 7807)
- Typer CLI with doctor, pricing, and evaluate commands emitting machine-readable JSON
- FastMCP-compatible tool surface for AI agent integration
- Comprehensive test suite covering domain logic, API, persistence, CLI, and MCP surface

### Fixed
- Resolved C901 complexity violation in `create_app` function (refactored into modular handlers)
- Fixed ty type checking issue with Blender-specific visuals script

### Compliance
- Zero static analysis findings (ruff C901, radon, xenon, ty, bandit, gitleaks)
- Zero Unicode em-dash/en-dash violations
- MIT open-source license (OSI permissive)

### Version Bumps
- pc.toml: 0.1.0 -> 1.0.0
- pyproject.toml: 0.1.0 -> 1.0.0
- web/package.json: 0.1.0 -> 1.0.0
- src/popia_cookie_radar/__init__.py: 0.1.0 -> 1.0.0
