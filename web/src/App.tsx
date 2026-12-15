import React, { useCallback, useEffect, useRef, useState } from "react";
import type {
  DpoRole,
  HealthDependencies,
  NavView,
  Portfolio,
  ReceiptItem,
  RetentionPolicy,
  ThemeMode,
} from "./types";
import { DEFAULT_PORTFOLIOS } from "./data/presets";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { OverviewView } from "./components/OverviewView";
import { ScannerView } from "./components/ScannerView";
import { ScorecardView } from "./components/ScorecardView";
import { VaultView } from "./components/VaultView";
import { BannerGeneratorView } from "./components/BannerGeneratorView";
import { ReportsView } from "./components/ReportsView";
import { SettingsView } from "./components/SettingsView";
import { ShortcutsModal } from "./components/ShortcutsModal";
import "./styles.css";

const VIEW_BY_KEY: Record<string, NavView> = {
  "1": "overview",
  "2": "scanner",
  "3": "scorecard",
  "4": "vault",
  "5": "banner",
  "6": "reports",
  "7": "settings",
};

export function App() {
  const receiptDialogRef = useRef<HTMLDialogElement | null>(null);
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [activeView, setActiveView] = useState<NavView>("overview");
  const [portfolios, setPortfolios] = useState<Portfolio[]>(DEFAULT_PORTFOLIOS);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(
    DEFAULT_PORTFOLIOS[0].workspace_id
  );
  const [dpoRole, setDpoRole] = useState<DpoRole>("Information Officer (Admin)");
  const [receipts, setReceipts] = useState<ReceiptItem[]>([]);
  const [selectedReceipt, setSelectedReceipt] = useState<ReceiptItem | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [scanning, setScanning] = useState<boolean>(false);
  const [apiOnline, setApiOnline] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState<boolean>(false);
  const [retention, setRetention] = useState<RetentionPolicy | null>(null);
  const [dependencies, setDependencies] = useState<HealthDependencies | null>(null);

  const activePortfolio =
    portfolios.find((p) => p.workspace_id === activeWorkspaceId) || portfolios[0];

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document
      .querySelector('meta[name="color-scheme"]')
      ?.setAttribute("content", theme === "light" ? "light" : "dark");
  }, [theme]);

  const cycleTheme = useCallback(() => {
    setTheme((prev) =>
      prev === "dark" ? "light" : prev === "light" ? "high-contrast" : "dark"
    );
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      fetch("/v1/portfolios").then((r) => (r.ok ? r.json() : DEFAULT_PORTFOLIOS)),
      fetch("/v1/receipts?limit=50").then((r) => (r.ok ? r.json() : [])),
      fetch("/v1/popia/retention").then((r) => (r.ok ? r.json() : null)),
      fetch("/health/dependencies").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([pList, rList, ret, deps]) => {
        if (!active) return;
        if (Array.isArray(pList) && pList.length > 0) setPortfolios(pList);
        if (Array.isArray(rList)) setReceipts(rList);
        if (ret) setRetention(ret);
        if (deps) setDependencies(deps);
        setApiOnline(true);
      })
      .catch(() => {
        if (active) setApiOnline(false);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (isEditable) return;

      if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      } else if (e.key === "t") {
        e.preventDefault();
        cycleTheme();
      } else if (VIEW_BY_KEY[e.key]) {
        e.preventDefault();
        setActiveView(VIEW_BY_KEY[e.key]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cycleTheme]);

  const handleRunScan = useCallback(
    async (payload: {
      workspace_id: string;
      target_ref: string;
      quantity: number;
      metadata: Record<string, unknown>;
    }) => {
      setScanning(true);
      setErrorMessage(null);
      const idemKey = `radar-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      try {
        const res = await fetch("/v1/evaluate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": idemKey,
          },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({ detail: "Scan request rejected" }));
          throw new Error(err.detail || `HTTP ${res.status}`);
        }
        const receipt: ReceiptItem = await res.json();
        setReceipts((prev) => [
          receipt,
          ...prev.filter((r) => r.sha256_receipt !== receipt.sha256_receipt),
        ]);
        notify(
          `Scan completed: ${receipt.status} | POPIA Score ${receipt.popia_scorecard.overall_score}% | Receipt ${receipt.sha256_receipt.slice(0, 12)}`
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Unable to reach Litestar control plane";
        setErrorMessage(`Domain scan failed: ${msg}`);
      } finally {
        setScanning(false);
      }
    },
    [notify]
  );

  const handleQuickScan = useCallback(
    (domain: string) => {
      setActiveView("scanner");
      const isRisky = domain.includes("offshore") || domain.includes("http://");
      void handleRunScan({
        workspace_id: activePortfolio.workspace_id,
        target_ref: domain,
        quantity: 2,
        metadata: {
          third_party_trackers: isRisky ? 6 : 2,
          has_paia_manual: !isRisky,
          pre_consent_marketing: isRisky,
          transborder_transfer: isRisky,
        },
      });
    },
    [activePortfolio.workspace_id, handleRunScan]
  );

  const openReceiptModal = useCallback((item: ReceiptItem) => {
    setSelectedReceipt(item);
    receiptDialogRef.current?.showModal();
  }, []);

  const copyHash = useCallback(
    (hash: string) => {
      navigator.clipboard?.writeText(hash).catch(() => {});
      notify(`Copied SHA-256 digest ${hash.slice(0, 16)}...`);
    },
    [notify]
  );

  const totalViolations = receipts.reduce(
    (acc, r) => acc + (r.cookies_detected || []).filter((c) => c.pre_consent_violation).length,
    0
  );

  return (
    <div className={`app-shell ${collapsed ? "collapsed" : ""}`}>
      <Sidebar
        activeView={activeView}
        collapsed={collapsed}
        receiptCount={receipts.length}
        violationCount={totalViolations}
        onSelect={setActiveView}
        onToggleCollapse={() => setCollapsed((c) => !c)}
      />

      <div className="content-column">
        <TopBar
          portfolios={portfolios}
          activePortfolio={activePortfolio}
          dpoRole={dpoRole}
          theme={theme}
          apiOnline={apiOnline}
          onSelectPortfolio={setActiveWorkspaceId}
          onSelectRole={setDpoRole}
          onCycleTheme={cycleTheme}
          onOpenShortcuts={() => setShortcutsOpen(true)}
        />

        <main className="main-area" id="main-content">
          {activeView === "overview" && (
            <OverviewView
              portfolio={activePortfolio}
              receipts={receipts}
              loading={loading}
              onNavigate={setActiveView}
              onQuickScan={handleQuickScan}
              onInspectReceipt={openReceiptModal}
            />
          )}

          {activeView === "scanner" && (
            <ScannerView
              portfolio={activePortfolio}
              latestReceipt={receipts[0] || null}
              scanning={scanning}
              errorMessage={errorMessage}
              onDismissError={() => setErrorMessage(null)}
              onRunScan={handleRunScan}
            />
          )}

          {activeView === "scorecard" && (
            <ScorecardView portfolio={activePortfolio} receipts={receipts} />
          )}

          {activeView === "vault" && (
            <VaultView
              receipts={receipts}
              onInspect={openReceiptModal}
              onCopyHash={copyHash}
            />
          )}

          {activeView === "banner" && (
            <BannerGeneratorView portfolio={activePortfolio} onNotify={notify} />
          )}

          {activeView === "reports" && (
            <ReportsView
              portfolio={activePortfolio}
              receiptCount={receipts.length}
              onNotify={notify}
            />
          )}

          {activeView === "settings" && (
            <SettingsView
              portfolio={activePortfolio}
              retention={retention}
              dependencies={dependencies}
              onNotify={notify}
            />
          )}

          <footer className="app-footer">
            <span>
              POPIA Cookie Radar v1.0 GA | MIT Open-Core | South African POPIA Act 4 of 2013
            </span>
            <span>Zero Egress Telemetry | SQLite WAL Evidence Ledger</span>
          </footer>
        </main>
      </div>

      {toast ? (
        <div className="toast-banner" role="status" aria-live="polite">
          <span>{toast}</span>
        </div>
      ) : null}

      <dialog
        ref={receiptDialogRef}
        className="enterprise-dialog"
        aria-labelledby="receipt-dialog-title"
        onClick={(e) => {
          if (e.target === receiptDialogRef.current) receiptDialogRef.current?.close();
        }}
      >
        <div className="dialog-header">
          <div>
            <h2 id="receipt-dialog-title" className="dialog-title">
              Immutable SHA-256 Evidence Receipt
            </h2>
            <p className="dialog-subtitle">
              Tamper-evident cryptographic record persisted in SQLite WAL
            </p>
          </div>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => receiptDialogRef.current?.close()}
          >
            Close
          </button>
        </div>

        {selectedReceipt ? (
          <div className="receipt-modal-body">
            <dl className="kv-list">
              <div className="kv-row">
                <dt>SHA-256 Digest</dt>
                <dd>
                  <code className="mono-hash-full">{selectedReceipt.sha256_receipt}</code>
                </dd>
              </div>
              <div className="kv-row">
                <dt>Target Domain</dt>
                <dd>{selectedReceipt.target_ref}</dd>
              </div>
              <div className="kv-row">
                <dt>Workspace</dt>
                <dd>
                  <code>{selectedReceipt.workspace_id}</code>
                </dd>
              </div>
              <div className="kv-row">
                <dt>Compliance Posture</dt>
                <dd>
                  <span
                    className={`status-badge ${selectedReceipt.status === "PASS" ? "badge-pass" : "badge-danger"}`}
                  >
                    {selectedReceipt.status}
                  </span>{" "}
                  (Risk {selectedReceipt.risk_score}/100 | POPIA{" "}
                  {selectedReceipt.popia_scorecard.overall_score}%)
                </dd>
              </div>
            </dl>

            <h3 className="modal-section-title">Audit Findings</h3>
            <ul className="remediation-list">
              {selectedReceipt.findings.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="dialog-footer">
          {selectedReceipt ? (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => copyHash(selectedReceipt.sha256_receipt)}
            >
              Copy Digest
            </button>
          ) : null}
          <button
            type="button"
            className="btn-primary"
            onClick={() => receiptDialogRef.current?.close()}
          >
            Done
          </button>
        </div>
      </dialog>

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  );
}
