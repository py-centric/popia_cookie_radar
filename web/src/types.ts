export type ThemeMode = "dark" | "light" | "high-contrast";

export type NavView =
  | "overview"
  | "scanner"
  | "scorecard"
  | "vault"
  | "banner"
  | "reports"
  | "settings";

export type CookieCategory =
  | "strictly_necessary"
  | "functional"
  | "analytics"
  | "marketing";

export type DpoRole =
  | "Information Officer (Admin)"
  | "Deputy DPO (Auditor)"
  | "Privacy Counsel (Read-Only)";

export interface CookieFinding {
  name: string;
  provider: string;
  domain: string;
  category: CookieCategory;
  pre_consent_violation: boolean;
  expiry_days: number;
  transfer_jurisdiction: string;
  popia_section: string;
  purpose: string;
}

export interface PopiaScorecard {
  section_11_consent: number;
  section_19_security: number;
  section_51_paia: number;
  section_72_transborder: number;
  overall_score: number;
}

export interface ReceiptItem {
  venture: string;
  action: string;
  workspace_id: string;
  target_ref: string;
  status: string;
  risk_score: number;
  estimated_value_zar_cents: number;
  estimated_savings_zar_cents: number;
  findings: string[];
  cookies_detected: CookieFinding[];
  popia_scorecard: PopiaScorecard;
  remediation_actions: string[];
  sha256_receipt: string;
  generated_at: string;
}

export interface Portfolio {
  workspace_id: string;
  organization_name: string;
  sector: string;
  information_officer: string;
  reg_number: string;
  domains: string[];
}

export interface BannerToggle {
  id: CookieCategory;
  label: string;
  description: string;
  required: boolean;
  default_enabled: boolean;
}

export interface BannerResponse {
  workspace_id: string;
  organization_name: string;
  domain: string;
  zero_prechecked_optional_verified: boolean;
  popia_section_11_compliant: boolean;
  toggles: BannerToggle[];
  config_json: Record<string, unknown>;
  embed_snippet_html: string;
  generated_at: string;
}

export interface RetentionPolicy {
  act: string;
  retention_days: number;
  pii_encryption: string;
  erasure_sla_ms: number;
}

export interface HealthDependencies {
  sqlite_wal: string;
  ai_engine: string;
  telemetry: string;
}
