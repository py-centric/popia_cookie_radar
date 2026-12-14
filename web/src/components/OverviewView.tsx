import React from "react";
import type { NavView, Portfolio, ReceiptItem } from "../types";
import { AlertIcon, CheckCircleIcon, RadarIcon, SearchScanIcon } from "./Icons";

interface OverviewViewProps {
  portfolio: Portfolio;
  receipts: ReceiptItem[];
  loading: boolean;
  onNavigate: (view: NavView) => void;
  onQuickScan: (domain: string) => void;
  onInspectReceipt: (item: ReceiptItem) => void;
}

export function OverviewView({
  portfolio,
  receipts,
  loading,
  onNavigate,
  onQuickScan,
  onInspectReceipt,
}: OverviewViewProps) {
  const tenantReceipts = receipts.filter((r) => r.workspace_id === portfolio.workspace_id);
  const activeSet = tenantReceipts.length > 0 ? tenantReceipts : receipts;

  const avgScore = activeSet.length
    ? Math.round(
        activeSet.reduce((acc, r) => acc + (r.popia_scorecard?.overall_score ?? 100 - r.risk_score), 0) /
          activeSet.length
      )
    : 0;

  const preConsentViolations = activeSet.reduce(
    (acc, r) => acc + (r.cookies_detected || []).filter((c) => c.pre_consent_violation).length,
    0
  );

  const totalCookies = activeSet.reduce((acc, r) => acc + (r.cookies_detected?.length || 0), 0);

  const totalSavingsZar = Math.round(
    activeSet.reduce((acc, r) => acc + (r.estimated_savings_zar_cents || 0), 0) / 100
  );

  const latestScorecard = activeSet[0]?.popia_scorecard ?? {
    section_11_consent: 0,
    section_19_security: 0,
    section_51_paia: 0,
    section_72_transborder: 0,
    overall_score: 0,
  };

  return (
    <div className="view-stack">
      <div className="page-header">
        <div>
          <p className="eyebrow">POPIA ACT 4 OF 2013 & GDPR COMPLIANCE RADAR</p>
          <h1 className="page-title">{portfolio.organization_name}</h1>
          <p className="page-subtitle">
            Information Officer: {portfolio.information_officer} | Scope: {portfolio.domains.length} registered production domains
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onNavigate("reports")}
          >
            Export Regulator Pack
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => onNavigate("scanner")}
            data-testid="overview-new-scan-btn"
          >
            <SearchScanIcon size={16} />
            <span>Run Live Domain Scan</span>
          </button>
        </div>
      </div>

      {loading ? (
        <section className="kpi-grid" aria-label="Loading compliance metrics">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card skeleton-card" aria-hidden="true">
              <div className="skeleton-line skeleton-sm" />
              <div className="skeleton-line skeleton-lg" />
            </div>
          ))}
        </section>
      ) : (
        <section className="kpi-grid" aria-label="Executive Compliance KPIs">
          <article className="card kpi-card">
            <span className="kpi-label">POPIA Compliance Score</span>
            <div className="kpi-value tabular">
              {activeSet.length ? `${avgScore}%` : "--"}
            </div>
            <span className="kpi-meta">
              {activeSet.length
                ? `Across ${activeSet.length} cryptographic scan(s)`
                : "Run initial scan to benchmark"}
            </span>
          </article>

          <article className="card kpi-card">
            <span className="kpi-label">Pre-Consent Violations</span>
            <div
              className={`kpi-value tabular ${preConsentViolations > 0 ? "text-danger" : "text-success"}`}
            >
              {preConsentViolations}
            </div>
            <span className="kpi-meta">
              {preConsentViolations > 0
                ? "Non-essential trackers fired before opt-in"
                : "Zero unauthorized pre-consent scripts"}
            </span>
          </article>

          <article className="card kpi-card">
            <span className="kpi-label">Cookies & Trackers Classified</span>
            <div className="kpi-value tabular">{totalCookies}</div>
            <span className="kpi-meta">
              Strictly Necessary, Functional, Analytics, Marketing
            </span>
          </article>

          <article className="card kpi-card">
            <span className="kpi-label">Audit Readiness Savings</span>
            <div className="kpi-value tabular">R{totalSavingsZar.toLocaleString()}</div>
            <span className="kpi-meta">Integer ZAR-cent ledger | R799/mo sovereign tier</span>
          </article>
        </section>
      )}

      {activeSet.length === 0 ? (
        <section className="card onboarding-card" aria-label="Portfolio Onboarding">
          <div className="onboarding-icon" aria-hidden="true">
            <RadarIcon size={28} />
          </div>
          <div className="onboarding-body">
            <h2>No domain scans recorded for this portfolio yet</h2>
            <p>
              Launch a deterministic POPIA Section 11, 19, 51, and 72 compliance scan against any
              registered domain below to classify cookies, detect pre-consent violations, and mint
              a tamper-evident SHA-256 receipt in SQLite WAL.
            </p>
            <div className="domain-pill-row">
              {portfolio.domains.map((domain) => (
                <button
                  key={domain}
                  type="button"
                  className="btn-secondary"
                  onClick={() => onQuickScan(domain)}
                >
                  Scan {domain.replace(/^https?:\/\//, "")}
                </button>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <div className="two-col-grid">
          <section className="card" aria-label="Statutory Pillar Breakdown">
            <div className="card-header">
              <div>
                <h2 className="card-title">POPIA Statutory Posture</h2>
                <p className="card-subtitle">Latest evaluated control plane scores</p>
              </div>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => onNavigate("scorecard")}
              >
                Full Scorecard
              </button>
            </div>
            <div className="pillar-list">
              {[
                {
                  label: "Section 11 - Consent & Opt-In Proof",
                  score: latestScorecard.section_11_consent,
                },
                {
                  label: "Section 19 - Security Safeguards",
                  score: latestScorecard.section_19_security,
                },
                {
                  label: "Section 51 - PAIA Manual Disclosure",
                  score: latestScorecard.section_51_paia,
                },
                {
                  label: "Section 72 - Transborder Flow Controls",
                  score: latestScorecard.section_72_transborder,
                },
              ].map((pillar) => (
                <div key={pillar.label} className="pillar-row">
                  <div className="pillar-meta">
                    <span>{pillar.label}</span>
                    <strong className="tabular">{pillar.score}%</strong>
                  </div>
                  <div className="meter-track" role="progressbar" aria-valuenow={pillar.score} aria-valuemin={0} aria-valuemax={100}>
                    <div
                      className={`meter-fill ${pillar.score >= 85 ? "meter-ok" : pillar.score >= 60 ? "meter-warn" : "meter-danger"}`}
                      style={{ width: `${pillar.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="card" aria-label="Registered Domain Portfolio">
            <div className="card-header">
              <div>
                <h2 className="card-title">Registered Domain Scope</h2>
                <p className="card-subtitle">One-click live audit per production property</p>
              </div>
              <span className="meta-chip tabular">{portfolio.domains.length} targets</span>
            </div>
            <div className="domain-list">
              {portfolio.domains.map((domain) => {
                const match = receipts.find((r) => r.target_ref === domain);
                return (
                  <div key={domain} className="domain-row">
                    <div className="domain-info">
                      <span className="domain-url">{domain}</span>
                      <span className="domain-status-sub">
                        {match
                          ? `Last scan: Risk ${match.risk_score}/100 | ${match.cookies_detected.length} trackers`
                          : "Awaiting scheduled scan"}
                      </span>
                    </div>
                    <div className="domain-actions">
                      {match ? (
                        <span
                          className={`status-badge ${match.status === "PASS" ? "badge-pass" : "badge-danger"}`}
                        >
                          {match.status === "PASS" ? (
                            <CheckCircleIcon size={13} />
                          ) : (
                            <AlertIcon size={13} />
                          )}
                          <span>{match.status}</span>
                        </span>
                      ) : null}
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => onQuickScan(domain)}
                      >
                        Scan Now
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      <section className="card" aria-label="Recent Evidence Ledger">
        <div className="card-header">
          <div>
            <h2 className="card-title">Recent Evaluation Receipts</h2>
            <p className="card-subtitle">
              Tamper-evident SHA-256 receipts persisted in local SQLite WAL
            </p>
          </div>
          <button type="button" className="btn-ghost" onClick={() => onNavigate("vault")}>
            Open Full Vault ({receipts.length})
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Posture</th>
                <th scope="col">Workspace</th>
                <th scope="col">Target Domain</th>
                <th scope="col" className="num-col">POPIA Score</th>
                <th scope="col" className="num-col">Risk</th>
                <th scope="col" className="num-col">Trackers</th>
                <th scope="col">Receipt Hash</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {receipts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="empty-cell">
                    No receipts persisted yet. Run a domain scan to populate the evidence vault.
                  </td>
                </tr>
              ) : (
                receipts.slice(0, 6).map((item) => {
                  const violations = (item.cookies_detected || []).filter(
                    (c) => c.pre_consent_violation
                  ).length;
                  return (
                    <tr key={item.sha256_receipt}>
                      <td>
                        <span
                          className={`status-badge ${item.status === "PASS" ? "badge-pass" : "badge-danger"}`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td>
                        <code className="mono-chip">{item.workspace_id}</code>
                      </td>
                      <td className="url-cell">{item.target_ref}</td>
                      <td className="num-col tabular">
                        {item.popia_scorecard?.overall_score ?? 100 - item.risk_score}%
                      </td>
                      <td className="num-col tabular">{item.risk_score}/100</td>
                      <td className="num-col tabular">
                        {item.cookies_detected?.length ?? 0}
                        {violations > 0 ? (
                          <span className="inline-alert"> ({violations} viol)</span>
                        ) : null}
                      </td>
                      <td>
                        <code className="mono-hash">{item.sha256_receipt.slice(0, 12)}</code>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn-ghost btn-sm"
                          onClick={() => onInspectReceipt(item)}
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
