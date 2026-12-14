# POPIA Cookie Radar

**SA SME PAIA and POPIA Cookie and Privacy-Notice Auto-Scanner Widget**

Built by PyCentric (Open-Core MIT License, Layer 3 Venture, Wave 3).

## Overview
Audits SME websites for unconsented third-party trackers, missing PAIA Section 51 manuals, and offshore cookie leaks, emitting a lightweight consent banner config.

- **Reused Platform Engines:** WebCrawler, pc_popia_sar_portal, pc_product_analytics
- **Standard Sovereign Pricing:** R799/mo (`79900` ZAR cents) / $45/mo
- **7-Day Close GTM Wedge:** Instant free homepage POPIA score widget -> R799/mo auto-updating consent + PAIA badge.

## Quickstart
```bash
uv sync
uv run pytest --cov=src/popia_cookie_radar --cov-report=term-missing
uv run popia_cookie_radar doctor
uv run popia_cookie_radar evaluate --workspace-id acme --target-ref https://acme.co.za
```
