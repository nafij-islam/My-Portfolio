import { create } from "zustand";
import {
  APP_REGISTRY_MAP,
  APP_TITLES,
  type OSAppId,
} from "@/components/os/app-registry";
import { ACCENT_PRESETS } from "@/components/os/os-config";

export type { OSAppId };

export type OSTheme = "dark" | "light";
export type OSAccentId =
  | "blue"
  | "purple"
  | "pink"
  | "orange"
  | "green"
  | "graphite";
export type OSWallpaperId =
  | "default"
  | "deep-blue"
  | "purple-dusk"
  | "dark-graphite";
export type OSDockSize = "small" | "medium" | "large";

export interface WindowPosition {
  x: number;
  y: number;
}

export interface WindowSize {
  width: number;
  height: number;
}

export interface WidgetLaunchRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface OSWindow {
  id: string;
  appId: OSAppId;
  title: string;
  position: WindowPosition;
  size: WindowSize;
  zIndex: number;
  minimized: boolean;
  maximized: boolean;
  fullscreen: boolean;
  launchRect?: WidgetLaunchRect;
}

export interface PersistedOSSettings {
  theme: OSTheme;
  accent: OSAccentId;
  wallpaper: OSWallpaperId;
  dockSize: OSDockSize;
  dockMagnification: boolean;
  classicView: boolean;
}

export interface PendingAssistantPrompt {
  id: number;
  question: string;
}

export interface OSNotificationItem {
  id: string;
  title: string;
  body: string;
  timeLabel: string;
  unread: boolean;
  actionType?: "reply" | "projects";
}

export interface MobileLaunchOrigin {
  x: number;
  y: number;
  widgetRect?: WidgetLaunchRect;
}

export type SettingsTabId = "skills" | "appearance" | "dock" | "about";
export type FinderLocationTarget =
  | "recents"
  | "desktop"
  | "documents"
  | "projects"
  | "downloads";
export type PhotosViewTarget = "projects" | "library" | "favorites";

export interface OSState extends PersistedOSSettings {
  windows: OSWindow[];
  focusedWindowId: string | null;
  nextZIndex: number;
  mobileActiveApp: OSAppId | null;
  mobileLaunchOrigin: MobileLaunchOrigin | null;
  hasOpenedAssistant: boolean;
  isDraggingWindow: boolean;
  settingsTabDraft: SettingsTabId | null;
  finderLocationDraft: FinderLocationTarget | null;
  photosViewDraft: PhotosViewTarget | null;
  spotlightOpen: boolean;
  notificationCenterOpen: boolean;
  toastVisible: boolean;
  notifications: OSNotificationItem[];
  tourOpen: boolean;
  tourStep: number;
  tourHighlightedAppId: OSAppId | null;
  mailSubjectDraft: string;
  pendingAssistantPrompt: PendingAssistantPrompt | null;
}

export interface OSActions {
  openApp: (appId: OSAppId, origin?: MobileLaunchOrigin | null) => void;
  openSettingsTab: (
    tab: SettingsTabId,
    origin?: MobileLaunchOrigin | null
  ) => void;
  clearSettingsTabDraft: () => void;
  openFinderLocation: (
    location: FinderLocationTarget,
    origin?: MobileLaunchOrigin | null
  ) => void;
  clearFinderLocationDraft: () => void;
  openPhotosSection: (
    section: PhotosViewTarget,
    origin?: MobileLaunchOrigin | null
  ) => void;
  clearPhotosViewDraft: () => void;
  closeMobileApp: () => void;
  openContactWithSubject: (
    subject: string,
    origin?: MobileLaunchOrigin | null
  ) => void;
  clearMailSubjectDraft: () => void;
  askAssistantQuestion: (question: string) => void;
  clearPendingAssistantPrompt: () => void;
  closeWindow: (id: string) => void;
  minimizeWindow: (id: string) => void;
  minimizeAllWindows: () => void;
  clampAllWindowsToViewport: () => void;
  toggleMaximize: (id: string) => void;
  toggleFullscreen: (id: string) => void;
  exitFullscreen: () => void;
  focusWindow: (id: string) => void;
  updateWindowBounds: (
    id: string,
    position: WindowPosition,
    size: WindowSize
  ) => void;
  setTheme: (theme: OSTheme) => void;
  setAccent: (accent: OSAccentId) => void;
  setWallpaper: (wallpaper: OSWallpaperId) => void;
  setDockSize: (dockSize: OSDockSize) => void;
  setDockMagnification: (enabled: boolean) => void;
  setClassicView: (classicView: boolean) => void;
  hydrateSettings: () => void;
  setSpotlightOpen: (open: boolean) => void;
  setNotificationCenterOpen: (open: boolean) => void;
  setToastVisible: (visible: boolean) => void;
  dismissNotification: (id: string) => void;
  markAllNotificationsRead: () => void;
  restoreDefaultNotifications: () => void;
  startTour: () => void;
  setTourStep: (step: number) => void;
  closeTour: () => void;
  setIsDraggingWindow: (dragging: boolean) => void;
}

export type OSStore = OSState & OSActions;

export const MENU_BAR_HEIGHT = 28;
export const DOCK_CLEARANCE = 82;
export const MIN_WINDOW_WIDTH = 360;
export const MIN_WINDOW_HEIGHT = 260;

const LAYOUT_STORAGE_KEY = "nafij-os-window-layouts-v2";
const SETTINGS_STORAGE_KEY = "nafij-os-settings-v1";

const DEFAULT_SETTINGS: PersistedOSSettings = {
  theme: "dark",
  accent: "blue",
  wallpaper: "default",
  dockSize: "medium",
  dockMagnification: true,
  classicView: false,
};

const DEFAULT_SIZES: Record<OSAppId, WindowSize> = {
  finder: { width: 720, height: 470 },
  launchpad: { width: 720, height: 500 },
  notes: { width: 700, height: 480 },
  messages: { width: 520, height: 540 },
  mail: { width: 680, height: 520 },
  photos: { width: 820, height: 530 },
  spotify: { width: 420, height: 320 },
  calendar: { width: 1040, height: 700 },
  preview: { width: 700, height: 520 },
  terminal: { width: 680, height: 430 },
  settings: { width: 700, height: 500 },
  linkedin: { width: 480, height: 360 },
  trash: { width: 400, height: 310 },
  resume: { width: 860, height: 640 },
  guide: { width: 620, height: 460 },
  weather: { width: 900, height: 640 },
  clock: { width: 780, height: 560 },
};

interface SavedWindowLayout {
  position: WindowPosition;
  size: WindowSize;
}

type SavedLayoutMap = Partial<Record<OSAppId, SavedWindowLayout>>;

function getViewportDimensions(): { vw: number; vh: number } {
  if (typeof window === "undefined") {
    return { vw: 1280, vh: 800 };
  }
  return { vw: window.innerWidth, vh: window.innerHeight };
}

function readSavedLayouts(): SavedLayoutMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as SavedLayoutMap;
  } catch {
    return {};
  }
}

function writeSavedLayout(
  appId: OSAppId,
  position: WindowPosition,
  size: WindowSize
): void {
  if (typeof window === "undefined") return;
  try {
    const existing = readSavedLayouts();
    const next: SavedLayoutMap = {
      ...existing,
      [appId]: {
        position: {
          x: Math.round(position.x),
          y: Math.round(position.y),
        },
        size: {
          width: Math.round(size.width),
          height: Math.round(size.height),
        },
      },
    };
    window.localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function readSavedSettings(): Partial<PersistedOSSettings> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as Partial<PersistedOSSettings>;
  } catch {
    return {};
  }
}

function writeSavedSettings(settings: PersistedOSSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function persistSettingsFromState(state: OSState): void {
  writeSavedSettings({
    theme: state.theme,
    accent: state.accent,
    wallpaper: state.wallpaper,
    dockSize: state.dockSize,
    dockMagnification: state.dockMagnification,
    classicView: state.classicView,
  });
}

function isValidSavedLayout(layout: unknown): layout is SavedWindowLayout {
  if (!layout || typeof layout !== "object") return false;
  const candidate = layout as Partial<SavedWindowLayout>;
  const p = candidate.position;
  const s = candidate.size;
  return Boolean(
    p &&
      s &&
      typeof p.x === "number" &&
      Number.isFinite(p.x) &&
      typeof p.y === "number" &&
      Number.isFinite(p.y) &&
      typeof s.width === "number" &&
      Number.isFinite(s.width) &&
      typeof s.height === "number" &&
      Number.isFinite(s.height)
  );
}

function clampInitialBounds(
  desiredPosition: WindowPosition,
  desiredSize: WindowSize
): { position: WindowPosition; size: WindowSize } {
  const { vw, vh } = getViewportDimensions();
  const availW = Math.max(MIN_WINDOW_WIDTH, vw);
  const availH = Math.max(MIN_WINDOW_HEIGHT, vh - MENU_BAR_HEIGHT - DOCK_CLEARANCE);
  const maxDefaultW = Math.max(MIN_WINDOW_WIDTH, Math.floor(availW * 0.9));
  const maxDefaultH = Math.max(MIN_WINDOW_HEIGHT, Math.floor(availH * 0.9));

  const width = Math.min(Math.max(desiredSize.width, MIN_WINDOW_WIDTH), maxDefaultW);
  const height = Math.min(
    Math.max(desiredSize.height, MIN_WINDOW_HEIGHT),
    maxDefaultH
  );

  const maxX = Math.max(8, vw - width - 8);
  const maxY = Math.max(8, availH - height);

  return {
    position: {
      x: Math.min(Math.max(8, Math.round(desiredPosition.x)), maxX),
      y: Math.min(Math.max(8, Math.round(desiredPosition.y)), maxY),
    },
    size: {
      width: Math.round(width),
      height: Math.round(height),
    },
  };
}

const DEFAULT_NOTIFICATIONS: OSNotificationItem[] = [
  {
    id: "freelance-welcome",
    title: "Nafij Islam",
    body: "Open to freelance work. Say hi",
    timeLabel: "Just now",
    unread: true,
    actionType: "reply",
  },
  {
    id: "featured-showcase",
    title: "Featured Portfolio",
    body: "Explore custom Shopify, Bubble.io & Next.js case studies.",
    timeLabel: "Today",
    unread: false,
    actionType: "projects",
  },
];

const TOUR_APP_SEQUENCE: OSAppId[] = ["notes", "photos", "preview", "mail"];

function findTopVisibleWindowId(windows: OSWindow[]): string | null {
  let top: OSWindow | null = null;
  for (const win of windows) {
    if (win.minimized) continue;
    if (!top || win.zIndex > top.zIndex) {
      top = win;
    }
  }
  return top ? top.id : null;
}

export const useOSStore = create<OSStore>((set, get) => ({
  windows: [],
  focusedWindowId: null,
  nextZIndex: 10,
  mobileActiveApp: null,
  mobileLaunchOrigin: null,
  hasOpenedAssistant: false,
  isDraggingWindow: false,
  settingsTabDraft: null,
  finderLocationDraft: null,
  photosViewDraft: null,
  spotlightOpen: false,
  notificationCenterOpen: false,
  toastVisible: false,
  notifications: DEFAULT_NOTIFICATIONS,
  tourOpen: false,
  tourStep: 0,
  tourHighlightedAppId: null,
  mailSubjectDraft: "",
  pendingAssistantPrompt: null,
  ...DEFAULT_SETTINGS,

  openApp: (appId: OSAppId, origin?: MobileLaunchOrigin | null) => {
    const entry = APP_REGISTRY_MAP[appId];
    if (entry && !entry.opensWindow && entry.externalUrl) {
      if (typeof window !== "undefined") {
        window.open(entry.externalUrl, "_blank", "noopener,noreferrer");
      }
      return;
    }

    const markAssistantOpened = appId === "messages";
    const { vw } = getViewportDimensions();
    if (vw < 768) {
      set((prev) => ({
        mobileActiveApp: appId,
        mobileLaunchOrigin: origin ?? null,
        hasOpenedAssistant: prev.hasOpenedAssistant || markAssistantOpened,
        spotlightOpen: false,
        notificationCenterOpen: false,
      }));
      return;
    }

    const state = get();
    const existing = state.windows.find((w) => w.appId === appId);

    if (existing) {
      const zIndex = state.nextZIndex;
      set({
        windows: state.windows.map((w) =>
          w.id === existing.id ? { ...w, minimized: false, zIndex } : w
        ),
        focusedWindowId: existing.id,
        nextZIndex: zIndex + 1,
        hasOpenedAssistant: state.hasOpenedAssistant || markAssistantOpened,
      });
      return;
    }

    const savedLayouts = readSavedLayouts();
    const saved = savedLayouts[appId];
    const defaultSize = DEFAULT_SIZES[appId];
    const cascadeStep = state.windows.length % 7;
    const isTabletViewport = vw >= 768 && vw <= 1024;

    let desiredPos: WindowPosition;
    let desiredSize: WindowSize;

    if (isValidSavedLayout(saved)) {
      desiredPos = { ...saved.position };
      desiredSize = { ...saved.size };
      const hasOverlap = state.windows.some(
        (w) =>
          !w.minimized &&
          Math.abs(w.position.x - desiredPos.x) < 12 &&
          Math.abs(w.position.y - desiredPos.y) < 12
      );
      if (hasOverlap) {
        desiredPos = {
          x: desiredPos.x + 28,
          y: desiredPos.y + 28,
        };
      }
    } else {
      const { vw: curVw, vh: curVh } = getViewportDimensions();
      const availH = Math.max(
        MIN_WINDOW_HEIGHT,
        curVh - MENU_BAR_HEIGHT - DOCK_CLEARANCE
      );
      const fittedW = Math.min(
        defaultSize.width,
        Math.max(MIN_WINDOW_WIDTH, Math.floor(curVw * 0.9))
      );
      const fittedH = Math.min(
        defaultSize.height,
        Math.max(MIN_WINDOW_HEIGHT, Math.floor(availH * 0.9))
      );
      const centeredX = Math.round((curVw - fittedW) / 2);
      const centeredY = Math.round((availH - fittedH) / 2);
      const cascadeOffset = (cascadeStep % 4) * 20;
      desiredPos = {
        x: centeredX + cascadeOffset,
        y: Math.max(8, centeredY + cascadeOffset),
      };
      desiredSize = { width: fittedW, height: fittedH };
    }

    const bounds = clampInitialBounds(desiredPos, desiredSize);
    const zIndex = state.nextZIndex;
    const newId = `win-${appId}-${Date.now()}`;
    const newWindow: OSWindow = {
      id: newId,
      appId,
      title: APP_TITLES[appId] ?? appId,
      position: bounds.position,
      size: bounds.size,
      zIndex,
      minimized: false,
      maximized: isTabletViewport,
      fullscreen: false,
      launchRect: origin?.widgetRect,
    };

    set({
      windows: [...state.windows, newWindow],
      focusedWindowId: newId,
      nextZIndex: zIndex + 1,
      hasOpenedAssistant: state.hasOpenedAssistant || markAssistantOpened,
    });
  },

  openSettingsTab: (tab: SettingsTabId, origin?: MobileLaunchOrigin | null) => {
    set({ settingsTabDraft: tab });
    get().openApp("settings", origin);
  },

  clearSettingsTabDraft: () => set({ settingsTabDraft: null }),

  openFinderLocation: (
    location: FinderLocationTarget,
    origin?: MobileLaunchOrigin | null
  ) => {
    set({ finderLocationDraft: location });
    get().openApp("finder", origin);
  },

  clearFinderLocationDraft: () => set({ finderLocationDraft: null }),

  openPhotosSection: (
    section: PhotosViewTarget,
    origin?: MobileLaunchOrigin | null
  ) => {
    set({ photosViewDraft: section });
    get().openApp("photos", origin);
  },

  clearPhotosViewDraft: () => set({ photosViewDraft: null }),

  closeMobileApp: () => set({ mobileActiveApp: null }),

  openContactWithSubject: (
    subject: string,
    origin?: MobileLaunchOrigin | null
  ) => {
    set({ mailSubjectDraft: subject });
    get().openApp("mail", origin);
  },

  clearMailSubjectDraft: () => set({ mailSubjectDraft: "" }),

  askAssistantQuestion: (question: string) => {
    set({
      pendingAssistantPrompt: {
        id: Date.now() + Math.floor(Math.random() * 1000),
        question,
      },
    });
    get().openApp("messages");
  },

  clearPendingAssistantPrompt: () => set({ pendingAssistantPrompt: null }),

  closeWindow: (id: string) => {
    set((state) => {
      const remaining = state.windows.filter((w) => w.id !== id);
      const nextFocused =
        state.focusedWindowId === id
          ? findTopVisibleWindowId(remaining)
          : state.focusedWindowId;
      return {
        windows: remaining,
        focusedWindowId: nextFocused,
      };
    });
  },

  minimizeWindow: (id: string) => {
    set((state) => {
      const updated = state.windows.map((w) =>
        w.id === id ? { ...w, minimized: true, fullscreen: false } : w
      );
      const nextFocused =
        state.focusedWindowId === id
          ? findTopVisibleWindowId(updated)
          : state.focusedWindowId;
      return {
        windows: updated,
        focusedWindowId: nextFocused,
      };
    });
  },

  minimizeAllWindows: () => {
    set((state) => ({
      windows: state.windows.map((w) => ({
        ...w,
        minimized: true,
        fullscreen: false,
      })),
      focusedWindowId: null,
    }));
  },

  clampAllWindowsToViewport: () => {
    set((state) => {
      if (state.windows.length === 0) return state;
      const { vw, vh } = getViewportDimensions();
      const workspaceH = Math.max(MIN_WINDOW_HEIGHT, vh - MENU_BAR_HEIGHT - 16);
      const maxFitW = Math.max(MIN_WINDOW_WIDTH, vw - 16);
      const maxFitH = Math.max(MIN_WINDOW_HEIGHT, workspaceH);

      return {
        windows: state.windows.map((w) => {
          if (w.maximized || w.fullscreen) return w;
          const width = Math.min(Math.max(MIN_WINDOW_WIDTH, w.size.width), maxFitW);
          const height = Math.min(Math.max(MIN_WINDOW_HEIGHT, w.size.height), maxFitH);
          const maxX = Math.max(0, vw - width);
          const maxY = Math.max(0, Math.max(120, vh - MENU_BAR_HEIGHT - 44));
          const x = Math.max(0, Math.min(w.position.x, maxX));
          const y = Math.max(0, Math.min(w.position.y, maxY));
          return {
            ...w,
            position: { x, y },
            size: { width, height },
          };
        }),
      };
    });
  },

  toggleMaximize: (id: string) => {
    set((state) => {
      const target = state.windows.find((w) => w.id === id);
      if (!target) return state;
      const zIndex = state.nextZIndex;
      return {
        windows: state.windows.map((w) =>
          w.id === id
            ? {
                ...w,
                maximized: target.fullscreen ? false : !w.maximized,
                fullscreen: false,
                minimized: false,
                zIndex,
              }
            : w
        ),
        focusedWindowId: id,
        nextZIndex: zIndex + 1,
      };
    });
  },

  toggleFullscreen: (id: string) => {
    set((state) => {
      const target = state.windows.find((w) => w.id === id);
      if (!target) return state;
      const nextFs = !target.fullscreen;
      const zIndex = state.nextZIndex;
      return {
        windows: state.windows.map((w) =>
          w.id === id
            ? {
                ...w,
                fullscreen: nextFs,
                minimized: false,
                zIndex,
              }
            : { ...w, fullscreen: false }
        ),
        focusedWindowId: id,
        nextZIndex: zIndex + 1,
      };
    });
  },

  exitFullscreen: () => {
    set((state) => ({
      windows: state.windows.some((w) => w.fullscreen)
        ? state.windows.map((w) => (w.fullscreen ? { ...w, fullscreen: false } : w))
        : state.windows,
    }));
  },

  focusWindow: (id: string) => {
    const state = get();
    const target = state.windows.find((w) => w.id === id);
    if (!target) return;
    if (state.focusedWindowId === id && !target.minimized) {
      return;
    }
    const zIndex = state.nextZIndex;
    set({
      windows: state.windows.map((w) =>
        w.id === id ? { ...w, minimized: false, zIndex } : w
      ),
      focusedWindowId: id,
      nextZIndex: zIndex + 1,
    });
  },

  updateWindowBounds: (id: string, position: WindowPosition, size: WindowSize) => {
    const target = get().windows.find((w) => w.id === id);
    if (!target) return;

    const clampedSize: WindowSize = {
      width: Math.max(MIN_WINDOW_WIDTH, Math.round(size.width)),
      height: Math.max(MIN_WINDOW_HEIGHT, Math.round(size.height)),
    };
    const clampedPosition: WindowPosition = {
      x: Math.round(position.x),
      y: Math.max(0, Math.round(position.y)),
    };

    writeSavedLayout(target.appId, clampedPosition, clampedSize);

    set((state) => ({
      windows: state.windows.map((w) =>
        w.id === id
          ? { ...w, position: clampedPosition, size: clampedSize }
          : w
      ),
    }));
  },

  setTheme: (theme: OSTheme) => {
    set({ theme });
    persistSettingsFromState(get());
    if (typeof document !== "undefined") {
      document.documentElement.dataset.theme = theme;
    }
  },

  setAccent: (accent: OSAccentId) => {
    set({ accent });
    persistSettingsFromState(get());
    if (typeof document !== "undefined" && accent in ACCENT_PRESETS) {
      document.documentElement.dataset.accent = accent;
    }
  },

  setWallpaper: (wallpaper: OSWallpaperId) => {
    set({ wallpaper });
    persistSettingsFromState(get());
  },

  setDockSize: (dockSize: OSDockSize) => {
    set({ dockSize });
    persistSettingsFromState(get());
  },

  setDockMagnification: (dockMagnification: boolean) => {
    set({ dockMagnification });
    persistSettingsFromState(get());
  },

  setClassicView: (classicView: boolean) => {
    set({ classicView });
    persistSettingsFromState(get());
  },

  hydrateSettings: () => {
    const saved = readSavedSettings();
    const validTheme: OSTheme =
      saved.theme === "dark" || saved.theme === "light"
        ? saved.theme
        : DEFAULT_SETTINGS.theme;
    const rawAccent = typeof saved.accent === "string" ? saved.accent : "";
    const validAccent: OSAccentId =
      rawAccent in ACCENT_PRESETS
        ? (rawAccent as OSAccentId)
        : DEFAULT_SETTINGS.accent;
    if (typeof document !== "undefined") {
      document.documentElement.dataset.theme = validTheme;
      document.documentElement.dataset.accent = validAccent;
    }
    const validWallpaper: OSWallpaperId =
      saved.wallpaper === "default" ||
      saved.wallpaper === "deep-blue" ||
      saved.wallpaper === "purple-dusk" ||
      saved.wallpaper === "dark-graphite"
        ? saved.wallpaper
        : DEFAULT_SETTINGS.wallpaper;
    const validDockSize: OSDockSize =
      saved.dockSize === "small" ||
      saved.dockSize === "medium" ||
      saved.dockSize === "large"
        ? saved.dockSize
        : DEFAULT_SETTINGS.dockSize;
    const validMag: boolean =
      typeof saved.dockMagnification === "boolean"
        ? saved.dockMagnification
        : DEFAULT_SETTINGS.dockMagnification;
    const validClassic: boolean =
      typeof saved.classicView === "boolean"
        ? saved.classicView
        : DEFAULT_SETTINGS.classicView;

    set({
      theme: validTheme,
      accent: validAccent,
      wallpaper: validWallpaper,
      dockSize: validDockSize,
      dockMagnification: validMag,
      classicView: validClassic,
    });
  },

  setSpotlightOpen: (spotlightOpen: boolean) => set({ spotlightOpen }),

  setNotificationCenterOpen: (notificationCenterOpen: boolean) =>
    set((state) => ({
      notificationCenterOpen,
      notifications: notificationCenterOpen
        ? state.notifications.map((n) => ({ ...n, unread: false }))
        : state.notifications,
    })),

  setToastVisible: (toastVisible: boolean) => set({ toastVisible }),

  dismissNotification: (id: string) =>
    set((state) => ({
      toastVisible: id === "freelance-welcome" ? false : state.toastVisible,
      notifications: state.notifications.filter((n) => n.id !== id),
    })),

  markAllNotificationsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, unread: false })),
    })),

  restoreDefaultNotifications: () =>
    set({ notifications: DEFAULT_NOTIFICATIONS }),

  startTour: () => {
    const firstApp = TOUR_APP_SEQUENCE[0];
    set({
      tourOpen: true,
      tourStep: 0,
      tourHighlightedAppId: firstApp,
    });
    get().openApp(firstApp);
  },

  setTourStep: (step: number) => {
    const clamped = Math.max(0, Math.min(step, TOUR_APP_SEQUENCE.length - 1));
    const appId = TOUR_APP_SEQUENCE[clamped];
    set({
      tourOpen: true,
      tourStep: clamped,
      tourHighlightedAppId: appId,
    });
    get().openApp(appId);
  },

  closeTour: () =>
    set({
      tourOpen: false,
      tourHighlightedAppId: null,
    }),

  setIsDraggingWindow: (isDraggingWindow: boolean) => set({ isDraggingWindow }),
}));
