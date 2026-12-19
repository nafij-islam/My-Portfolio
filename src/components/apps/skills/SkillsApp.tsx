"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Cpu,
  Database,
  Globe,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShoppingBag,
  X,
  type LucideIcon,
} from "lucide-react";

import { useIsMobileOS } from "@/components/os/useDeviceTier";
import {
  skillCategories,
  type SkillIconName,
  type SkillItem,
} from "@/data/skills";

const CATEGORY_ICONS: Record<SkillIconName, LucideIcon> = {
  palette: Palette,
  database: Database,
  "shopping-bag": ShoppingBag,
  globe: Globe,
  cpu: Cpu,
};

const SIDEBAR_LABELS: Record<string, string> = {
  frontend: "Frontend",
  backend: "Backend",
  ecommerce: "E-Commerce",
  nocode: "No-Code",
  programming: "Programming",
};

interface FilteredSkillGroup {
  id: string;
  name: string;
  icon: SkillIconName;
  description: string;
  skills: SkillItem[];
}

export function SkillsContent({ embedded = false }: { embedded?: boolean }) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const isMobileOS = useIsMobileOS();
  const [selectedCatId, setSelectedCatId] = useState<string>(
    embedded ? "all" : skillCategories[0]?.id ?? "frontend"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isCompactWindow, setIsCompactWindow] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (embedded) return;
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 720;
      setIsCompactWindow(width < 560);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [embedded]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const displayedGroups = useMemo<FilteredSkillGroup[]>(() => {
    if (!normalizedQuery) {
      if (selectedCatId === "all") {
        return skillCategories;
      }
      const active =
        skillCategories.find((c) => c.id === selectedCatId) ?? skillCategories[0];
      return active ? [active] : [];
    }

    const matches: FilteredSkillGroup[] = [];
    for (const cat of skillCategories) {
      const matchedSkills = cat.skills.filter(
        (s) =>
          s.name.toLowerCase().includes(normalizedQuery) ||
          s.tags.some((t) => t.toLowerCase().includes(normalizedQuery)) ||
          cat.name.toLowerCase().includes(normalizedQuery)
      );
      if (matchedSkills.length > 0) {
        matches.push({ ...cat, skills: matchedSkills });
      }
    }
    return matches;
  }, [normalizedQuery, selectedCatId]);

  const totalMatchingSkills = useMemo(
    () => displayedGroups.reduce((acc, g) => acc + g.skills.length, 0),
    [displayedGroups]
  );

  if (embedded) {
    return (
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-[var(--text)]">
              Technical Skills &amp; Stack
            </h2>
            <p className="text-[12px] text-[var(--text-2)]">
              {normalizedQuery
                ? `${totalMatchingSkills} matching skill${totalMatchingSkills === 1 ? "" : "s"}`
                : "Filter by domain or search frameworks & tools"}
            </p>
          </div>

          <div className="relative w-full sm:w-56">
            <Search
              size={13}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-3)]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter skills or tags..."
              aria-label="Search skills"
              className="os-input h-7 w-full pl-8 pr-7"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search filter"
                className="os-focus-ring absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--text-2)] hover:text-[var(--text)]"
              >
                <X size={12} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Skill categories"
          className="inline-flex flex-wrap gap-1 rounded-[6px] border border-[var(--separator)] bg-[var(--fill)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!normalizedQuery && selectedCatId === "all"}
            onClick={() => {
              setSearchQuery("");
              setSelectedCatId("all");
            }}
            className={`os-focus-ring rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors ${
              !normalizedQuery && selectedCatId === "all"
                ? "bg-[var(--bg-elevated)] text-[var(--text)]"
                : "text-[var(--text-2)] hover:text-[var(--text)]"
            }`}
          >
            All
          </button>
          {skillCategories.map((category) => {
            const isActive = !normalizedQuery && selectedCatId === category.id;
            const shortLabel = SIDEBAR_LABELS[category.id] ?? category.name;
            return (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCatId(category.id);
                }}
                className={`os-focus-ring rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors ${
                  isActive
                    ? "bg-[var(--bg-elevated)] text-[var(--text)]"
                    : "text-[var(--text-2)] hover:text-[var(--text)]"
                }`}
              >
                {shortLabel}
              </button>
            );
          })}
        </div>

        {displayedGroups.length === 0 ? (
          <div className="os-card flex h-40 flex-col items-center justify-center p-6 text-center">
            <p className="text-[13px] font-medium text-[var(--text)]">
              No skills matched &quot;{searchQuery}&quot;
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="os-btn-secondary os-focus-ring mt-2.5 px-3 py-1 text-[12px]"
            >
              Reset search
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {displayedGroups.map((group) => {
              const GroupIcon = CATEGORY_ICONS[group.icon];
              return (
                <section key={group.id} className="space-y-3">
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-[var(--fill)] text-[var(--text-2)]">
                      <GroupIcon size={16} aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="text-[15px] font-semibold text-[var(--text)]">
                        {group.name}
                      </h3>
                      <p className="text-[12px] text-[var(--text-2)] leading-relaxed">
                        {group.description}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {group.skills.map((skill, idx) => (
                      <div key={skill.name} className="os-card p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-[13px] font-semibold text-[var(--text)]">
                            {skill.name}
                          </span>
                          <span className="text-[12px] font-medium tabular-nums text-[var(--text-2)]">
                            {skill.level}%
                          </span>
                        </div>

                        <div
                          role="progressbar"
                          aria-label={skill.name}
                          aria-valuenow={skill.level}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--fill)]"
                        >
                          <motion.div
                            key={`${group.id}-${skill.name}`}
                            initial={
                              prefersReducedMotion
                                ? { scaleX: skill.level / 100 }
                                : { scaleX: 0 }
                            }
                            animate={{ scaleX: skill.level / 100 }}
                            transition={
                              prefersReducedMotion
                                ? { duration: 0 }
                                : {
                                    type: "spring",
                                    stiffness: 240,
                                    damping: 26,
                                    delay: idx * 0.03,
                                  }
                            }
                            style={{ originX: 0, width: "100%" }}
                            className="h-full rounded-full bg-[var(--accent)] will-change-transform"
                          />
                        </div>

                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {skill.tags.map((tag) => (
                            <span key={tag} className="os-tag font-sans">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={rootRef} className="flex h-full min-h-0 flex-col bg-[var(--bg)] text-[var(--text)]">
      {/* Top Bar */}
      <div
        role="toolbar"
        aria-label="Skills search and filter toolbar"
        className="os-sidebar flex h-11 shrink-0 items-center justify-between gap-3 border-r-0 border-b border-[var(--separator)] px-3"
      >
        <div className="flex items-center gap-2">
          {!isMobileOS && (
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label={sidebarOpen ? "Hide categories sidebar" : "Show categories sidebar"}
              aria-expanded={sidebarOpen}
              className="os-focus-ring inline-flex items-center justify-center rounded-[6px] p-1.5 text-[var(--text-2)] hover:bg-[var(--fill)] hover:text-[var(--text)] transition-colors"
            >
              {sidebarOpen ? (
                <PanelLeftClose size={14} aria-hidden="true" />
              ) : (
                <PanelLeftOpen size={14} aria-hidden="true" />
              )}
            </button>
          )}
          <span className="text-[13px] font-semibold text-[var(--text)] truncate">
            {normalizedQuery
              ? `Search Results (${totalMatchingSkills})`
              : SIDEBAR_LABELS[selectedCatId] ?? "Skills"}
          </span>
        </div>

        {/* Filter Input */}
        <div className="relative w-44 sm:w-60">
          <Search
            size={13}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-3)]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter skills or tags..."
            aria-label="Search skills"
            className="os-input h-7 w-full pl-8 pr-7"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search filter"
              className="os-focus-ring absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--text-2)] hover:text-[var(--text)]"
            >
              <X size={12} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Sidebar + Main Settings Pane */}
      <div className="relative flex flex-1 min-h-0">
        {!isMobileOS && sidebarOpen && (
          <aside
            aria-label="Skill categories"
            className={`${
              isCompactWindow
                ? "os-popover absolute inset-y-0 left-0 z-10 w-48"
                : "os-sidebar w-48 shrink-0"
            } p-2 overflow-y-auto`}
          >
            <p className="os-sidebar-header px-2 pb-1.5">Categories</p>
            <nav aria-label="Skill categories" className="space-y-0.5">
              {skillCategories.map((category) => {
                const Icon = CATEGORY_ICONS[category.icon];
                const isActive = !normalizedQuery && selectedCatId === category.id;
                const shortLabel = SIDEBAR_LABELS[category.id] ?? category.name;

                return (
                  <button
                    key={category.id}
                    type="button"
                    data-selected={isActive ? "true" : "false"}
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCatId(category.id);
                      if (isCompactWindow) setSidebarOpen(false);
                    }}
                    aria-current={isActive ? "page" : undefined}
                    className="os-sidebar-row os-focus-ring flex w-full items-center justify-between gap-2 px-2.5 py-1.5 font-medium"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Icon
                        size={14}
                        className={isActive ? "text-current" : "text-[var(--text-2)]"}
                        aria-hidden="true"
                      />
                      <span className="truncate">{shortLabel}</span>
                    </span>
                    <span
                      className={`text-[11px] tabular-nums ${
                        isActive ? "text-current opacity-85" : "text-[var(--text-2)]"
                      }`}
                    >
                      {category.skills.length}
                    </span>
                  </button>
                );
              })}
            </nav>
          </aside>
        )}

        <div className="os-scroll flex-1 min-w-0 overflow-y-auto p-5 sm:p-6 bg-[var(--bg)]">
          {displayedGroups.length === 0 ? (
            <div className="os-card flex h-44 flex-col items-center justify-center p-6 text-center">
              <p className="text-[13px] font-medium text-[var(--text)]">
                No skills matched &quot;{searchQuery}&quot;
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="os-btn-secondary os-focus-ring mt-2.5 px-3 py-1 text-[12px]"
              >
                Reset search
              </button>
            </div>
          ) : (
            <div className="mx-auto max-w-2xl space-y-6">
              {displayedGroups.map((group) => {
                const GroupIcon = CATEGORY_ICONS[group.icon];
                return (
                  <section key={group.id} className="space-y-3.5">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[var(--fill)] text-[var(--text-2)]">
                        <GroupIcon size={18} aria-hidden="true" />
                      </div>
                      <div>
                        <h2 className="text-[16px] font-semibold text-[var(--text)]">
                          {group.name}
                        </h2>
                        <p className="text-[12px] text-[var(--text-2)] leading-relaxed">
                          {group.description}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {group.skills.map((skill, idx) => (
                        <div key={skill.name} className="os-card p-4 space-y-2">
                          <div className="flex items-center justify-between gap-3">
                            <h3 className="text-[13px] font-semibold text-[var(--text)]">
                              {skill.name}
                            </h3>
                            <span className="text-[12px] font-medium tabular-nums text-[var(--text-2)]">
                              {skill.level}%
                            </span>
                          </div>

                          <div
                            role="progressbar"
                            aria-label={skill.name}
                            aria-valuenow={skill.level}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--fill)]"
                          >
                            <motion.div
                              key={`${group.id}-${skill.name}`}
                              initial={
                                prefersReducedMotion
                                  ? { scaleX: skill.level / 100 }
                                  : { scaleX: 0 }
                              }
                              animate={{ scaleX: skill.level / 100 }}
                              transition={
                                prefersReducedMotion
                                  ? { duration: 0 }
                                  : {
                                      type: "spring",
                                      stiffness: 240,
                                      damping: 26,
                                      delay: idx * 0.04,
                                    }
                              }
                              style={{ originX: 0, width: "100%" }}
                              className="h-full rounded-full bg-[var(--accent)] will-change-transform"
                            />
                          </div>

                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {skill.tags.map((tag) => (
                              <span key={tag} className="os-tag font-sans">
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {isMobileOS && (
        <nav
          aria-label="Skill categories"
          className="os-sidebar flex shrink-0 items-center justify-around gap-1 border-r-0 border-t border-[var(--separator)] px-1.5 py-1"
        >
          {skillCategories.map((category) => {
            const Icon = CATEGORY_ICONS[category.icon];
            const isActive = !normalizedQuery && selectedCatId === category.id;
            const shortLabel =
              category.id === "programming"
                ? "Tools"
                : category.id === "ecommerce"
                  ? "Shopify"
                  : SIDEBAR_LABELS[category.id] ?? category.name;

            return (
              <button
                key={category.id}
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCatId(category.id);
                }}
                aria-current={isActive ? "page" : undefined}
                className={`os-focus-ring flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[6px] px-1 text-[11px] font-medium transition-colors ${
                  isActive
                    ? "bg-[var(--fill-hover)] text-[var(--accent)]"
                    : "text-[var(--text-2)] active:bg-[var(--fill)]"
                }`}
              >
                <Icon size={14} aria-hidden="true" />
                <span className="truncate">{shortLabel}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}

export default function SkillsApp() {
  return <SkillsContent />;
}
