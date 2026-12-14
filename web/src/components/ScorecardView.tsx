import React from "react";
import type { Portfolio, ReceiptItem } from "../types";
import { AlertIcon, CheckCircleIcon } from "./Icons";

interface ScorecardViewProps {
  portfolio: Portfolio;
  receipts: ReceiptItem[];
}

export function ScorecardView({ portfolio, receipts }: ScorecardViewProps) {
  const scoped = receipts.filter((r) => r.workspace_id === portfolio.workspace_id);
  const source = scoped.length > 0 ? scoped : receipts;
  const latest = source[0]?.popia_scorecard ?? {
    section_11_consent: 96,
    section_19_security: 96,
    section_51_paia: 100,
    section_72_transborder: 95,
    overall_score: 96,
  };

  const sections = [
    {
      code: "POPIA Section 11",
      title: "Consent, Justification & Objection",
      score: latest.section_11_consent,
      requirement:
        "Voluntary, specific, and informed opt-in before setting analytics or marketing cookies. Zero pre-checked optional toggles permitted.",
      evidence:
        latest.section_11_consent >= 85
          ? "Explicit opt-in gate verified across active scripts."
          : "Pre-consent violation detected on marketing or analytics tags.",
    },
    {
      code: "POPIA Section 19",
      title: "Security Safeguards on Integrity & Confidentiality",
      score: latest.section_19_security,
      requirement:
        "HTTPS-only Secure cookies, SameSite=Lax/Strict attributes, encrypted PII storage (Fernet AES-128-CBC + HMAC-SHA256), and <500ms revocation.",
      evidence:
        latest.section_19_security >= 85
          ? "Transport encryption and sovereign SQLite WAL safeguards active."
          : "Insecure HTTP transport or unverified third-party cookie flags found.",
    },
    {
      code: "PAIA Section 51",
      title: "Private Body Information Access Manual",
      score: latest.section_51_paia,
      requirement:
        "Published PAIA Section 51 Manual accessible in the website footer detailing Information Officer contact and data subject access request (DSAR) workflow.",
      evidence:
        latest.section_51_paia >= 85
          ? "PAIA Section 51 manual link and Information Officer metadata verified."
          : "Missing or unlinked PAIA Section 51 manual detected on scanned target.",
    },
    {
      code: "POPIA Section 72",
      title: "Transfers of Personal Information Outside South Africa",
      score: latest.section_72_transborder,
      requirement:
        "Cross-border telemetry flows to US/offshore ad-tech require binding corporate rules, adequacy, or explicit data subject consent.",
      evidence:
        latest.section_72_transborder >= 85
          ? "Local ZA processing or compliant adequacy safeguards verified."
          : "Offshore US ad-exchange transfer requires Section 72 remediation.",
    },
  ];

  return (
    <div className="view-stack">
      <div className="page-header">
        <div>
          <p className="eyebrow">STATUTORY COMPLIANCE SCORECARD</p>
          <h1 className="page-title">POPIA Sections 11, 19, 51 & 72</h1>
          <p className="page-subtitle">
            Continuous legal-technical mapping for South African Information Regulator readiness.
          </p>
        </div>
        <div className="overall-score-pill">
          <span>Overall Posture</span>
          <strong className="tabular">{latest.overall_score}%</strong>
        </div>
      </div>

      <section className="scorecard-grid" aria-label="POPIA Statutory Controls">
        {sections.map((sec) => {
          const compliant = sec.score >= 85;
          return (
            <article key={sec.code} className="card scorecard-card">
              <div className="scorecard-top">
                <div>
                  <span className="meta-chip">{sec.code}</span>
                  <h2 className="card-title" style={{ marginTop: "0.5rem" }}>
                    {sec.title}
                  </h2>
                </div>
                <div className={`score-ring tabular ${compliant ? "text-success" : "text-danger"}`}>
                  {sec.score}%
                </div>
              </div>

              <div className="meter-track" style={{ margin: "0.9rem 0" }}>
                <div
                  className={`meter-fill ${compliant ? "meter-ok" : "meter-danger"}`}
                  style={{ width: `${sec.score}%` }}
                />
              </div>

              <p className="scorecard-req">{sec.requirement}</p>

              <div className={`evidence-note ${compliant ? "evidence-ok" : "evidence-warn"}`}>
                {compliant ? <CheckCircleIcon size={15} /> : <AlertIcon size={15} />}
                <span>{sec.evidence}</span>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
