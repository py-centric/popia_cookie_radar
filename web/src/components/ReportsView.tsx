import React, { useEffect, useState } from "react";
import type { Portfolio } from "../types";
import { DownloadIcon } from "./Icons";

interface ReportsViewProps {
  portfolio: Portfolio;
  receiptCount: number;
  onNotify: (msg: string) => void;
}

type ExportFormat = "markdown" | "json" | "csv";

export function ReportsView({ portfolio, receiptCount, onNotify }: ReportsViewProps) {
  const [format, setFormat] = useState<ExportFormat>("markdown");
  const [scopeAll, setScopeAll] = useState<boolean>(true);
  const [preview, setPreview] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const qs = new URLSearchParams({ format });
    if (!scopeAll) qs.set("workspace_id", portfolio.workspace_id);

    fetch(`/v1/reports/export?${qs.toString()}`)
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error("export failed"))))
      .then((text) => {
        if (active) setPreview(text);
      })
      .catch(() => {
        if (active) setPreview("Unable to load live report preview from /v1/reports/export.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [format, scopeAll, portfolio.workspace_id, receiptCount]);

  function handleDownload() {
    const ext = format === "markdown" ? "md" : format;
    const mime =
      format === "json"
        ? "application/json"
        : format === "csv"
          ? "text/csv"
          : "text/markdown";
    const blob = new Blob([preview], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `popia-regulator-audit-${scopeAll ? "all" : portfolio.workspace_id}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Exported Information Regulator audit report (.${ext}).`);
  }

  return (
    <div className="view-stack">
      <div className="page-header">
        <div>
          <p className="eyebrow">INFORMATION REGULATOR AUDIT EXPORT</p>
          <h1 className="page-title">Audit Reports & Evidence Packs</h1>
          <p className="page-subtitle">
            Generate regulator-ready POPIA evidence bundles in Markdown, JSON, or CSV.
          </p>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={handleDownload}
          data-testid="download-report-btn"
        >
          <DownloadIcon size={16} />
          <span>Download .{format === "markdown" ? "md" : format} Report</span>
        </button>
      </div>

      <section className="card">
        <div className="vault-toolbar">
          <div className="filter-pills" role="tablist" aria-label="Report format">
            {(["markdown", "json", "csv"] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                role="tab"
                aria-selected={format === fmt}
                className={`pill-btn ${format === fmt ? "pill-active" : ""}`}
                onClick={() => setFormat(fmt)}
                data-testid={`report-fmt-${fmt}`}
              >
                {fmt.toUpperCase()}
              </button>
            ))}
          </div>

          <label className="check-label">
            <input
              type="checkbox"
              checked={scopeAll}
              onChange={(e) => setScopeAll(e.target.checked)}
            />
            <span>Include all organization portfolios ({receiptCount} total receipts)</span>
          </label>
        </div>

        <pre className="code-block report-preview">
          <code>{loading ? "Generating regulator audit bundle..." : preview}</code>
        </pre>
      </section>
    </div>
  );
}
