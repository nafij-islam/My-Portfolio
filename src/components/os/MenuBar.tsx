"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AudioLines,
  BatteryCharging,
  Check,
  Moon,
  Search,
  SlidersHorizontal,
  Sun,
  Wifi,
} from "lucide-react";
import { useOSStore, type OSAccentId, type OSAppId } from "@/store/os-store";
import { useSharedMinuteClock } from "@/lib/shared-clock";
import { ACCENT_PRESETS, APP_TITLES } from "@/components/os/os-config";
import { profile } from "@/data/profile";

function triggerDirectResumeDownload() {
  if (typeof document === "undefined") return;
  const link = document.createElement("a");
  link.href = profile.resumeUrl;
  link.download = profile.resumeFilename;
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

type MenuKey = "system" | "File" | "Edit" | "View" | "Go" | "Window" | "Help";

interface MenuItemConfig {
  id: string;
  label: string;
  shortcut?: string;
  disabled?: boolean;
  dividerBefore?: boolean;
  active?: boolean;
  onSelect: () => void;
}

const MENU_NAMES: Array<Exclude<MenuKey, "system">> = [
  "File",
  "Edit",
  "View",
  "Go",
  "Window",
  "Help",
];

function formatMenuClock(date: Date): string {
  const datePart = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
  const timePart = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
  return `${datePart}  ${timePart}`;
}

export function MenuBar() {
  const windows = useOSStore((s) => s.windows);
  const focusedWindowId = useOSStore((s) => s.focusedWindowId);
  const theme = useOSStore((s) => s.theme);
  const accent = useOSStore((s) => s.accent);
  const dockMagnification = useOSStore((s) => s.dockMagnification);
  const spotlightOpen = useOSStore((s) => s.spotlightOpen);
  const notificationCenterOpen = useOSStore((s) => s.notificationCenterOpen);
  const notifications = useOSStore((s) => s.notifications);
  const openApp = useOSStore((s) => s.openApp);
  const openSettingsTab = useOSStore((s) => s.openSettingsTab);
  const openContactWithSubject = useOSStore((s) => s.openContactWithSubject);
  const focusWindow = useOSStore((s) => s.focusWindow);
  const minimizeWindow = useOSStore((s) => s.minimizeWindow);
  const minimizeAllWindows = useOSStore((s) => s.minimizeAllWindows);
  const closeWindow = useOSStore((s) => s.closeWindow);
  const toggleFullscreen = useOSStore((s) => s.toggleFullscreen);
  const setTheme = useOSStore((s) => s.setTheme);
  const setAccent = useOSStore((s) => s.setAccent);
  const setDockMagnification = useOSStore((s) => s.setDockMagnification);
  const setSpotlightOpen = useOSStore((s) => s.setSpotlightOpen);
  const setNotificationCenterOpen = useOSStore((s) => s.setNotificationCenterOpen);
  const setClassicView = useOSStore((s) => s.setClassicView);
  const startTour = useOSStore((s) => s.startTour);

  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null);
  const [controlCenterOpen, setControlCenterOpen] = useState(false);
  const [menuNotice, setMenuNotice] = useState<string | null>(null);
  const clockNow = useSharedMinuteClock();
  const barRef = useRef<HTMLElement>(null);

  const focusedWindow = useMemo(
    () => windows.find((w) => w.id === focusedWindowId) ?? null,
    [windows, focusedWindowId]
  );

  const focusedAppName = focusedWindow
    ? APP_TITLES[focusedWindow.appId] ?? focusedWindow.title
    : APP_TITLES.finder;

  const isAssistantOpen = windows.some((w) => w.appId === "messages" && !w.minimized);
  const hasFullscreenWindow = windows.some((w) => w.fullscreen && !w.minimized);
  const hasUnreadNotifications = notifications.some((n) => n.unread);

  const clockText = useMemo(
    () => (clockNow ? formatMenuClock(clockNow) : ""),
    [clockNow]
  );

  useEffect(() => {
    if (hasFullscreenWindow) {
      setOpenMenu(null);
      setControlCenterOpen(false);
    }
  }, [hasFullscreenWindow]);

  useEffect(() => {
    if (!openMenu && !controlCenterOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
        setControlCenterOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenu(null);
        setControlCenterOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenu, controlCenterOpen]);

  const flashMenuNotice = useCallback((msg: string) => {
    setMenuNotice(msg);
    setTimeout(() => setMenuNotice((cur) => (cur === msg ? null : cur)), 1800);
  }, []);

  const triggerAction = useCallback((fn: () => void) => {
    fn();
    setOpenMenu(null);
  }, []);

  const launchApp = useCallback(
    (appId: OSAppId) => {
      triggerAction(() => openApp(appId));
    },
    [openApp, triggerAction]
  );

  const menus: Record<MenuKey, MenuItemConfig[]> = useMemo(() => {
    const windowItems: MenuItemConfig[] =
      windows.length === 0
        ? [
            {
              id: "no-windows",
              label: "No Open Windows",
              disabled: true,
              onSelect: () => {},
            },
          ]
        : windows.map((win) => ({
            id: `win-${win.id}`,
            label: `${win.title}${win.minimized ? " (Minimized)" : ""}`,
            active: win.id === focusedWindowId,
            onSelect: () => triggerAction(() => focusWindow(win.id)),
          }));

    if (windows.some((w) => !w.minimized)) {
      windowItems.push({
        id: "win-minimize-all",
        label: "Minimize All",
        dividerBefore: true,
        onSelect: () => triggerAction(() => minimizeAllWindows()),
      });
    }

    if (focusedWindow) {
      windowItems.push(
        {
          id: "win-minimize",
          label: "Minimize",
          shortcut: "⌘M",
          dividerBefore: !windows.some((w) => !w.minimized),
          onSelect: () => triggerAction(() => minimizeWindow(focusedWindow.id)),
        },
        {
          id: "win-close",
          label: "Close Window",
          shortcut: "⌘W",
          onSelect: () => triggerAction(() => closeWindow(focusedWindow.id)),
        }
      );
    }

    return {
      system: [
        {
          id: "sys-about",
          label: "About This Portfolio",
          onSelect: () => launchApp("notes"),
        },
        {
          id: "sys-guide",
          label: "Keyboard Shortcuts",
          dividerBefore: true,
          onSelect: () => launchApp("guide"),
        },
        {
          id: "sys-settings",
          label: "System Settings...",
          onSelect: () => launchApp("settings"),
        },
        {
          id: "sys-classic",
          label: "Classic Portfolio View",
          onSelect: () => triggerAction(() => setClassicView(true)),
        },
        {
          id: "sys-spotlight",
          label: "Spotlight Search",
          shortcut: "⌘K",
          dividerBefore: true,
          onSelect: () => triggerAction(() => setSpotlightOpen(true)),
        },
      ],
      File: [
        {
          id: "file-projects",
          label: "Open Projects",
          onSelect: () => launchApp("photos"),
        },
        {
          id: "file-resume",
          label: "Open Resume.pdf",
          onSelect: () => launchApp("resume"),
        },
        {
          id: "file-download-resume",
          label: "Download Resume",
          onSelect: () =>
            triggerAction(() => {
              triggerDirectResumeDownload();
              flashMenuNotice("Downloaded");
            }),
        },
        {
          id: "file-hire",
          label: "New Hire Inquiry...",
          dividerBefore: true,
          onSelect: () => launchApp("mail"),
        },
        ...(focusedWindow
          ? [
              {
                id: "file-minimize",
                label: "Minimize",
                shortcut: "⌘M",
                dividerBefore: true,
                onSelect: () => triggerAction(() => minimizeWindow(focusedWindow.id)),
              },
              {
                id: "file-close",
                label: "Close Window",
                shortcut: "⌘W",
                onSelect: () => triggerAction(() => closeWindow(focusedWindow.id)),
              },
            ]
          : []),
      ],
      Edit: [
        {
          id: "edit-copy-url",
          label: "Copy Portfolio URL",
          onSelect: () =>
            triggerAction(() => {
              void navigator.clipboard?.writeText("https://www.nafij.com");
              flashMenuNotice("URL copied");
            }),
        },
        {
          id: "edit-copy-email",
          label: "Copy Email Address",
          onSelect: () =>
            triggerAction(() => {
              void navigator.clipboard?.writeText(profile.email);
              flashMenuNotice("Email copied");
            }),
        },
      ],
      View: [
        {
          id: "view-theme",
          label: `Switch to ${theme === "dark" ? "Light" : "Dark"} Appearance`,
          onSelect: () =>
            triggerAction(() => setTheme(theme === "dark" ? "light" : "dark")),
        },
        {
          id: "view-control-center",
          label: "Control Center",
          onSelect: () => {
            setOpenMenu(null);
            setControlCenterOpen((v) => !v);
          },
        },
        {
          id: "view-classic",
          label: "Switch to Classic Portfolio View",
          onSelect: () => triggerAction(() => setClassicView(true)),
        },
        {
          id: "view-fullscreen",
          label: focusedWindow?.fullscreen ? "Exit Full Screen" : "Enter Full Screen",
          shortcut: "⌥Green",
          disabled: !focusedWindow || focusedWindow.minimized,
          dividerBefore: true,
          onSelect: () => {
            if (focusedWindow) {
              triggerAction(() => toggleFullscreen(focusedWindow.id));
            }
          },
        },
        {
          id: "view-spotlight",
          label: "Toggle Spotlight Search",
          shortcut: "⌘K",
          dividerBefore: true,
          onSelect: () => triggerAction(() => setSpotlightOpen(!spotlightOpen)),
        },
      ],
      Go: [
        {
          id: "go-home",
          label: "Home (Desktop)",
          onSelect: () => triggerAction(() => minimizeAllWindows()),
        },
        { id: "go-notes", label: "About", onSelect: () => launchApp("notes") },
        { id: "go-photos", label: "Projects", onSelect: () => launchApp("photos") },
        { id: "go-launchpad", label: "Services", onSelect: () => launchApp("launchpad") },
        { id: "go-mail", label: "Contact", onSelect: () => launchApp("mail") },
        { id: "go-resume", label: "Resume.pdf", dividerBefore: true, onSelect: () => launchApp("resume") },
        { id: "go-finder", label: "Finder", onSelect: () => launchApp("finder") },
        { id: "go-messages", label: "Assistant (AI)", onSelect: () => launchApp("messages") },
        { id: "go-calendar", label: "Calendar", onSelect: () => launchApp("calendar") },
        { id: "go-weather", label: "Weather", onSelect: () => launchApp("weather") },
        { id: "go-clock", label: "Clock", onSelect: () => launchApp("clock") },
        { id: "go-preview", label: "Client Quick View", onSelect: () => launchApp("preview") },
        { id: "go-terminal", label: "Terminal", onSelect: () => launchApp("terminal") },
        { id: "go-skills", label: "Skills", onSelect: () => triggerAction(() => openSettingsTab("skills")) },
        { id: "go-settings", label: "System Settings", onSelect: () => launchApp("settings") },
        {
          id: "go-linkedin",
          label: "LinkedIn Profile",
          dividerBefore: true,
          onSelect: () => launchApp("linkedin"),
        },
      ],
      Window: windowItems,
      Help: [
        {
          id: "help-tour",
          label: "Guided Tour",
          onSelect: () => triggerAction(() => startTour()),
        },
        {
          id: "help-guide",
          label: "Keyboard Shortcuts",
          onSelect: () => launchApp("guide"),
        },
        {
          id: "help-contact",
          label: "Contact Nafij",
          onSelect: () =>
            triggerAction(() =>
              openContactWithSubject("Hi Nafij — Question from Portfolio")
            ),
        },
        {
          id: "help-ai",
          label: "Ask Voice / AI Assistant",
          onSelect: () => launchApp("messages"),
        },
        {
          id: "help-github",
          label: "View Source on GitHub",
          dividerBefore: true,
          onSelect: () =>
            triggerAction(() => {
              window.open(
                "https://github.com/nafij-islam/",
                "_blank",
                "noopener,noreferrer"
              );
            }),
        },
      ],
    };
  }, [
    windows,
    focusedWindowId,
    focusedWindow,
    theme,
    spotlightOpen,
    launchApp,
    openSettingsTab,
    openContactWithSubject,
    triggerAction,
    focusWindow,
    minimizeWindow,
    minimizeAllWindows,
    closeWindow,
    toggleFullscreen,
    setTheme,
    setSpotlightOpen,
    setClassicView,
    startTour,
    flashMenuNotice,
  ]);

  const toggleMenu = (key: MenuKey) => {
    setOpenMenu((current) => (current === key ? null : key));
  };

  return (
    <header
      ref={barRef}
      aria-hidden={hasFullscreenWindow}
      className={`os-menubar fixed top-0 left-0 right-0 z-50 px-3 flex items-center justify-between text-[13px] select-none transition-transform duration-200 ease-out ${
        hasFullscreenWindow ? "-translate-y-full pointer-events-none" : "translate-y-0"
      }`}
    >
      {/* Left: Brand Logo, Focused App Name, Standard Menus */}
      <div className="flex items-center gap-1 min-w-0">
        <div className="relative">
          <button
            type="button"
            onClick={() => toggleMenu("system")}
            onMouseEnter={() => openMenu && setOpenMenu("system")}
            aria-label="Nafij OS System Menu"
            aria-haspopup="menu"
            aria-expanded={openMenu === "system"}
            className={`os-focus-ring px-2 h-6 rounded-[4px] flex items-center justify-center transition-colors ${
              openMenu === "system" ? "bg-[var(--fill-hover)]" : "hover:bg-[var(--fill)]"
            }`}
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              className="w-3.5 h-3.5 text-[var(--text)]"
              aria-hidden="true"
            >
              <rect
                x="2"
                y="2"
                width="16"
                height="16"
                rx="4.5"
                stroke="currentColor"
                strokeOpacity="0.85"
                strokeWidth="1.6"
              />
              <path
                d="M6.5 13.5V6.5L13.5 13.5V6.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          {openMenu === "system" && (
            <MenuDropdown items={menus.system} align="left" />
          )}
        </div>

        <span className="px-2 text-[13px] font-semibold text-[var(--text)] truncate max-w-[140px]">
          {focusedAppName}
        </span>

        <nav
          role="menubar"
          aria-label="Application menu bar"
          className="hidden md:flex items-center"
        >
          {MENU_NAMES.map((name, menuIdx) => {
            const isActive = openMenu === name;
            return (
              <div key={name} className="relative">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => toggleMenu(name)}
                  onMouseEnter={() => openMenu && setOpenMenu(name)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowRight") {
                      e.preventDefault();
                      setOpenMenu(MENU_NAMES[(menuIdx + 1) % MENU_NAMES.length]);
                    } else if (e.key === "ArrowLeft") {
                      e.preventDefault();
                      setOpenMenu(
                        MENU_NAMES[(menuIdx - 1 + MENU_NAMES.length) % MENU_NAMES.length]
                      );
                    }
                  }}
                  aria-haspopup="menu"
                  aria-expanded={isActive}
                  className={`os-focus-ring px-2.5 h-6 rounded-[4px] text-[13px] font-medium transition-colors ${
                    isActive
                      ? "bg-[var(--fill-hover)] text-[var(--text)]"
                      : "text-[var(--text)] hover:bg-[var(--fill)]"
                  }`}
                >
                  {name}
                </button>
                {isActive && <MenuDropdown items={menus[name]} align="left" />}
              </div>
            );
          })}
        </nav>
      </div>

      {/* Right: Assistant, Spotlight, Control Center, Wifi, Battery, Live Clock */}
      <div className="relative flex items-center gap-2 shrink-0">
        {menuNotice && (
          <span
            role="status"
            aria-live="polite"
            className="os-tag text-[11px] text-[var(--text)]"
          >
            {menuNotice}
          </span>
        )}

        <button
          type="button"
          onClick={() => {
            setOpenMenu(null);
            setControlCenterOpen(false);
            openApp("messages");
          }}
          aria-label="Open Nafij AI Assistant"
          aria-pressed={isAssistantOpen}
          title="Nafij AI Assistant"
          className={`os-focus-ring p-1 rounded-[4px] transition-colors ${
            isAssistantOpen
              ? "bg-[var(--fill-hover)] text-[var(--text)]"
              : "text-[var(--text)] hover:bg-[var(--fill)]"
          }`}
        >
          <AudioLines size={14} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => {
            setOpenMenu(null);
            setControlCenterOpen(false);
            setSpotlightOpen(!spotlightOpen);
          }}
          aria-label="Open Spotlight search"
          aria-pressed={spotlightOpen}
          className="os-focus-ring p-1 rounded-[4px] hover:bg-[var(--fill)] text-[var(--text)] transition-colors"
        >
          <Search size={13} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => {
            setOpenMenu(null);
            setNotificationCenterOpen(false);
            setControlCenterOpen((v) => !v);
          }}
          aria-label="Open Control Center"
          aria-expanded={controlCenterOpen}
          className={`os-focus-ring p-1 rounded-[4px] transition-colors ${
            controlCenterOpen
              ? "bg-[var(--fill-hover)] text-[var(--text)]"
              : "text-[var(--text)] hover:bg-[var(--fill)]"
          }`}
        >
          <SlidersHorizontal size={13} aria-hidden="true" />
        </button>

        <span
          className="hidden sm:inline-flex items-center text-[var(--text)]"
          title="Wi-Fi Connected"
        >
          <Wifi size={14} aria-hidden="true" />
        </span>

        <span
          className="inline-flex items-center gap-1 text-[var(--text)] text-[13px] font-medium"
          title="Battery 100%"
        >
          <BatteryCharging size={15} className="text-[var(--text)]" aria-hidden="true" />
          <span className="hidden sm:inline tabular-nums text-[12px] text-[var(--text-2)]">
            100%
          </span>
        </span>

        <button
          type="button"
          onClick={() => {
            setOpenMenu(null);
            setControlCenterOpen(false);
            setNotificationCenterOpen(!notificationCenterOpen);
          }}
          aria-label="Open Notification Center"
          aria-expanded={notificationCenterOpen}
          className={`os-focus-ring relative inline-flex items-center gap-1.5 rounded-[4px] px-1.5 py-0.5 text-[13px] font-medium tabular-nums transition-colors ${
            notificationCenterOpen
              ? "bg-[var(--fill-hover)] text-[var(--text)]"
              : "text-[var(--text)] hover:bg-[var(--fill)]"
          }`}
        >
          <time suppressHydrationWarning>{clockText || "—"}</time>
          {hasUnreadNotifications && (
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
            />
          )}
        </button>

        {controlCenterOpen && (
          <div
            role="dialog"
            aria-label="Control Center"
            className="os-popover absolute top-full right-0 mt-1.5 w-64 rounded-[12px] p-3 space-y-3 z-50"
          >
            <div className="flex items-center gap-2.5 pb-2 border-b border-[var(--separator)]">
              <Image
                src={profile.avatar128Url}
                alt={profile.avatarAlt}
                width={32}
                height={32}
                sizes="32px"
                className="h-8 w-8 rounded-full object-cover border border-[var(--separator)]"
              />
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[var(--text)] truncate">
                  {profile.name}
                </p>
                <p className="text-[11px] text-[var(--text-2)] truncate">
                  Control Center
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="os-card-interactive os-focus-ring flex items-center gap-2 p-2 text-left"
              >
                {theme === "dark" ? (
                  <Moon size={14} className="text-[var(--accent)]" aria-hidden="true" />
                ) : (
                  <Sun size={14} className="text-[var(--accent)]" aria-hidden="true" />
                )}
                <span className="text-[12px] font-medium capitalize">
                  {theme} Mode
                </span>
              </button>

              <button
                type="button"
                onClick={() => setDockMagnification(!dockMagnification)}
                className="os-card-interactive os-focus-ring flex items-center justify-between p-2 text-left"
              >
                <span className="text-[12px] font-medium">Dock Zoom</span>
                <span className="text-[11px] text-[var(--text-2)]">
                  {dockMagnification ? "On" : "Off"}
                </span>
              </button>
            </div>

            <div className="space-y-1.5">
              <p className="os-sidebar-header">Accent Color</p>
              <div className="flex items-center justify-between gap-1">
                {Object.values(ACCENT_PRESETS).map((preset) => {
                  const selected = accent === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setAccent(preset.id as OSAccentId)}
                      aria-label={`Set ${preset.label} accent`}
                      aria-pressed={selected}
                      data-swatch={preset.id}
                      className="os-accent-swatch os-focus-ring flex h-6 w-6 items-center justify-center rounded-full text-primary-foreground"
                    >
                      {selected && <Check size={11} strokeWidth={3} aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1 border-t border-[var(--separator)]">
              <button
                type="button"
                onClick={() => {
                  setControlCenterOpen(false);
                  openApp("settings");
                }}
                className="os-btn-secondary os-focus-ring flex-1 py-1 text-[12px]"
              >
                Settings...
              </button>
              <button
                type="button"
                onClick={() => {
                  setControlCenterOpen(false);
                  setClassicView(true);
                }}
                className="os-btn-secondary os-focus-ring flex-1 py-1 text-[12px]"
              >
                Classic View
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

interface MenuDropdownProps {
  items: MenuItemConfig[];
  align: "left" | "right";
}

function MenuDropdown({ items, align }: MenuDropdownProps) {
  return (
    <div
      role="menu"
      className={`os-popover absolute top-full mt-1 min-w-[220px] p-1 z-50 ${
        align === "right" ? "right-0" : "left-0"
      }`}
    >
      {items.map((item) => (
        <div key={item.id}>
          {item.dividerBefore && (
            <div role="separator" className="my-1 h-px bg-[var(--separator)] mx-1.5" />
          )}
          <button
            type="button"
            role="menuitem"
            disabled={item.disabled}
            onClick={item.onSelect}
            className="os-menu-item os-focus-ring w-full px-2.5 text-left font-medium flex items-center justify-between gap-4 disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-[var(--text)] transition-colors group"
          >
            <span className="flex items-center gap-2 truncate">
              {item.active && (
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-current shrink-0"
                />
              )}
              <span className="truncate">{item.label}</span>
            </span>
            {item.shortcut && (
              <span className="text-[11px] text-[var(--text-2)] group-hover:text-current font-sans shrink-0">
                {item.shortcut}
              </span>
            )}
          </button>
        </div>
      ))}
    </div>
  );
}
