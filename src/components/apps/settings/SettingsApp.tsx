"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  Check,
  Cpu,
  Info,
  Monitor,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
} from "lucide-react";

import { SkillsContent } from "@/components/apps/skills/SkillsApp";
import {
  ACCENT_PRESETS,
  WALLPAPER_OPTIONS,
} from "@/components/os/os-config";
import { useIsMobileOS } from "@/components/os/useDeviceTier";
import { profile } from "@/data/profile";
import {
  useOSStore,
  type OSAccentId,
  type OSDockSize,
  type SettingsTabId,
} from "@/store/os-store";

const SECTIONS: ReadonlyArray<{
  id: SettingsTabId;
  label: string;
  icon: typeof Palette;
}> = [
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "skills", label: "Skills", icon: Cpu },
  { id: "dock", label: "Desktop & Dock", icon: Monitor },
  { id: "about", label: "About This Portfolio", icon: Info },
];

const ACCENT_LIST = Object.values(ACCENT_PRESETS);

const PORTFOLIO_STACK = [
  { name: "Next.js 14", detail: "App Router & Static Prerendering" },
  { name: "React 18", detail: "Client & Server Components" },
  { name: "TypeScript 5.8", detail: "Strict static type safety" },
  { name: "Tailwind CSS 3.4", detail: "Utility-first dark OS design system" },
  { name: "Framer Motion 12", detail: "Spring physics & GPU transforms" },
  { name: "Zustand 5", detail: "Global OS window & settings state" },
  { name: "Web3Forms", detail: "Serverless contact message delivery" },
  { name: "Gemini Live API", detail: "Protected server token & voice route" },
];

export default function SettingsApp() {
  const theme = useOSStore((s) => s.theme);
  const accent = useOSStore((s) => s.accent);
  const wallpaper = useOSStore((s) => s.wallpaper);
  const dockSize = useOSStore((s) => s.dockSize);
  const dockMagnification = useOSStore((s) => s.dockMagnification);

  const setTheme = useOSStore((s) => s.setTheme);
  const setAccent = useOSStore((s) => s.setAccent);
  const setWallpaper = useOSStore((s) => s.setWallpaper);
  const setDockSize = useOSStore((s) => s.setDockSize);
  const setDockMagnification = useOSStore((s) => s.setDockMagnification);
  const settingsTabDraft = useOSStore((s) => s.settingsTabDraft);
  const clearSettingsTabDraft = useOSStore((s) => s.clearSettingsTabDraft);
  const isMobileOS = useIsMobileOS();

  const [section, setSection] = useState<SettingsTabId>(
    settingsTabDraft ?? "appearance"
  );
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isCompactWindow, setIsCompactWindow] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!settingsTabDraft) return;
    setSection(settingsTabDraft);
    clearSettingsTabDraft();
  }, [settingsTabDraft, clearSettingsTabDraft]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 640;
      setIsCompactWindow(width < 520);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const activeMeta = SECTIONS.find((s) => s.id === section) ?? SECTIONS[0];

  return (
    <div ref={rootRef} className="flex h-full min-h-0 flex-col bg-[var(--bg)] text-[var(--text)]">
      {/* Top Bar */}
      <div
        role="toolbar"
        aria-label="System Settings toolbar"
        className="os-sidebar flex h-11 shrink-0 items-center justify-between border-r-0 border-b border-[var(--separator)] px-3"
      >
        <div className="flex items-center gap-2">
          {!isMobileOS && (
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label={sidebarOpen ? "Hide settings sidebar" : "Show settings sidebar"}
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
          <span className="text-[13px] font-semibold text-[var(--text)]">
            {activeMeta.label}
          </span>
        </div>

        <span className="text-[11px] text-[var(--text-2)]">Saved automatically</span>
      </div>

      {/* Split Pane */}
      <div className="relative flex flex-1 min-h-0">
        {!isMobileOS && sidebarOpen && (
          <aside
            aria-label="Settings sections"
            className={`${
              isCompactWindow
                ? "os-popover absolute inset-y-0 left-0 z-10 w-52"
                : "os-sidebar w-48 shrink-0"
            } p-2 overflow-y-auto`}
          >
            <p className="os-sidebar-header px-2 pb-1.5">Preferences</p>
            <nav aria-label="System Settings" className="space-y-0.5">
              {SECTIONS.map((item) => {
                const Icon = item.icon;
                const isActive = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-selected={isActive ? "true" : "false"}
                    onClick={() => {
                      setSection(item.id);
                      if (isCompactWindow) setSidebarOpen(false);
                    }}
                    aria-current={isActive ? "page" : undefined}
                    className="os-sidebar-row os-focus-ring flex w-full items-center gap-2 px-2.5 py-1.5 font-medium"
                  >
                    <Icon
                      size={14}
                      className={isActive ? "text-current" : "text-[var(--text-2)]"}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        )}

        {/* Main Content Pane */}
        <div className="os-scroll flex-1 min-w-0 overflow-y-auto p-5 sm:p-6 bg-[var(--bg)]">
          <div className="mx-auto max-w-2xl space-y-6">
            {section === "skills" && <SkillsContent embedded />}

            {section === "appearance" && (
              <>
                {/* Theme Dark / Light */}
                <section className="space-y-3">
                  <div>
                    <h2 className="text-[15px] font-semibold text-[var(--text)]">
                      Theme Mode
                    </h2>
                    <p className="text-[12px] text-[var(--text-2)]">
                      Switch desktop atmosphere and shell chrome luminance
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setTheme("dark")}
                      aria-pressed={theme === "dark"}
                      className={`os-focus-ring flex items-center gap-3 rounded-[10px] border p-3 text-left transition-colors ${
                        theme === "dark"
                          ? "border-[var(--accent)] bg-[var(--bg-elevated)]"
                          : "border-[var(--separator)] bg-[var(--bg-elevated)]/60 hover:bg-[var(--bg-elevated)]"
                      }`}
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-[6px] bg-[var(--fill)] text-[var(--text-2)]">
                        <Moon size={16} aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-[13px] font-semibold text-[var(--text)]">Dark</p>
                        <p className="text-[11px] text-[var(--text-2)]">Deep macOS dark</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTheme("light")}
                      aria-pressed={theme === "light"}
                      className={`os-focus-ring flex items-center gap-3 rounded-[10px] border p-3 text-left transition-colors ${
                        theme === "light"
                          ? "border-[var(--accent)] bg-[var(--bg-elevated)]"
                          : "border-[var(--separator)] bg-[var(--bg-elevated)]/60 hover:bg-[var(--bg-elevated)]"
                      }`}
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-[6px] bg-[var(--fill-hover)] text-[var(--text)]">
                        <Sun size={16} aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-[13px] font-semibold text-[var(--text)]">Light</p>
                        <p className="text-[11px] text-[var(--text-2)]">Luminous light tint</p>
                      </div>
                    </button>
                  </div>
                </section>

                {/* Accent Picker */}
                <section className="os-card space-y-3 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-[15px] font-semibold text-[var(--text)]">
                        Accent Color
                      </h2>
                      <p className="text-[12px] text-[var(--text-2)]">
                        Controls selection, links, focus rings, and primary buttons
                      </p>
                    </div>
                    <span className="text-[12px] font-medium text-[var(--text-2)]">
                      {ACCENT_PRESETS[accent].label}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {ACCENT_LIST.map((preset) => {
                      const isSelected = accent === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setAccent(preset.id as OSAccentId)}
                          aria-label={`Select ${preset.label} accent color`}
                          aria-pressed={isSelected}
                          className={`os-focus-ring flex items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                            isSelected
                              ? "bg-[var(--fill-hover)] text-[var(--text)]"
                              : "bg-[var(--fill)] text-[var(--text-2)] hover:text-[var(--text)]"
                          }`}
                        >
                          <span
                            data-swatch={preset.id}
                            className="os-accent-swatch flex h-3.5 w-3.5 items-center justify-center rounded-full text-primary-foreground"
                          >
                            {isSelected && <Check size={9} strokeWidth={3} aria-hidden="true" />}
                          </span>
                          <span>{preset.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Wallpaper Picker */}
                <section className="space-y-3">
                  <div>
                    <h2 className="text-[15px] font-semibold text-[var(--text)]">
                      Wallpaper
                    </h2>
                    <p className="text-[12px] text-[var(--text-2)]">
                      Choose your default macOS wallpaper or a CSS gradient backdrop
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {WALLPAPER_OPTIONS.map((wp) => {
                      const isSelected = wallpaper === wp.id;
                      return (
                        <button
                          key={wp.id}
                          type="button"
                          onClick={() => setWallpaper(wp.id)}
                          aria-pressed={isSelected}
                          className={`os-focus-ring overflow-hidden rounded-[10px] border text-left transition-colors ${
                            isSelected
                              ? "border-[var(--accent)] bg-[var(--bg-elevated)]"
                              : "border-[var(--separator)] bg-[var(--bg-elevated)]/60 hover:bg-[var(--bg-elevated)]"
                          }`}
                        >
                          <div
                            data-wp={wp.id}
                            className="os-wallpaper-swatch h-16 w-full relative overflow-hidden"
                          >
                            {wp.kind === "image" && wp.thumbnailUrl && (
                              <Image
                                src={wp.thumbnailUrl}
                                alt=""
                                fill
                                sizes="240px"
                                quality={75}
                                draggable={false}
                                className="object-cover"
                              />
                            )}
                            {isSelected && (
                              <span className="relative z-10 float-right m-2 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent)] text-primary-foreground">
                                <Check size={11} strokeWidth={3} aria-hidden="true" />
                              </span>
                            )}
                          </div>
                          <div className="p-2.5">
                            <p className="text-[13px] font-semibold text-[var(--text)]">
                              {wp.label}
                            </p>
                            <p className="text-[11px] text-[var(--text-2)] truncate">
                              {wp.subtitle}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </>
            )}

            {section === "dock" && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-[15px] font-semibold text-[var(--text)]">
                    Desktop &amp; Dock
                  </h2>
                  <p className="text-[12px] text-[var(--text-2)]">
                    Adjust floating Dock dimensions and hover magnification physics
                  </p>
                </div>

                {/* Dock Size */}
                <div className="os-card p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[13px] font-semibold text-[var(--text)]">Dock Size</p>
                      <p className="text-[11px] text-[var(--text-2)]">
                        Applies live on tablet and desktop screens
                      </p>
                    </div>
                    <span className="text-[12px] capitalize text-[var(--text-2)]">
                      {dockSize}
                    </span>
                  </div>

                  <div
                    role="group"
                    aria-label="Dock icon size"
                    className="grid grid-cols-3 gap-1 rounded-[6px] border border-[var(--separator)] bg-[var(--bg)] p-1"
                  >
                    {(["small", "medium", "large"] as OSDockSize[]).map((sz) => {
                      const active = dockSize === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setDockSize(sz)}
                          aria-pressed={active}
                          className={`os-focus-ring rounded-[4px] py-1.5 text-[12px] font-medium capitalize transition-colors ${
                            active
                              ? "bg-[var(--bg-elevated)] text-[var(--text)]"
                              : "text-[var(--text-2)] hover:text-[var(--text)]"
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Magnification Switch */}
                <div className="os-card flex items-center justify-between gap-4 p-4">
                  <div>
                    <p className="text-[13px] font-semibold text-[var(--text)]">
                      Dock Magnification
                    </p>
                    <p className="text-[11px] text-[var(--text-2)]">
                      Smoothly scale icons near cursor on hover (respects reduced motion)
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={dockMagnification}
                    aria-label="Toggle dock magnification"
                    onClick={() => setDockMagnification(!dockMagnification)}
                    className={`os-focus-ring relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                      dockMagnification
                        ? "border-transparent bg-[var(--accent)]"
                        : "border-[var(--separator)] bg-[var(--fill)]"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                        dockMagnification ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              </div>
            )}

            {section === "about" && (
              <div className="space-y-5">
                <div className="os-card p-5 text-center space-y-3">
                  <div className="mx-auto relative h-20 w-20 overflow-hidden rounded-full border border-[var(--separator)]">
                    <Image
                      src={profile.avatar512Url}
                      alt={profile.avatarAlt}
                      width={80}
                      height={80}
                      sizes="80px"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="os-tag inline-block font-sans">
                      Nafij OS · Portfolio Desktop
                    </span>
                    <h2 className="text-[18px] font-semibold text-[var(--text)]">
                      {profile.name}
                    </h2>
                    <p className="text-[12px] text-[var(--text-2)]">
                      {profile.heroSubtitle} · {profile.location}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h3 className="os-sidebar-header">Architecture &amp; tech stack</h3>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {PORTFOLIO_STACK.map((item) => (
                      <div key={item.name} className="os-card p-3">
                        <p className="text-[13px] font-semibold text-[var(--text)]">
                          {item.name}
                        </p>
                        <p className="mt-0.5 text-[12px] text-[var(--text-2)]">
                          {item.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {isMobileOS && (
        <nav
          aria-label="System Settings"
          className="os-sidebar flex shrink-0 items-center justify-around gap-1 border-r-0 border-t border-[var(--separator)] px-1.5 py-1"
        >
          {SECTIONS.map((item) => {
            const Icon = item.icon;
            const isActive = section === item.id;
            const shortLabel =
              item.id === "dock"
                ? "Dock"
                : item.id === "skills"
                  ? "Skills"
                  : item.id === "about"
                    ? "About"
                    : "Appearance";
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`os-focus-ring flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[6px] px-2 text-[11px] font-medium transition-colors ${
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
