import type { DpoRole, Portfolio } from "../types";

export const DEFAULT_PORTFOLIOS: Portfolio[] = [
  {
    workspace_id: "kalahari-finserv-za",
    organization_name: "Kalahari Financial Services (Pty) Ltd",
    sector: "Financial Services & Banking",
    information_officer: "Adv. Thabo Mokoena (IO-ZA-2024-8841)",
    reg_number: "2018/441920/07",
    domains: [
      "https://portal.kalaharifinserv.co.za",
      "https://apply.kalaharifinserv.co.za",
      "https://investors.kalaharifinserv.co.za",
    ],
  },
  {
    workspace_id: "cape-retail-group",
    organization_name: "Cape Meridian Retail Holdings",
    sector: "Omnichannel E-Commerce & Retail",
    information_officer: "Naledi Dlamini, CIPP/E (IO-ZA-2025-1102)",
    reg_number: "2014/109382/06",
    domains: [
      "https://shop.capemeridian.co.za",
      "https://rewards.capemeridian.co.za",
      "http://offshore-unverified-promo.capemeridian.co.za",
    ],
  },
  {
    workspace_id: "joburg-health-net",
    organization_name: "Gauteng Clinical Diagnostics Network",
    sector: "Healthcare & Special Personal Info (Sec 26)",
    information_officer: "Dr. Zanele Khumalo (IO-ZA-2023-5519)",
    reg_number: "2016/883210/07",
    domains: [
      "https://patients.gautengdiagnostics.co.za",
      "https://labs.gautengdiagnostics.co.za",
    ],
  },
];

export const DPO_ROLES: DpoRole[] = [
  "Information Officer (Admin)",
  "Deputy DPO (Auditor)",
  "Privacy Counsel (Read-Only)",
];

export interface ScanPreset {
  label: string;
  target_ref: string;
  third_party_trackers: number;
  has_paia_manual: boolean;
  pre_consent_marketing: boolean;
  transborder_transfer: boolean;
}

export const SCAN_PRESETS: ScanPreset[] = [
  {
    label: "Compliant Banking Portal",
    target_ref: "https://portal.kalaharifinserv.co.za",
    third_party_trackers: 2,
    has_paia_manual: true,
    pre_consent_marketing: false,
    transborder_transfer: false,
  },
  {
    label: "Pre-Consent Violation (Retail)",
    target_ref: "https://shop.capemeridian.co.za",
    third_party_trackers: 7,
    has_paia_manual: false,
    pre_consent_marketing: true,
    transborder_transfer: true,
  },
  {
    label: "Offshore Unverified Endpoint",
    target_ref: "http://offshore-unverified-promo.capemeridian.co.za",
    third_party_trackers: 6,
    has_paia_manual: false,
    pre_consent_marketing: true,
    transborder_transfer: true,
  },
];

export const KEYBOARD_SHORTCUTS: Array<{ key: string; description: string }> = [
  { key: "1", description: "Navigate to Executive Radar Overview" },
  { key: "2", description: "Navigate to Live Domain Scanner" },
  { key: "3", description: "Navigate to POPIA Compliance Scorecard" },
  { key: "4", description: "Navigate to Evidence Receipt Vault" },
  { key: "5", description: "Navigate to Consent Banner Generator" },
  { key: "6", description: "Navigate to Regulator Audit Reports" },
  { key: "7", description: "Navigate to Workspace Settings & SLA" },
  { key: "t", description: "Cycle theme (Obsidian Dark / Daylight Ivory / High-Contrast AAA)" },
  { key: "?", description: "Open or close Keyboard Shortcuts dialog" },
  { key: "Esc", description: "Close active modal or dialog" },
];
