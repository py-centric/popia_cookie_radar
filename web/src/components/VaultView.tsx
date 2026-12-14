import React, { useMemo, useState } from "react";
import type { ReceiptItem } from "../types";
import { CopyIcon } from "./Icons";

interface VaultViewProps {
  receipts: ReceiptItem[];
  onInspect: (item: ReceiptItem) => void;
  onCopyHash: (hash: string) => void;
}

export function VaultView({ receipts, onInspect, onCopyHash }: VaultViewProps) {
  const [query, setQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PASS" | "ACTION_REQUIRED">("ALL");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return receipts.filter((r) => {
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.target_ref.toLowerCase().includes(q) ||
        r.workspace_id.toLowerCase().includes(q) ||
        r.sha256_receipt.toLowerCase().includes(q)
      );
    });
  }, [receipts, query, statusFilter]);

  return (
    <div className="view-stack">
      <div className="page-header">
        <div>
          <p className="eyebrow">IMMUTABLE CRYPTOGRAPHIC LEDGER</p>
          <h1 className="page-title">Evidence Receipt Vault</h1>
          <p className="page-subtitle">
            SQLite WAL tamper-evident SHA-256 receipts with Idempotency-Key deduplication.
          </p>
        </div>
        <span className="meta-chip tabular">{receipts.length} stored receipt(s)</span>
      </div>

      <section className="card">
        <div className="vault-toolbar">
          <input
            type="search"
            className="search-input"
            placeholder="Search by domain, workspace, or SHA-256 hash..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Filter evidence receipts"
          />
          <div className="filter-pills" role="group" aria-label="Filter by posture">
            {(["ALL", "PASS", "ACTION_REQUIRED"] as const).map((status) => (
              <button
                key={status}
                type="button"
                className={`pill-btn ${statusFilter === status ? "pill-active" : ""}`}
                onClick={() => setStatusFilter(status)}
              >
                {status === "ALL" ? "All Receipts" : status}
              </button>
            ))}
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Timestamp (UTC)</th>
                <th scope="col">Posture</th>
                <th scope="col">Workspace</th>
                <th scope="col">Target Domain</th>
                <th scope="col" className="num-col">Risk</th>
                <th scope="col" className="num-col">Value (ZAR)</th>
                <th scope="col">SHA-256 Digest</th>
                <th scope="col">Inspect</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="empty-cell">
                    No matching receipts found in the vault.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.sha256_receipt}>
                    <td className="tabular cell-sub">
                      {item.generated_at.replace("T", " ").slice(0, 19)}Z
                    </td>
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
                    <td className="num-col tabular">{item.risk_score}/100</td>
                    <td className="num-col tabular">
                      R{(item.estimated_value_zar_cents / 100).toLocaleString()}
                    </td>
                    <td>
                      <div className="hash-cell">
                        <code className="mono-hash">{item.sha256_receipt.slice(0, 14)}</code>
                        <button
                          type="button"
                          className="btn-icon-sm"
                          onClick={() => onCopyHash(item.sha256_receipt)}
                          aria-label={`Copy SHA-256 hash for ${item.target_ref}`}
                          title="Copy full SHA-256 digest"
                        >
                          <CopyIcon size={13} />
                        </button>
                      </div>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => onInspect(item)}
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
