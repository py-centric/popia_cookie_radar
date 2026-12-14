import React, { useState } from "react";
import type { BannerResponse, Portfolio } from "../types";
import { CheckCircleIcon, CopyIcon, ShieldIcon } from "./Icons";

interface BannerGeneratorViewProps {
  portfolio: Portfolio;
  onNotify: (msg: string) => void;
}

export function BannerGeneratorView({ portfolio, onNotify }: BannerGeneratorViewProps) {
  const defaultDomain = (portfolio.domains[0] || "https://portal.kalaharifinserv.co.za").replace(
    /^https?:\/\//,
    ""
  );
  const [orgName, setOrgName] = useState<string>(portfolio.organization_name);
  const [domain, setDomain] = useState<string>(defaultDomain);
  const [dpoEmail, setDpoEmail] = useState<string>(`privacy@${defaultDomain}`);
  const [paiaUrl, setPaiaUrl] = useState<string>("/paia-section-51-manual.pdf");
  const [accentHex, setAccentHex] = useState<string>("#5B21B6");
  const [includeGdpr, setIncludeGdpr] = useState<boolean>(true);
  const [generating, setGenerating] = useState<boolean>(false);
  const [result, setResult] = useState<BannerResponse | null>(null);

  // Interactive preview state strictly initializes all optional toggles to FALSE (POPIA Sec 11)
  const [previewChoices, setPreviewChoices] = useState<Record<string, boolean>>({
    strictly_necessary: true,
    functional: false,
    analytics: false,
    marketing: false,
  });

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await fetch("/v1/banner/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspace_id: portfolio.workspace_id,
          organization_name: orgName,
          domain,
          information_officer_email: dpoEmail,
          paia_manual_url: paiaUrl,
          accent_hex: accentHex,
          include_gdpr_overlay: includeGdpr,
        }),
      });
      if (!res.ok) throw new Error("Failed to generate consent banner");
      const data: BannerResponse = await res.json();
      setResult(data);
      setPreviewChoices({
        strictly_necessary: true,
        functional: false,
        analytics: false,
        marketing: false,
      });
      onNotify("Generated POPIA Section 11 banner with zero pre-checked optional toggles.");
    } catch {
      onNotify("Banner generator API unavailable; verify Litestar server on :8000.");
    } finally {
      setGenerating(false);
    }
  }

  function copySnippet() {
    if (!result) return;
    navigator.clipboard?.writeText(result.embed_snippet_html).catch(() => {});
    onNotify("Copied zero-dependency HTML/JS embed snippet to clipboard.");
  }

  return (
    <div className="view-stack">
      <div className="page-header">
        <div>
          <p className="eyebrow">POPIA SECTION 11 & GDPR CONSENT ENGINEERING</p>
          <h1 className="page-title">Banner & Consent Policy Generator</h1>
          <p className="page-subtitle">
            Zero pre-checked optional toggles enforced at schema, API, and runtime levels.
          </p>
        </div>
        <span className="status-badge badge-pass">
          <CheckCircleIcon size={14} />
          <span>Zero Pre-Checked Optional Enforced</span>
        </span>
      </div>

      <div className="two-col-grid">
        <section className="card" aria-label="Banner Policy Configuration">
          <h2 className="card-title">Policy & Brand Parameters</h2>
          <form className="stack-form" onSubmit={handleGenerate}>
            <div className="field">
              <label htmlFor="bn-org">Legal Entity / Responsible Party</label>
              <input
                id="bn-org"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="bn-domain">Production Domain</label>
              <input
                id="bn-domain"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="bn-email">Information Officer Contact Email</label>
              <input
                id="bn-email"
                type="email"
                value={dpoEmail}
                onChange={(e) => setDpoEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-row-2">
              <div className="field">
                <label htmlFor="bn-paia">PAIA Section 51 Manual URL</label>
                <input
                  id="bn-paia"
                  value={paiaUrl}
                  onChange={(e) => setPaiaUrl(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="bn-accent">Brand Accent Hex</label>
                <input
                  id="bn-accent"
                  value={accentHex}
                  onChange={(e) => setAccentHex(e.target.value)}
                />
              </div>
            </div>

            <label className="check-label">
              <input
                type="checkbox"
                checked={includeGdpr}
                onChange={(e) => setIncludeGdpr(e.target.checked)}
              />
              <span>Include EU GDPR Article 7 dual-jurisdiction disclosures</span>
            </label>

            <button
              type="submit"
              className="btn-primary"
              disabled={generating}
              data-testid="generate-banner-btn"
            >
              <ShieldIcon size={16} />
              <span>{generating ? "Generating Config..." : "Generate Compliant Banner"}</span>
            </button>
          </form>
        </section>

        <section className="card" aria-label="Live Consent Banner Preview">
          <div className="card-header">
            <div>
              <h2 className="card-title">Live Consent Shield Preview</h2>
              <p className="card-subtitle">
                All non-essential categories default strictly to OFF until explicit user opt-in
              </p>
            </div>
          </div>

          <div className="banner-preview-box">
            <div className="banner-preview-header">
              <strong>{orgName} - Privacy & Cookie Preferences</strong>
              <span className="meta-chip">POPIA Sec 11</span>
            </div>
            <p className="banner-preview-copy">
              We use strictly necessary cookies for session security and consent proof. Optional
              analytics and marketing cookies remain disabled unless you explicitly enable them.
              Review our PAIA Section 51 Manual ({paiaUrl}) or contact {dpoEmail}.
            </p>

            <div className="toggle-list">
              {(
                result?.toggles ?? [
                  {
                    id: "strictly_necessary",
                    label: "Strictly Necessary",
                    description: "Authentication, CSRF security, and consent proof storage.",
                    required: true,
                    default_enabled: true,
                  },
                  {
                    id: "functional",
                    label: "Functional Preferences",
                    description: "Language and accessibility contrast preferences.",
                    required: false,
                    default_enabled: false,
                  },
                  {
                    id: "analytics",
                    label: "Analytics & Performance",
                    description: "Aggregated reliability telemetry (opt-in only).",
                    required: false,
                    default_enabled: false,
                  },
                  {
                    id: "marketing",
                    label: "Marketing & Attribution",
                    description: "Cross-domain behavioral advertising (opt-in only).",
                    required: false,
                    default_enabled: false,
                  },
                ]
              ).map((toggle) => (
                <div key={toggle.id} className="toggle-row">
                  <div>
                    <div className="toggle-label">
                      <strong>{toggle.label}</strong>
                      {toggle.required ? (
                        <span className="meta-chip">Always Active</span>
                      ) : (
                        <span className="meta-chip">Default: OFF</span>
                      )}
                    </div>
                    <p className="toggle-desc">{toggle.description}</p>
                  </div>
                  <input
                    type="checkbox"
                    aria-label={toggle.label}
                    checked={Boolean(previewChoices[toggle.id])}
                    disabled={toggle.required}
                    onChange={(e) =>
                      setPreviewChoices((prev) => ({
                        ...prev,
                        [toggle.id]: e.target.checked,
                      }))
                    }
                  />
                </div>
              ))}
            </div>

            <div className="banner-preview-actions">
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() =>
                  setPreviewChoices({
                    strictly_necessary: true,
                    functional: false,
                    analytics: false,
                    marketing: false,
                  })
                }
              >
                Reject Optional
              </button>
              <button
                type="button"
                className="btn-primary btn-sm"
                onClick={() => onNotify("Preview consent choice validated (no pre-checked defaults).")}
              >
                Save Preferences
              </button>
            </div>
          </div>
        </section>
      </div>

      {result ? (
        <section className="card" aria-label="Generated Embed Code">
          <div className="card-header">
            <div>
              <h2 className="card-title">Zero-Dependency Embed Snippet</h2>
              <p className="card-subtitle">
                Verified zero_prechecked_optional={String(result.zero_prechecked_optional_verified)}{" "}
                | Generated {result.generated_at.slice(0, 19)}Z
              </p>
            </div>
            <button type="button" className="btn-secondary btn-sm" onClick={copySnippet}>
              <CopyIcon size={14} />
              <span>Copy Embed HTML</span>
            </button>
          </div>
          <pre className="code-block">
            <code>{result.embed_snippet_html}</code>
          </pre>
        </section>
      ) : null}
    </div>
  );
}
