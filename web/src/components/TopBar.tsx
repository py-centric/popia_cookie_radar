import React, { useEffect, useState } from "react";
import type { DpoRole, Portfolio, ThemeMode } from "../types";
import { DPO_ROLES } from "../data/presets";
import { BuildingIcon, KeyboardIcon, LockIcon, ThemeIcon } from "./Icons";

interface TopBarProps {
  portfolios: Portfolio[];
  activePortfolio: Portfolio;
  dpoRole: DpoRole;
  theme: ThemeMode;
  apiOnline: boolean;
  onSelectPortfolio: (workspaceId: string) => void;
  onSelectRole: (role: DpoRole) => void;
  onCycleTheme: () => void;
  onOpenShortcuts: () => void;
}

const THEME_LABELS: Record<ThemeMode, string> = {
  dark: "Obsidian Dark",
  light: "Daylight Ivory",
  "high-contrast": "High-Contrast AAA",
};

export function TopBar({
  portfolios,
  activePortfolio,
  dpoRole,
  theme,
  apiOnline,
  onSelectPortfolio,
  onSelectRole,
  onCycleTheme,
  onOpenShortcuts,
}: TopBarProps) {
  const [calmMode, setCalmMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem("pycentric_calm_mode") === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.dataset.calm = calmMode ? "true" : "false";
    try {
      window.localStorage.setItem("pycentric_calm_mode", String(calmMode));
    } catch {
      // Ignore storage errors
    }
  }, [calmMode]);

  return (
    <header className="topbar" aria-label="Tenant and Session Controls">
      <div className="topbar-left">
        <div className="selector-group">
          <label htmlFor="portfolio-select" className="selector-label">
            <BuildingIcon size={14} />
            <span>Organization Portfolio</span>
          </label>
          <select
            id="portfolio-select"
            className="select-control"
            value={activePortfolio.workspace_id}
            onChange={(e) => onSelectPortfolio(e.target.value)}
          >
            {portfolios.map((p) => (
              <option key={p.workspace_id} value={p.workspace_id}>
                {p.organization_name} ({p.domains.length} domains)
              </option>
            ))}
          </select>
        </div>

        <div className="tenant-meta" aria-label="Active Organization Registration">
          <span className="meta-chip">CIPC {activePortfolio.reg_number}</span>
          <span className="meta-chip">{activePortfolio.sector}</span>
        </div>
      </div>

      <div className="topbar-right">
        <div className="rbac-group">
          <label htmlFor="rbac-select" className="selector-label">
            <LockIcon size={14} />
            <span>DPO RBAC Session</span>
          </label>
          <select
            id="rbac-select"
            className="select-control select-compact"
            value={dpoRole}
            onChange={(e) => onSelectRole(e.target.value as DpoRole)}
          >
            {DPO_ROLES.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </div>

        <div className="session-status" title="Litestar Control Plane & SQLite WAL">
          <span
            className={`status-dot ${apiOnline ? "status-dot-ok" : "status-dot-warn"}`}
            aria-hidden="true"
          />
          <span>{apiOnline ? "API Connected" : "Local Fallback"}</span>
        </div>

        <button
          type="button"
          data-testid="calm-mode-toggle"
          className="btn-secondary"
          onClick={() => setCalmMode((prev) => !prev)}
          aria-pressed={calmMode}
          title="Calm Mode (reduce motion & saturate)"
        >
          <span>{calmMode ? "Calm: On" : "Calm"}</span>
        </button>

        <button
          type="button"
          className="btn-secondary"
          onClick={onCycleTheme}
          data-testid="theme-cycle-btn"
          title="Cycle color theme (t)"
        >
          <ThemeIcon size={15} />
          <span>{THEME_LABELS[theme]}</span>
        </button>

        <button
          type="button"
          className="btn-icon"
          onClick={onOpenShortcuts}
          aria-label="Keyboard shortcuts"
          title="Keyboard shortcuts (?)"
          data-testid="shortcuts-btn"
        >
          <KeyboardIcon size={16} />
          <kbd className="inline-kbd">?</kbd>
        </button>
      </div>
    </header>
  );
}
