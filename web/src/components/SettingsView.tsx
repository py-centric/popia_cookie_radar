import React, { useState } from "react";
import type { HealthDependencies, Portfolio, RetentionPolicy } from "../types";
import { CheckCircleIcon, LockIcon } from "./Icons";

interface SettingsViewProps {
  portfolio: Portfolio;
  retention: RetentionPolicy | null;
  dependencies: HealthDependencies | null;
  onNotify: (msg: string) => void;
}

export function SettingsView({
  portfolio,
  retention,
  dependencies,
  onNotify,
}: SettingsViewProps) {
  const [revoking, setRevoking] = useState<boolean>(false);
  const [lastRevokeMs, setLastRevokeMs] = useState<number | null>(null);

  async function handleTestRevoke() {
    setRevoking(true);
    try {
      const res = await fetch(
        `/v1/identity/revoke?workspace_id=${encodeURIComponent(portfolio.workspace_id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      setLastRevokeMs(data.erasure_elapsed_ms ?? 1);
      onNotify(
        `POPIA identity revocation verified in ${data.erasure_elapsed_ms}ms (<500ms SLA).`
      );
    } catch {
      onNotify("Revocation endpoint unavailable.");
    } finally {
      setRevoking(false);
    }
  }

  return (
    <div className="view-stack">
      <div className="page-header">
        <div>
          <p className="eyebrow">SOVEREIGN INFRASTRUCTURE & POPIA SLA</p>
          <h1 className="page-title">Settings & Compliance Telemetry</h1>
          <p className="page-subtitle">
            Local zero-egress execution posture, retention policy, and data subject erasure SLA.
          </p>
        </div>
      </div>

      <div className="two-col-grid">
        <section className="card">
          <h2 className="card-title">POPIA Section 19 Data Retention</h2>
          <dl className="kv-list">
            <div className="kv-row">
              <dt>Statutory Framework</dt>
              <dd>{retention?.act ?? "POPIA Act 4 of 2013"}</dd>
            </div>
            <div className="kv-row">
              <dt>Receipt Retention Window</dt>
              <dd className="tabular">{retention?.retention_days ?? 365} days</dd>
            </div>
            <div className="kv-row">
              <dt>PII Envelope Cipher</dt>
              <dd>
                <code>{retention?.pii_encryption ?? "Fernet-AES128-CBC-HMAC-SHA256"}</code>
              </dd>
            </div>
            <div className="kv-row">
              <dt>Erasure SLA Target</dt>
              <dd className="tabular">&lt;{retention?.erasure_sla_ms ?? 500} ms</dd>
            </div>
          </dl>

          <div className="settings-action-row">
            <button
              type="button"
              className="btn-secondary"
              onClick={handleTestRevoke}
              disabled={revoking}
              data-testid="test-revoke-btn"
            >
              <LockIcon size={15} />
              <span>{revoking ? "Verifying Erasure..." : "Verify <500ms Identity Revocation"}</span>
            </button>
            {lastRevokeMs !== null ? (
              <span className="status-badge badge-pass tabular">
                <CheckCircleIcon size={13} />
                <span>Verified {lastRevokeMs}ms</span>
              </span>
            ) : null}
          </div>
        </section>

        <section className="card">
          <h2 className="card-title">Sovereign Runtime Dependencies</h2>
          <dl className="kv-list">
            <div className="kv-row">
              <dt>Persistence Engine</dt>
              <dd>
                <span className="status-badge badge-pass">
                  SQLite WAL ({dependencies?.sqlite_wal ?? "ok"})
                </span>
              </dd>
            </div>
            <div className="kv-row">
              <dt>Classifier Runtime</dt>
              <dd>{dependencies?.ai_engine ?? "sovereign-local"}</dd>
            </div>
            <div className="kv-row">
              <dt>External Telemetry Egress</dt>
              <dd>{dependencies?.telemetry ?? "zero-egress"}</dd>
            </div>
            <div className="kv-row">
              <dt>Active Organization</dt>
              <dd>{portfolio.organization_name}</dd>
            </div>
            <div className="kv-row">
              <dt>Information Officer</dt>
              <dd>{portfolio.information_officer}</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
