import React from "react";
import type { NavView } from "../types";
import {
  BannerIcon,
  ChecklistIcon,
  RadarIcon,
  ReportIcon,
  SearchScanIcon,
  SettingsIcon,
  ShieldIcon,
  VaultIcon,
} from "./Icons";

interface SidebarProps {
  activeView: NavView;
  collapsed: boolean;
  receiptCount: number;
  violationCount: number;
  onSelect: (view: NavView) => void;
  onToggleCollapse: () => void;
}

const NAV_ITEMS: Array<{
  id: NavView;
  label: string;
  shortLabel: string;
  shortcut: string;
}> = [
  { id: "overview", label: "Compliance Radar", shortLabel: "OV", shortcut: "1" },
  { id: "scanner", label: "Live Domain Scanner", shortLabel: "SC", shortcut: "2" },
  { id: "scorecard", label: "POPIA Scorecard", shortLabel: "PO", shortcut: "3" },
  { id: "vault", label: "Evidence Vault", shortLabel: "EV", shortcut: "4" },
  { id: "banner", label: "Banner Generator", shortLabel: "BG", shortcut: "5" },
  { id: "reports", label: "Regulator Reports", shortLabel: "RP", shortcut: "6" },
  { id: "settings", label: "Settings & SLA", shortLabel: "ST", shortcut: "7" },
];

function renderIcon(id: NavView) {
  switch (id) {
    case "overview":
      return <RadarIcon size={18} />;
    case "scanner":
      return <SearchScanIcon size={18} />;
    case "scorecard":
      return <ChecklistIcon size={18} />;
    case "vault":
      return <VaultIcon size={18} />;
    case "banner":
      return <BannerIcon size={18} />;
    case "reports":
      return <ReportIcon size={18} />;
    case "settings":
      return <SettingsIcon size={18} />;
  }
}

export function Sidebar({
  activeView,
  collapsed,
  receiptCount,
  violationCount,
  onSelect,
  onToggleCollapse,
}: SidebarProps) {
  return (
    <aside className="sidebar" aria-label="Primary Navigation">
      <div className="brand-lockup">
        <div className="brand-mark" aria-hidden="true">
          <ShieldIcon size={20} />
        </div>
        {!collapsed && (
          <div className="brand-text">
            <span className="brand-title">POPIA Radar</span>
            <span className="brand-sub">Enterprise Privacy</span>
          </div>
        )}
      </div>

      <nav className="nav-list" aria-label="Workspace Sections">
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          let badge: string | null = null;
          if (item.id === "vault" && receiptCount > 0) badge = String(receiptCount);
          if (item.id === "scanner" && violationCount > 0) badge = `${violationCount}!`;

          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${isActive ? "active" : ""}`}
              aria-current={isActive ? "page" : undefined}
              onClick={() => onSelect(item.id)}
              title={collapsed ? `${item.label} (${item.shortcut})` : undefined}
              data-nav={item.id}
            >
              <span className="nav-icon">{renderIcon(item.id)}</span>
              {!collapsed && (
                <>
                  <span className="nav-label">{item.label}</span>
                  {badge ? (
                    <span
                      className={`nav-badge tabular ${item.id === "scanner" ? "nav-badge-alert" : ""}`}
                    >
                      {badge}
                    </span>
                  ) : (
                    <kbd className="nav-kbd">{item.shortcut}</kbd>
                  )}
                </>
              )}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        {!collapsed && (
          <div className="sovereign-pill">
            <span className="status-dot status-dot-ok" aria-hidden="true" />
            <span>ZA Sovereign Engine</span>
          </div>
        )}
        <button
          type="button"
          className="btn-ghost sidebar-collapse-btn"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? ">>" : "<< Collapse"}
        </button>
      </div>
    </aside>
  );
}
