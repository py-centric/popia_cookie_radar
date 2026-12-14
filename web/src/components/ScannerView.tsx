import React, { useState } from "react";
import type { CookieCategory, Portfolio, ReceiptItem } from "../types";
import { SCAN_PRESETS } from "../data/presets";
import { AlertIcon, CheckCircleIcon, SearchScanIcon } from "./Icons";

interface ScannerViewProps {
  portfolio: Portfolio;
  latestReceipt: ReceiptItem | null;
  scanning: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  onRunScan: (payload: {
    workspace_id: string;
    target_ref: string;
    quantity: number;
    metadata: Record<string, unknown>;
  }) => Promise<void>;
}

type FilterCategory = "all" | CookieCategory | "violations";

const CATEGORY_LABELS: Record<CookieCategory, string> = {
  strictly_necessary: "Strictly Necessary",
  functional: "Functional",
  analytics: "Analytics",
  marketing: "Marketing",
};

export function ScannerView({
  portfolio,
  latestReceipt,
  scanning,
  errorMessage,
  onDismissError,
  onRunScan,
}: ScannerViewProps) {
  const [targetRef, setTargetRef] = useState<string>(
    portfolio.domains[0] || "https://portal.kalaharifinserv.co.za"
  );
  const [quantity, setQuantity] = useState<number>(3);
  const [trackerCount, setTrackerCount] = useState<number>(2);
  const [hasPaia, setHasPaia] = useState<boolean>(true);
  const [preConsentMarketing, setPreConsentMarketing] = useState<boolean>(false);
  const [transborder, setTransborder] = useState<boolean>(false);
  const [categoryFilter, setCategoryFilter] = useState<FilterCategory>("all");

  function applyPreset(index: number) {
    const preset = SCAN_PRESETS[index];
    if (!preset) return;
    setTargetRef(preset.target_ref);
    setTrackerCount(preset.third_party_trackers);
    setHasPaia(preset.has_paia_manual);
    setPreConsentMarketing(preset.pre_consent_marketing);
    setTransborder(preset.transborder_transfer);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onRunScan({
      workspace_id: portfolio.workspace_id,
      target_ref: targetRef,
      quantity,
      metadata: {
        third_party_trackers: trackerCount,
        has_paia_manual: hasPaia,
        pre_consent_marketing: preConsentMarketing,
        transborder_transfer: transborder,
      },
    });
  }

  const cookies = latestReceipt?.cookies_detected || [];
  const filteredCookies = cookies.filter((c) => {
    if (categoryFilter === "all") return true;
    if (categoryFilter === "violations") return c.pre_consent_violation;
    return c.category === categoryFilter;
  });

  const violationCount = cookies.filter((c) => c.pre_consent_violation).length;

  return (
    <div className="view-stack">
      <div className="page-header">
        <div>
          <p className="eyebrow">COOKIE & TRACKER CLASSIFICATION ENGINE</p>
          <h1 className="page-title">Live Domain Scanner</h1>
          <p className="page-subtitle">
            Detect pre-consent tracker leaks, classify cookies under POPIA Section 11, and verify
            PAIA Section 51 manuals.
          </p>
        </div>
        <div className="preset-bar" role="group" aria-label="Scan scenario presets">
          {SCAN_PRESETS.map((preset, idx) => (
            <button
              key={preset.label}
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => applyPreset(idx)}
              data-testid={`scan-preset-${idx}`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {errorMessage ? (
        <div className="alert-banner alert-danger" role="alert">
          <div className="alert-banner-content">
            <AlertIcon size={18} />
            <span>{errorMessage}</span>
          </div>
          <button type="button" className="btn-ghost btn-sm" onClick={onDismissError}>
            Dismiss
          </button>
        </div>
      ) : null}

      <section className="card" aria-label="Domain Scan Configuration">
        <form className="scanner-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="field field-wide">
              <label htmlFor="scan-target-url">Target Domain or Endpoint URL</label>
              <input
                id="scan-target-url"
                type="text"
                value={targetRef}
                onChange={(e) => setTargetRef(e.target.value)}
                placeholder="https://portal.example.co.za"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="scan-trackers">Third-Party Scripts Detected</label>
              <input
                id="scan-trackers"
                type="number"
                min={0}
                max={25}
                value={trackerCount}
                onChange={(e) => setTrackerCount(Number(e.target.value) || 0)}
              />
            </div>

            <div className="field">
              <label htmlFor="scan-qty">Properties Audited</label>
              <input
                id="scan-qty"
                type="number"
                min={1}
                max={100}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
              />
            </div>
          </div>

          <div className="checkbox-row">
            <label className="check-label">
              <input
                type="checkbox"
                checked={hasPaia}
                onChange={(e) => setHasPaia(e.target.checked)}
              />
              <span>PAIA Section 51 Manual Published</span>
            </label>

            <label className="check-label">
              <input
                type="checkbox"
                checked={preConsentMarketing}
                onChange={(e) => setPreConsentMarketing(e.target.checked)}
              />
              <span>Simulate Pre-Consent Marketing Firing</span>
            </label>

            <label className="check-label">
              <input
                type="checkbox"
                checked={transborder}
                onChange={(e) => setTransborder(e.target.checked)}
              />
              <span>Offshore Transborder Transfer (Sec 72)</span>
            </label>

            <button
              type="submit"
              className="btn-primary scan-submit-btn"
              disabled={scanning}
              data-testid="execute-scan-btn"
            >
              <SearchScanIcon size={16} />
              <span>{scanning ? "Scanning Domain..." : "Execute POPIA Scan"}</span>
            </button>
          </div>
        </form>
      </section>

      {latestReceipt ? (
        <>
          <section className="scan-summary-strip card" aria-label="Latest Scan Verdict">
            <div className="verdict-left">
              <span
                className={`status-badge ${latestReceipt.status === "PASS" ? "badge-pass" : "badge-danger"}`}
              >
                {latestReceipt.status === "PASS" ? (
                  <CheckCircleIcon size={14} />
                ) : (
                  <AlertIcon size={14} />
                )}
                <span>{latestReceipt.status}</span>
              </span>
              <div>
                <h2 className="verdict-url">{latestReceipt.target_ref}</h2>
                <p className="verdict-meta">
                  Receipt <code>{latestReceipt.sha256_receipt.slice(0, 16)}</code> | Risk{" "}
                  <strong className="tabular">{latestReceipt.risk_score}/100</strong> | POPIA Score{" "}
                  <strong className="tabular">
                    {latestReceipt.popia_scorecard.overall_score}%
                  </strong>
                </p>
              </div>
            </div>
            <div className="verdict-right tabular">
              <div className="verdict-stat">
                <span>Classified</span>
                <strong>{cookies.length}</strong>
              </div>
              <div className="verdict-stat">
                <span>Pre-Consent Violations</span>
                <strong className={violationCount > 0 ? "text-danger" : "text-success"}>
                  {violationCount}
                </strong>
              </div>
            </div>
          </section>

          <section className="card" aria-label="Cookie and Tracker Classification Table">
            <div className="card-header">
              <div>
                <h2 className="card-title">Cookie & Tracker Classifier</h2>
                <p className="card-subtitle">
                  Deterministic classification across POPIA consent categories and offshore transfers
                </p>
              </div>
              <div className="filter-pills" role="tablist" aria-label="Filter cookies by category">
                {(
                  [
                    ["all", `All (${cookies.length})`],
                    ["strictly_necessary", "Strictly Necessary"],
                    ["functional", "Functional"],
                    ["analytics", "Analytics"],
                    ["marketing", "Marketing"],
                    ["violations", `Pre-Consent Violations (${violationCount})`],
                  ] as Array<[FilterCategory, string]>
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={categoryFilter === key}
                    className={`pill-btn ${categoryFilter === key ? "pill-active" : ""} ${key === "violations" && violationCount > 0 ? "pill-alert" : ""}`}
                    onClick={() => setCategoryFilter(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Cookie / Script</th>
                    <th scope="col">Provider</th>
                    <th scope="col">Category</th>
                    <th scope="col">Pre-Consent Gate</th>
                    <th scope="col" className="num-col">Expiry</th>
                    <th scope="col">Jurisdiction</th>
                    <th scope="col">POPIA Clause</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCookies.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="empty-cell">
                        No cookies match the selected filter.
                      </td>
                    </tr>
                  ) : (
                    filteredCookies.map((c) => (
                      <tr key={`${c.name}-${c.domain}`}>
                        <td>
                          <code className="mono-chip">{c.name}</code>
                          <div className="cell-sub">{c.domain}</div>
                        </td>
                        <td>
                          <span>{c.provider}</span>
                          <div className="cell-sub">{c.purpose}</div>
                        </td>
                        <td>
                          <span className={`cat-badge cat-${c.category}`}>
                            {CATEGORY_LABELS[c.category]}
                          </span>
                        </td>
                        <td>
                          {c.pre_consent_violation ? (
                            <span className="status-badge badge-danger">VIOLATION</span>
                          ) : (
                            <span className="status-badge badge-pass">GATED</span>
                          )}
                        </td>
                        <td className="num-col tabular">{c.expiry_days}d</td>
                        <td>{c.transfer_jurisdiction}</td>
                        <td>
                          <span className="meta-chip">{c.popia_section}</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card" aria-label="Remediation Plan">
            <h2 className="card-title">Prioritized POPIA Remediation Actions</h2>
            <ul className="remediation-list">
              {(latestReceipt.remediation_actions || []).map((action, idx) => (
                <li key={idx}>{action}</li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <section className="card empty-state-card">
          <h2>Ready to inspect live cookies and trackers</h2>
          <p>
            Select a scenario preset or enter any South African domain above, then click Execute
            POPIA Scan to inspect tracker classifications and pre-consent violations.
          </p>
        </section>
      )}
    </div>
  );
}
