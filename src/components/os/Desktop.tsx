"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { useOSStore, type OSAppId } from "@/store/os-store";
import {
  DESKTOP_ICONS,
  type DesktopIconItem,
} from "@/components/os/os-config";
import { DesktopFileIcon } from "@/components/os/AppIcons";
import { Wallpaper } from "@/components/os/Wallpaper";
import { MenuBar } from "@/components/os/MenuBar";
import { Dock } from "@/components/os/Dock";
import { WindowManager } from "@/components/os/WindowManager";
import { OSDataProvider } from "@/components/os/OSDataContext";
import { SpotlightModal } from "@/components/os/SpotlightModal";
import { DesktopWidgets } from "@/components/os/DesktopWidgets";
import { Notifications } from "@/components/os/Notifications";
import { GuidedTour } from "@/components/os/GuidedTour";
import { BootScreen } from "@/components/os/BootScreen";
import { IOSShell } from "@/components/os/IOSShell";
import { useDeviceTier } from "@/components/os/useDeviceTier";
import type { PublicAboutData } from "@/lib/server/public-about";

const DEEP_LINK_ALIAS: Record<string, OSAppId> = {
  about: "notes",
  notes: "notes",
  projects: "photos",
  photos: "photos",
  contact: "mail",
  mail: "mail",
  resume: "resume",
  cv: "resume",
  terminal: "terminal",
  finder: "finder",
  services: "launchpad",
  launchpad: "launchpad",
  assistant: "messages",
  messages: "messages",
  quickview: "preview",
  preview: "preview",
  calendar: "calendar",
  weather: "weather",
  clock: "clock",
  settings: "settings",
  skills: "settings",
  guide: "guide",
  shortcuts: "guide",
  trash: "trash",
  spotify: "spotify",
};

const APP_URL_SLUGS: Partial<Record<OSAppId, string>> = {
  notes: "about",
  photos: "projects",
  mail: "contact",
  launchpad: "services",
  messages: "assistant",
};

const ClassicPortfolio = dynamic(
  () => import("@/components/os/ClassicPortfolio"),
  {
    loading: () => (
      <div className="min-h-screen bg-background text-white flex items-center justify-center text-sm">
        Loading Classic Portfolio View...
      </div>
    ),
    ssr: false,
  }
);

const DESKTOP_ICONS_STORAGE_KEY = "nafij-os-desktop-icons-v1";
const GRID_CELL_W = 104;
const GRID_CELL_H = 112;
const GRID_PAD_X = 20;
const GRID_PAD_TOP = 16;
const GRID_PAD_BOTTOM = 24;

interface DesktopGridCoord {
  colFromRight: number;
  row: number;
}

type DesktopIconPositionMap = Record<string, DesktopGridCoord>;

function buildDefaultPositions(): DesktopIconPositionMap {
  const initial: DesktopIconPositionMap = {};
  DESKTOP_ICONS.forEach((item, index) => {
    initial[item.id] = { colFromRight: 0, row: index };
  });
  return initial;
}

function readSavedDesktopPositions(): DesktopIconPositionMap {
  const defaults = buildDefaultPositions();
  if (typeof window === "undefined") return defaults;
  try {
    const raw = window.localStorage.getItem(DESKTOP_ICONS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return defaults;
    const record = parsed as Record<string, unknown>;
    const merged: DesktopIconPositionMap = { ...defaults };
    for (const item of DESKTOP_ICONS) {
      const candidate = record[item.id];
      if (
        candidate &&
        typeof candidate === "object" &&
        "colFromRight" in candidate &&
        "row" in candidate &&
        typeof (candidate as DesktopGridCoord).colFromRight === "number" &&
        typeof (candidate as DesktopGridCoord).row === "number" &&
        Number.isFinite((candidate as DesktopGridCoord).colFromRight) &&
        Number.isFinite((candidate as DesktopGridCoord).row)
      ) {
        merged[item.id] = {
          colFromRight: Math.max(
            0,
            Math.round((candidate as DesktopGridCoord).colFromRight)
          ),
          row: Math.max(0, Math.round((candidate as DesktopGridCoord).row)),
        };
      }
    }
    return merged;
  } catch {
    return defaults;
  }
}

function saveDesktopPositions(positions: DesktopIconPositionMap): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      DESKTOP_ICONS_STORAGE_KEY,
      JSON.stringify(positions)
    );
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function findNearestFreeCell(
  target: DesktopGridCoord,
  iconId: string,
  positions: DesktopIconPositionMap,
  maxCols: number,
  maxRows: number
): DesktopGridCoord {
  const isOccupied = (c: number, r: number) =>
    DESKTOP_ICONS.some((other) => {
      if (other.id === iconId) return false;
      const pos = positions[other.id];
      if (!pos) return false;
      const clampedC = Math.max(0, Math.min(pos.colFromRight, maxCols - 1));
      const clampedR = Math.max(0, Math.min(pos.row, maxRows - 1));
      return clampedC === c && clampedR === r;
    });

  if (!isOccupied(target.colFromRight, target.row)) return target;

  let best: DesktopGridCoord | null = null;
  let bestDist = Infinity;
  for (let c = 0; c < maxCols; c += 1) {
    for (let r = 0; r < maxRows; r += 1) {
      if (isOccupied(c, r)) continue;
      const dist = Math.hypot(c - target.colFromRight, r - target.row);
      if (dist < bestDist) {
        bestDist = dist;
        best = { colFromRight: c, row: r };
      }
    }
  }
  return best ?? target;
}

interface DesktopProps {
  aboutData: PublicAboutData;
  crawlerSummary: ReactNode;
}

interface ContextMenuState {
  x: number;
  y: number;
}

/**
 * Full-screen macOS-style desktop shell with responsive image/CSS wallpaper,
 * draggable grid-snapping desktop shortcuts, widgets, Classic View mode, and iOS shell.
 */
export function Desktop({ aboutData, crawlerSummary }: DesktopProps) {
  const tier = useDeviceTier();
  const [selectedIconId, setSelectedIconId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [iconPositions, setIconPositions] = useState<DesktopIconPositionMap>(
    buildDefaultPositions
  );
  const [workspaceSize, setWorkspaceSize] = useState({ width: 1280, height: 700 });

  const workspaceRef = useRef<HTMLDivElement>(null);
  const iconElRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const suppressClickIdRef = useRef<string | null>(null);

  const openApp = useOSStore((s) => s.openApp);
  const openFinderLocation = useOSStore((s) => s.openFinderLocation);
  const openSettingsTab = useOSStore((s) => s.openSettingsTab);
  const clampAllWindowsToViewport = useOSStore(
    (s) => s.clampAllWindowsToViewport
  );
  const windows = useOSStore((s) => s.windows);
  const focusedWindowId = useOSStore((s) => s.focusedWindowId);
  const mobileActiveApp = useOSStore((s) => s.mobileActiveApp);
  const classicView = useOSStore((s) => s.classicView);
  const hydrateSettings = useOSStore((s) => s.hydrateSettings);
  const [deepLinkDone, setDeepLinkDone] = useState(false);

  useEffect(() => {
    hydrateSettings();
    setIconPositions(readSavedDesktopPositions());
  }, [hydrateSettings]);

  // Handle /?open=<appId> deep links once tier is known
  useEffect(() => {
    if (!tier || deepLinkDone) return;
    const params = new URLSearchParams(window.location.search);
    const rawOpen = params.get("open")?.trim().toLowerCase();
    if (rawOpen) {
      if (rawOpen === "skills") {
        openSettingsTab("skills");
      } else {
        const targetApp = DEEP_LINK_ALIAS[rawOpen];
        if (targetApp) {
          openApp(targetApp);
        }
      }
    }
    setDeepLinkDone(true);
  }, [tier, deepLinkDone, openApp, openSettingsTab]);

  // Keep URL synced with active focused app using history.replaceState
  useEffect(() => {
    if (!tier || !deepLinkDone || classicView) return;
    let activeApp: OSAppId | null = null;
    if (tier === "mobile") {
      activeApp = mobileActiveApp;
    } else if (focusedWindowId) {
      const win = windows.find((w) => w.id === focusedWindowId && !w.minimized);
      activeApp = win?.appId ?? null;
    }
    const slug = activeApp ? (APP_URL_SLUGS[activeApp] ?? activeApp) : null;
    const nextUrl = slug ? `/?open=${encodeURIComponent(slug)}` : "/";
    const curUrl = `${window.location.pathname}${window.location.search}`;
    if (curUrl !== nextUrl) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [tier, deepLinkDone, classicView, mobileActiveApp, focusedWindowId, windows]);

  // Clamp windows on browser resize so no window goes off-screen
  useEffect(() => {
    const onResize = () => clampAllWindowsToViewport();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [clampAllWindowsToViewport]);

  useEffect(() => {
    const el = workspaceRef.current;
    if (!el) return;
    const updateSize = () => {
      setWorkspaceSize({
        width: el.clientWidth || window.innerWidth,
        height: el.clientHeight || Math.max(400, window.innerHeight - 108),
      });
    };
    updateSize();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateSize);
      return () => window.removeEventListener("resize", updateSize);
    }
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [tier, classicView]);

  useEffect(() => {
    if (!contextMenu) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setContextMenu(null);
    };
    const handleScrollOrResize = () => setContextMenu(null);
    window.addEventListener("keydown", handleKey);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [contextMenu]);

  const handleDesktopContextMenu = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (tier === "mobile" || tier === null) return;
    const target = e.target as HTMLElement;
    if (target.closest("[data-os-window], header, nav, aside, [role='dialog']")) {
      return;
    }
    e.preventDefault();
    const menuW = 216;
    const menuH = 128;
    const x = Math.max(8, Math.min(e.clientX, window.innerWidth - menuW - 8));
    const y = Math.max(36, Math.min(e.clientY, window.innerHeight - menuH - 8));
    setContextMenu({ x, y });
  };

  const gridMetrics = useMemo(() => {
    const maxCols = Math.max(
      1,
      Math.floor((workspaceSize.width - GRID_PAD_X * 2) / GRID_CELL_W)
    );
    const maxRows = Math.max(
      4,
      Math.floor(
        (workspaceSize.height - 28 - 82 - GRID_PAD_TOP - GRID_PAD_BOTTOM) /
          GRID_CELL_H
      )
    );
    return { maxCols, maxRows };
  }, [workspaceSize.height, workspaceSize.width]);

  const getPixelCoords = useCallback(
    (coord: DesktopGridCoord) => {
      const col = Math.max(0, Math.min(coord.colFromRight, gridMetrics.maxCols - 1));
      const row = Math.max(0, Math.min(coord.row, gridMetrics.maxRows - 1));
      const x = Math.max(
        GRID_PAD_X,
        workspaceSize.width - GRID_PAD_X - (col + 1) * GRID_CELL_W
      );
      const y = 28 + GRID_PAD_TOP + row * GRID_CELL_H;
      return { x, y };
    },
    [gridMetrics.maxCols, gridMetrics.maxRows, workspaceSize.width]
  );

  const activateDesktopItem = useCallback(
    (item: DesktopIconItem) => {
      if (item.finderLocation) {
        openFinderLocation(item.finderLocation);
        return;
      }
      openApp(item.appId);
    },
    [openApp, openFinderLocation]
  );

  const handleIconPointerDown = (
    item: DesktopIconItem,
    e: ReactPointerEvent<HTMLButtonElement>
  ) => {
    if (e.button !== 0) return;
    const el = iconElRefs.current[item.id];
    if (!el) return;

    const currentCoord = iconPositions[item.id] ?? { colFromRight: 0, row: 0 };
    const origin = getPixelCoords(currentCoord);
    const startX = e.clientX;
    const startY = e.clientY;
    let hasMoved = false;
    let lastDx = 0;
    let lastDy = 0;

    const onPointerMove = (moveEvent: PointerEvent) => {
      lastDx = moveEvent.clientX - startX;
      lastDy = moveEvent.clientY - startY;

      if (!hasMoved && Math.hypot(lastDx, lastDy) >= 5) {
        hasMoved = true;
        suppressClickIdRef.current = item.id;
        setSelectedIconId(item.id);
        el.style.zIndex = "35";
      }

      if (hasMoved) {
        el.style.transform = `translate3d(${lastDx}px, ${lastDy}px, 0)`;
      }
    };

    const onPointerUp = () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);

      el.style.transform = "";
      el.style.zIndex = "";

      if (hasMoved) {
        const droppedX = origin.x + lastDx;
        const droppedY = origin.y + lastDy;
        const rawCol = Math.round(
          (workspaceSize.width - GRID_PAD_X - GRID_CELL_W - droppedX) / GRID_CELL_W
        );
        const rawRow = Math.round((droppedY - 28 - GRID_PAD_TOP) / GRID_CELL_H);
        const clamped: DesktopGridCoord = {
          colFromRight: Math.max(0, Math.min(rawCol, gridMetrics.maxCols - 1)),
          row: Math.max(0, Math.min(rawRow, gridMetrics.maxRows - 1)),
        };

        setIconPositions((prev) => {
          const free = findNearestFreeCell(
            clamped,
            item.id,
            prev,
            gridMetrics.maxCols,
            gridMetrics.maxRows
          );
          const next = { ...prev, [item.id]: free };
          saveDesktopPositions(next);
          return next;
        });

        setTimeout(() => {
          if (suppressClickIdRef.current === item.id) {
            suppressClickIdRef.current = null;
          }
        }, 120);
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
  };

  if (classicView) {
    return (
      <OSDataProvider aboutData={aboutData}>
        <ClassicPortfolio />
      </OSDataProvider>
    );
  }

  return (
    <OSDataProvider aboutData={aboutData}>
      {crawlerSummary}
      <div
        onClick={() => {
          setSelectedIconId(null);
          setContextMenu(null);
        }}
        onContextMenu={handleDesktopContextMenu}
        className="os-desktop-root relative w-screen h-screen supports-[height:100dvh]:h-[100dvh] overflow-hidden select-none font-sans"
      >
        <Wallpaper />

        {tier === "mobile" ? (
          <>
            <IOSShell />
            <SpotlightModal />
            <Notifications />
          </>
        ) : tier === "tablet" || tier === "desktop" ? (
          <>
            <MenuBar />

            {/* Desktop Workspace */}
            <div
              ref={workspaceRef}
              role="application"
              aria-label="Nafij OS Desktop Workspace"
              className="relative z-10 w-full h-full"
            >
              {/* Draggable, grid-snapping Desktop Icons */}
              <section
                aria-label="Desktop Shortcuts"
                className="pointer-events-none absolute inset-0 z-10"
              >
                {DESKTOP_ICONS.map((item) => {
                  const isSelected = selectedIconId === item.id;
                  const coord = iconPositions[item.id] ?? {
                    colFromRight: 0,
                    row: 0,
                  };
                  const pos = getPixelCoords(coord);

                  return (
                    <button
                      key={item.id}
                      ref={(el) => {
                        iconElRefs.current[item.id] = el;
                      }}
                      type="button"
                      onPointerDown={(e) => handleIconPointerDown(item, e)}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (suppressClickIdRef.current === item.id) return;
                        setSelectedIconId(item.id);
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        setSelectedIconId(item.id);
                        activateDesktopItem(item);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          setSelectedIconId(item.id);
                          activateDesktopItem(item);
                        }
                      }}
                      aria-label={`${item.label} — press Enter or double-click to open`}
                      aria-pressed={isSelected}
                      data-selected={isSelected ? "true" : "false"}
                      style={{
                        left: `${pos.x}px`,
                        top: `${pos.y}px`,
                        width: `${GRID_CELL_W}px`,
                      }}
                      className="os-desktop-icon os-focus-ring pointer-events-auto absolute p-2 rounded-[10px] transition-colors flex flex-col items-center gap-1.5 text-center touch-none hover:bg-[var(--fill)]"
                    >
                      <DesktopFileIcon
                        kind={item.kind}
                        size={64}
                        className="w-16 h-16 shrink-0"
                      />
                      <span className="os-desktop-label-shadow text-[12px] font-medium leading-[1.3] text-white line-clamp-2 break-words text-center max-w-full">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </section>

              <DesktopWidgets />

              <WindowManager />
            </div>

            {/* Desktop Right-Click Context Menu */}
            {contextMenu && (
              <div
                role="menu"
                aria-label="Desktop context menu"
                onClick={(e) => e.stopPropagation()}
                style={{
                  top: contextMenu.y,
                  left: contextMenu.x,
                }}
                className="os-popover fixed z-[65] w-52 p-1 text-[13px] font-medium text-[var(--text)]"
              >
                <button
                  type="button"
                  role="menuitem"
                  disabled
                  aria-disabled="true"
                  className="os-menu-item flex w-full items-center justify-between px-2.5 text-left text-[var(--text-3)] cursor-not-allowed"
                >
                  <span>New Folder</span>
                  <span className="text-[11px] text-[var(--text-3)]">Disabled</span>
                </button>

                <div role="separator" className="my-1 mx-1.5 h-px bg-[var(--separator)]" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setContextMenu(null);
                    openSettingsTab("appearance");
                  }}
                  className="os-menu-item os-focus-ring w-full flex items-center px-2.5 text-left transition-colors"
                >
                  Change Wallpaper...
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setContextMenu(null);
                    openApp("notes");
                  }}
                  className="os-menu-item os-focus-ring w-full flex items-center px-2.5 text-left transition-colors"
                >
                  About This Portfolio
                </button>
              </div>
            )}

            <SpotlightModal />
            <Notifications />
            <GuidedTour />
            <Dock isTablet={tier === "tablet"} />
          </>
        ) : null}

        <BootScreen />
      </div>
    </OSDataProvider>
  );
}
