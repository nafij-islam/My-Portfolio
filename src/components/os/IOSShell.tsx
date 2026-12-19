"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type TouchEvent as ReactTouchEvent,
} from "react";
import {
  BatteryCharging,
  ChevronLeft,
  Monitor,
  Search,
  Wifi,
} from "lucide-react";

import { AppContent } from "@/components/os/AppContent";
import { APP_REGISTRY_MAP } from "@/components/os/app-registry";
import { AppIcon } from "@/components/os/AppIcons";
import { APP_TITLES } from "@/components/os/os-config";
import { useFocusTrap } from "@/components/os/useFocusTrap";
import { WeatherIcon } from "@/components/os/WeatherIcon";
import { getWeatherWidgetBackground } from "@/components/os/weather-theme";
import { profile, profileStats } from "@/data/profile";
import { projects } from "@/data/projects";
import { trackMobileEvent } from "@/lib/mobile-analytics";
import { useSharedMinuteClock, useSharedSecondClock } from "@/lib/shared-clock";
import { getZonedDateParts } from "@/lib/timezone-utils";
import {
  convertTemp,
  readSavedTempUnit,
  useWeatherData,
  type WeatherTempUnit,
} from "@/lib/weather-client";
import { useOSStore, type OSAppId } from "@/store/os-store";

interface MobileShortcutItem {
  id: string;
  tileId: string;
  appId: OSAppId;
  label: string;
  ariaLabel?: string;
  actionKind?: "openApp" | "photosProjects" | "photosLibrary" | "skills";
}

interface FeaturedTileEntry {
  id: string;
  tileId: string;
  appId: OSAppId;
  title: string;
  subtitle: string;
  ariaLabel: string;
  actionKind: "photosProjects" | "openApp";
}

const FEATURED_TILES: ReadonlyArray<FeaturedTileEntry> = [
  {
    id: "projects",
    tileId: "projects",
    appId: "photos",
    title: "Projects",
    subtitle: `${projects.length} case studies`,
    ariaLabel: "Open Projects",
    actionKind: "photosProjects",
  },
  {
    id: "about",
    tileId: "about",
    appId: "notes",
    title: "About",
    subtitle: "Bio and experience",
    ariaLabel: "Open About",
    actionKind: "openApp",
  },
  {
    id: "services",
    tileId: "services",
    appId: "launchpad",
    title: "Services",
    subtitle: "What I offer",
    ariaLabel: "Open Services",
    actionKind: "openApp",
  },
  {
    id: "resume",
    tileId: "resume",
    appId: "resume",
    title: "Resume",
    subtitle: "View and download",
    ariaLabel: "Open Resume",
    actionKind: "openApp",
  },
];

const PAGE1_ROW_APPS: ReadonlyArray<MobileShortcutItem> = [
  {
    id: "book-call",
    tileId: "book_call",
    appId: "calendar",
    label: "Book a call",
    actionKind: "openApp",
  },
  {
    id: "gallery",
    tileId: "gallery",
    appId: "photos",
    label: "Gallery",
    actionKind: "photosLibrary",
  },
  {
    id: "quick-view",
    tileId: "quick_view",
    appId: "preview",
    label: "Quick View",
    actionKind: "openApp",
  },
  {
    id: "skills",
    tileId: "skills",
    appId: "settings",
    label: "Skills",
    actionKind: "skills",
  },
];

const PAGE2_GRID_APPS: ReadonlyArray<MobileShortcutItem> = [
  { id: "terminal", tileId: "terminal", appId: "terminal", label: "Terminal" },
  { id: "finder", tileId: "finder", appId: "finder", label: "Files" },
  { id: "weather", tileId: "weather", appId: "weather", label: "Weather" },
  { id: "clock", tileId: "clock", appId: "clock", label: "Clock" },
  { id: "calendar", tileId: "calendar", appId: "calendar", label: "Calendar" },
  { id: "music", tileId: "music", appId: "spotify", label: "Music" },
  { id: "settings", tileId: "settings", appId: "settings", label: "Settings" },
  { id: "linkedin", tileId: "linkedin", appId: "linkedin", label: "LinkedIn" },
];

const IOS_DOCK_APPS: ReadonlyArray<MobileShortcutItem> = [
  {
    id: "dock-projects",
    tileId: "dock_projects",
    appId: "photos",
    label: "Projects",
    actionKind: "photosProjects",
  },
  { id: "dock-about", tileId: "dock_about", appId: "notes", label: "About" },
  { id: "dock-contact", tileId: "dock_contact", appId: "mail", label: "Contact" },
  {
    id: "dock-assistant",
    tileId: "dock_assistant",
    appId: "messages",
    label: "Assistant",
  },
];

const SHORT_IOS_TITLES: Record<OSAppId, string> = {
  finder: "Files",
  launchpad: "Services",
  notes: "About Nafij",
  messages: "Assistant",
  mail: "Contact",
  photos: "Projects",
  spotify: "Music",
  calendar: "Calendar",
  weather: "Weather",
  clock: "Clock",
  preview: "Client Quick View",
  terminal: "Terminal",
  settings: "Settings",
  linkedin: "LinkedIn",
  trash: "Trash",
  resume: "Nafij-Islam-Resume.pdf",
  guide: "Guide",
};

function formatStatusTime(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(date)
    .replace(/\s?(AM|PM)$/i, "");
}

function SmallAnalogClock({
  hour,
  minute,
  second,
  size = 54,
}: {
  hour: number;
  minute: number;
  second: number;
  size?: number;
}) {
  const secAngle = second * 6;
  const minAngle = minute * 6 + second * 0.1;
  const hourAngle = (hour % 12) * 30 + minute * 0.5;

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className="shrink-0"
      aria-hidden="true"
    >
      <circle cx="50" cy="50" r="46" className="os-clock-face" strokeWidth="1" />
      {Array.from({ length: 12 }).map((_, i) => (
        <line
          key={i}
          x1="50"
          y1="9"
          x2="50"
          y2="14"
          strokeWidth="1.6"
          strokeLinecap="round"
          className="os-clock-tick-major"
          transform={`rotate(${i * 30} 50 50)`}
        />
      ))}
      <line
        x1="50"
        y1="50"
        x2="50"
        y2="27"
        strokeWidth="2.8"
        strokeLinecap="round"
        className="os-clock-hand"
        transform={`rotate(${hourAngle} 50 50)`}
      />
      <line
        x1="50"
        y1="50"
        x2="50"
        y2="17"
        strokeWidth="2"
        strokeLinecap="round"
        className="os-clock-hand"
        transform={`rotate(${minAngle} 50 50)`}
      />
      <line
        x1="50"
        y1="58"
        x2="50"
        y2="13"
        strokeWidth="1.2"
        strokeLinecap="round"
        className="os-clock-second-hand"
        transform={`rotate(${secAngle} 50 50)`}
      />
      <circle cx="50" cy="50" r="2.2" className="os-clock-second-dot" />
    </svg>
  );
}

export function IOSShell() {
  const mobileActiveApp = useOSStore((s) => s.mobileActiveApp);
  const mobileLaunchOrigin = useOSStore((s) => s.mobileLaunchOrigin);
  const notifications = useOSStore((s) => s.notifications);
  const openApp = useOSStore((s) => s.openApp);
  const openPhotosSection = useOSStore((s) => s.openPhotosSection);
  const openSettingsTab = useOSStore((s) => s.openSettingsTab);
  const openContactWithSubject = useOSStore((s) => s.openContactWithSubject);
  const closeMobileApp = useOSStore((s) => s.closeMobileApp);
  const setSpotlightOpen = useOSStore((s) => s.setSpotlightOpen);
  const setNotificationCenterOpen = useOSStore(
    (s) => s.setNotificationCenterOpen
  );
  const setClassicView = useOSStore((s) => s.setClassicView);

  const prefersReducedMotion = Boolean(useReducedMotion());
  const now = useSharedMinuteClock();
  const secondNow = useSharedSecondClock();
  const weather = useWeatherData();

  const [viewportSize, setViewportSize] = useState({ vw: 390, vh: 844 });
  const [activePage, setActivePage] = useState<0 | 1>(0);
  const [tempUnit, setTempUnit] = useState<WeatherTempUnit>("C");

  const pagerRef = useRef<HTMLDivElement>(null);
  const scrollRafRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; fromHeader: boolean } | null>(
    null
  );
  const pointerHeaderStartRef = useRef<{ x: number; y: number } | null>(null);
  const activeModalRef = useRef<HTMLElement>(null);
  useFocusTrap(activeModalRef, Boolean(mobileActiveApp));

  useEffect(() => {
    setViewportSize({ vw: window.innerWidth, vh: window.innerHeight });
    setTempUnit(readSavedTempUnit());

    const onResize = () => {
      setViewportSize({ vw: window.innerWidth, vh: window.innerHeight });
    };
    const syncUnit = () => setTempUnit(readSavedTempUnit());

    window.addEventListener("resize", onResize);
    window.addEventListener("storage", syncUnit);
    window.addEventListener("nafij-weather-unit-change", syncUnit);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("storage", syncUnit);
      window.removeEventListener("nafij-weather-unit-change", syncUnit);
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, []);

  const clockLabel = useMemo(() => (now ? formatStatusTime(now) : "--:--"), [now]);
  const dhakaDigitalTime = useMemo(() => {
    if (!secondNow) return "--:--";
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Dhaka",
      hour: "numeric",
      minute: "2-digit",
    }).format(secondNow);
  }, [secondNow]);
  const dhakaSecondParts = useMemo(
    () => (secondNow ? getZonedDateParts(secondNow, "Asia/Dhaka") : null),
    [secondNow]
  );

  const highlightsSummary = useMemo(() => {
    const projectStat =
      profileStats.find((s) => s.label.toLowerCase().includes("project"))
        ?.value ?? `${projects.length}+`;
    const clientStat =
      profileStats.find((s) => s.label.toLowerCase().includes("client"))?.value ??
      "40+";
    return `${projectStat} projects · ${clientStat} clients`;
  }, []);

  const hasUnread = notifications.some((n) => n.unread);
  const isLandscape = viewportSize.vw > viewportSize.vh && viewportSize.vh <= 520;
  const isCompactHeight = !isLandscape && viewportSize.vh <= 700;

  const getOrigin = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  };

  const launchShortcut = (
    item: MobileShortcutItem,
    event: ReactMouseEvent<HTMLElement>
  ) => {
    trackMobileEvent("mobile_tile_tap", { tile_id: item.tileId });
    const origin = getOrigin(event.currentTarget);

    if (item.actionKind === "photosProjects") {
      openPhotosSection("projects", origin);
      return;
    }
    if (item.actionKind === "photosLibrary") {
      openPhotosSection("library", origin);
      return;
    }
    if (item.actionKind === "skills") {
      openSettingsTab("skills", origin);
      return;
    }
    openApp(item.appId, origin);
  };

  const launchFeaturedTile = (
    tile: FeaturedTileEntry,
    event: ReactMouseEvent<HTMLButtonElement>
  ) => {
    trackMobileEvent("mobile_tile_tap", { tile_id: tile.tileId });
    const origin = getOrigin(event.currentTarget);
    if (tile.actionKind === "photosProjects") {
      openPhotosSection("projects", origin);
      return;
    }
    openApp(tile.appId, origin);
  };

  const handleHeroViewProjects = (event: ReactMouseEvent<HTMLButtonElement>) => {
    trackMobileEvent("mobile_hero_cta", { cta: "view_projects" });
    openPhotosSection("projects", getOrigin(event.currentTarget));
  };

  const handleHeroHireMe = (event: ReactMouseEvent<HTMLButtonElement>) => {
    trackMobileEvent("mobile_hero_cta", { cta: "hire_me" });
    openContactWithSubject("Hire Inquiry from Mobile Portfolio", getOrigin(event.currentTarget));
  };

  const handlePagerScroll = useCallback(() => {
    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const el = pagerRef.current;
      if (!el || el.clientWidth <= 0) return;
      const nextPage: 0 | 1 =
        el.scrollLeft >= el.clientWidth * 0.5 ? 1 : 0;
      setActivePage((prev) => (prev === nextPage ? prev : nextPage));
    });
  }, []);

  const scrollToPage = (pageIndex: 0 | 1) => {
    setActivePage(pageIndex);
    const el = pagerRef.current;
    if (!el) return;
    el.scrollTo({
      left: pageIndex * el.clientWidth,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  const handleTouchStart = (
    event: ReactTouchEvent<HTMLElement>,
    fromHeader = false
  ) => {
    const t = event.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY, fromHeader };
  };

  const handleTouchEnd = (event: ReactTouchEvent<HTMLElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const t = event.changedTouches[0];
    if (!t) return;

    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;

    const isRightSwipe = start.x < 56 && dx > 72 && Math.abs(dy) < 60;
    const isHeaderDownSwipe = start.fromHeader && dy > 64 && Math.abs(dx) < 60;

    if (isRightSwipe || isHeaderDownSwipe) {
      closeMobileApp();
    }
  };

  const handleHeaderPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch") return;
    pointerHeaderStartRef.current = { x: event.clientX, y: event.clientY };
  };

  const handleHeaderPointerUp = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch") return;
    const start = pointerHeaderStartRef.current;
    pointerHeaderStartRef.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if ((dy > 64 && Math.abs(dx) < 60) || (dx > 72 && Math.abs(dy) < 60)) {
      closeMobileApp();
    }
  };

  const zoomOffset = useMemo(() => {
    if (!mobileLaunchOrigin) return { x: 0, y: 140 };
    return {
      x: mobileLaunchOrigin.x - viewportSize.vw / 2,
      y: mobileLaunchOrigin.y - viewportSize.vh / 2,
    };
  }, [mobileLaunchOrigin, viewportSize.vh, viewportSize.vw]);

  const weatherData = weather.status === "ready" ? weather.data : null;
  const weatherStyle = weatherData
    ? {
        background: getWeatherWidgetBackground(
          weatherData.current.conditionKind,
          weatherData.current.isDay
        ),
      }
    : undefined;

  const landscapeExtras = useMemo<ReadonlyArray<MobileShortcutItem>>(
    () => [
      ...PAGE1_ROW_APPS,
      ...PAGE2_GRID_APPS.filter((item) => item.appId !== "calendar"),
      { id: "guide", tileId: "guide", appId: "guide", label: "Guide" },
    ],
    []
  );

  const renderGridIcon = (
    item: MobileShortcutItem,
    iconSize: number,
    compactLabel = false
  ) => {
    const entry = APP_REGISTRY_MAP[item.appId];
    const boxSizeCls =
      iconSize >= 64
        ? "h-16 w-16"
        : iconSize >= 48
          ? "h-12 w-12"
          : "h-9 w-9";
    const pressCls =
      "os-focus-ring flex min-h-[44px] min-w-[44px] flex-col items-center justify-start gap-1 rounded-2xl active:scale-[0.97] transition-transform duration-100 motion-reduce:active:scale-100";

    if (!entry.opensWindow && entry.externalUrl) {
      return (
        <a
          key={item.id}
          href={entry.externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={item.ariaLabel ?? `Open ${item.label}`}
          onClick={() =>
            trackMobileEvent("mobile_tile_tap", { tile_id: item.tileId })
          }
          className={pressCls}
        >
          <div className={`${boxSizeCls} shrink-0`}>
            <AppIcon id={item.appId} size={iconSize} className="h-full w-full" />
          </div>
          <span
            className={`font-medium text-[var(--text)] text-center leading-[1.15] w-full ${
              compactLabel
                ? "text-[11px] line-clamp-1"
                : "text-[12px] line-clamp-2 break-words"
            }`}
          >
            {item.label}
          </span>
        </a>
      );
    }

    return (
      <button
        key={item.id}
        type="button"
        onClick={(e) => launchShortcut(item, e)}
        aria-label={item.ariaLabel ?? `Open ${item.label}`}
        className={pressCls}
      >
        <div className={`${boxSizeCls} shrink-0`}>
          <AppIcon id={item.appId} size={iconSize} className="h-full w-full" />
        </div>
        <span
          className={`font-medium text-[var(--text)] text-center leading-[1.15] w-full ${
            compactLabel
              ? "text-[11px] line-clamp-1"
              : "text-[12px] line-clamp-2 break-words"
          }`}
        >
          {item.label}
        </span>
      </button>
    );
  };

  return (
    <div className="relative z-10 flex h-full w-full flex-col overflow-hidden text-white select-none">
      {/* 1. iOS Top Status Bar + Open to work pill */}
      <header
        className={`relative z-30 flex shrink-0 items-center justify-between px-4 sm:px-5 text-xs font-semibold ${
          isCompactHeight || isLandscape
            ? "pb-1 pt-[max(env(safe-area-inset-top),0.3rem)]"
            : "pb-1.5 pt-[max(env(safe-area-inset-top),0.55rem)]"
        }`}
      >
        <button
          type="button"
          onClick={() => setNotificationCenterOpen(true)}
          aria-label="Open notifications"
          className="os-focus-ring inline-flex min-h-[36px] min-w-[44px] items-center gap-1.5 rounded-[4px] px-1 tabular-nums text-[var(--text)]"
        >
          <span suppressHydrationWarning>{clockLabel}</span>
          {hasUnread && (
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
            />
          )}
        </button>

        {/* Availability Status Pill */}
        <div
          aria-hidden="true"
          className="flex items-center gap-1.5 rounded-full bg-black/80 px-3 py-1 border border-[var(--separator)]"
        >
          <span className="os-status-dot" />
          <span className="text-[11px] font-medium text-[var(--text-2)]">
            Open to work
          </span>
        </div>

        {/* Signal, Wifi & Battery */}
        <div className="flex items-center gap-1.5 text-[var(--text)]">
          <svg
            viewBox="0 0 16 12"
            className="h-3 w-4"
            fill="currentColor"
            aria-hidden="true"
          >
            <rect x="1" y="8" width="2.2" height="3" rx="0.6" />
            <rect x="4.8" y="6" width="2.2" height="5" rx="0.6" />
            <rect x="8.6" y="3.5" width="2.2" height="7.5" rx="0.6" />
            <rect x="12.4" y="1" width="2.2" height="10" rx="0.6" />
          </svg>
          <Wifi size={13} aria-hidden="true" />
          <BatteryCharging
            size={15}
            className="text-[var(--text)]"
            aria-hidden="true"
          />
        </div>
      </header>

      {/* Main Workspace: Portrait 2-Page Swipeable Home Screen OR Landscape 2-Column */}
      {isLandscape ? (
        <div
          role="region"
          aria-label="iOS Home Screen Landscape"
          className="flex flex-1 min-h-0 flex-col justify-between px-3 pb-[max(env(safe-area-inset-bottom),0.25rem)]"
        >
          <div className="grid flex-1 min-h-0 grid-cols-2 gap-3 items-stretch">
            {/* Left Column: Compact Hero + 2x2 Featured Tiles */}
            <div className="flex min-h-0 min-w-0 flex-col justify-between gap-2">
              <section
                aria-label="Developer Hero"
                className="os-macos-widget !p-2.5 flex flex-col justify-between gap-1.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-[var(--separator)] bg-[var(--bg)]">
                    <Image
                      src={profile.avatar128Url}
                      alt={profile.avatarAlt}
                      width={40}
                      height={40}
                      priority
                      sizes="40px"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-[14px] font-semibold leading-tight text-[var(--text)] truncate">
                        {profile.name}
                      </p>
                      <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-2)] shrink-0">
                        <span className="os-status-dot" aria-hidden="true" />
                        Available
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-[var(--text-2)] truncate">
                      Full Stack and Shopify Developer
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleHeroViewProjects}
                    className="os-btn-primary os-focus-ring min-h-[44px] px-2.5 py-1 text-[12px] active:scale-[0.97] transition-transform duration-100 motion-reduce:active:scale-100"
                  >
                    View Projects
                  </button>
                  <button
                    type="button"
                    onClick={handleHeroHireMe}
                    className="os-btn-secondary os-focus-ring min-h-[44px] px-2.5 py-1 text-[12px] active:scale-[0.97] transition-transform duration-100 motion-reduce:active:scale-100"
                  >
                    Hire me
                  </button>
                </div>
              </section>

              <section
                aria-label="Featured sections"
                className="grid flex-1 min-h-0 grid-cols-2 gap-2"
              >
                {FEATURED_TILES.map((tile) => (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={(e) => launchFeaturedTile(tile, e)}
                    aria-label={tile.ariaLabel}
                    className="os-macos-widget os-focus-ring !p-2 flex items-center gap-2 text-left min-w-0 active:scale-[0.97] transition-transform duration-100 motion-reduce:active:scale-100"
                  >
                    <div className="h-9 w-9 shrink-0">
                      <AppIcon id={tile.appId} size={36} className="h-full w-full" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold leading-tight text-[var(--text)]">
                        {tile.title}
                      </p>
                      <p className="text-[10px] leading-tight text-[var(--text-2)] truncate">
                        {tile.subtitle}
                      </p>
                    </div>
                  </button>
                ))}
              </section>
            </div>

            {/* Right Column: Extras Grid + Search & Classic View */}
            <div className="flex min-h-0 min-w-0 flex-col justify-between gap-1">
              <div className="grid grid-cols-4 gap-x-1 gap-y-1">
                {landscapeExtras.map((item) => renderGridIcon(item, 36, true))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSpotlightOpen(true)}
                  aria-label="Open Spotlight search"
                  className="os-popover os-focus-ring inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-3 text-[12px] font-medium text-[var(--text)] active:scale-[0.97] transition-transform duration-100 motion-reduce:active:scale-100"
                >
                  <Search size={13} aria-hidden="true" />
                  <span>Search</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    trackMobileEvent("mobile_tile_tap", { tile_id: "classic_view" });
                    setClassicView(true);
                  }}
                  aria-label="Switch to Classic View"
                  className="os-btn-secondary os-focus-ring inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-3 text-[12px] active:scale-[0.97] transition-transform duration-100 motion-reduce:active:scale-100"
                >
                  <Monitor size={13} aria-hidden="true" />
                  <span>Classic View</span>
                </button>
              </div>
            </div>
          </div>

          {/* Compact Landscape Dock */}
          <nav
            aria-label="iOS Dock"
            className="os-ios-dock mx-auto mt-1.5 grid w-full max-w-sm grid-cols-4 gap-2 rounded-[22px] px-3 py-1.5"
          >
            {IOS_DOCK_APPS.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={(e) => launchShortcut(app, e)}
                aria-label={`Open ${app.label}`}
                className="os-focus-ring flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl active:scale-[0.97] transition-transform duration-100 motion-reduce:active:scale-100"
              >
                <div className="h-11 w-11">
                  <AppIcon
                    id={app.appId}
                    size={44}
                    showBadge={app.appId === "messages"}
                    className="h-full w-full"
                  />
                </div>
              </button>
            ))}
          </nav>
        </div>
      ) : (
        <div
          role="region"
          aria-label="iOS Home Screen"
          className="flex flex-1 min-h-0 flex-col justify-between"
        >
          {/* Native 2-Page Horizontal Snap Scroller */}
          <div
            ref={pagerRef}
            onScroll={handlePagerScroll}
            aria-label="Home screen pages"
            className="flex flex-1 min-h-0 w-full overflow-x-auto overflow-y-hidden snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {/* PAGE 1: Essentials (No vertical scroll needed at 390x844, 375x667, 360x640) */}
            <section
              aria-label="Essentials page"
              style={{ scrollSnapStop: "always" }}
              className={`flex h-full w-full shrink-0 min-w-0 snap-start flex-col justify-evenly px-3.5 sm:px-4 ${
                isCompactHeight ? "gap-1.5 py-0.5" : "gap-2.5 py-1"
              }`}
            >
              {/* Hero Widget (~150px on 390x844, compact ~132px on 360x640) */}
              <div
                aria-label="Developer Hero"
                className={`os-macos-widget w-full flex flex-col justify-between ${
                  isCompactHeight ? "!p-2.5 gap-2" : "!p-3.5 gap-2.5"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`relative shrink-0 overflow-hidden rounded-full border border-[var(--separator)] bg-[var(--bg)] ${
                      isCompactHeight ? "h-11 w-11" : "h-[52px] w-[52px]"
                    }`}
                  >
                    <Image
                      src={profile.avatar128Url}
                      alt={profile.avatarAlt}
                      width={52}
                      height={52}
                      priority
                      sizes="52px"
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[16px] font-semibold leading-tight text-[var(--text)]">
                        {profile.name}
                      </p>
                      <span className="text-[11px] font-medium text-[var(--text-2)] shrink-0">
                        {highlightsSummary}
                      </span>
                    </div>

                    <p className="text-[12px] font-medium leading-tight text-[var(--text)]">
                      Full Stack and Shopify Developer
                    </p>

                    <p className="flex items-center gap-1.5 text-[11px] font-medium leading-tight text-[var(--text-2)]">
                      <span className="os-status-dot" aria-hidden="true" />
                      <span>{profile.availabilityLabel}</span>
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleHeroViewProjects}
                    className="os-btn-primary os-focus-ring inline-flex min-h-[44px] items-center justify-center px-3 py-2 text-[13px] font-medium active:scale-[0.97] transition-transform duration-100 motion-reduce:active:scale-100"
                  >
                    View Projects
                  </button>
                  <button
                    type="button"
                    onClick={handleHeroHireMe}
                    className="os-btn-secondary os-focus-ring inline-flex min-h-[44px] items-center justify-center px-3 py-2 text-[13px] font-medium active:scale-[0.97] transition-transform duration-100 motion-reduce:active:scale-100"
                  >
                    Hire me
                  </button>
                </div>
              </div>

              {/* 4 Featured Tiles (2x2 Grid) */}
              <div
                aria-label="Featured sections"
                className={`grid grid-cols-2 ${
                  isCompactHeight ? "gap-2" : "gap-2.5"
                }`}
              >
                {FEATURED_TILES.map((tile) => (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={(e) => launchFeaturedTile(tile, e)}
                    aria-label={tile.ariaLabel}
                    className={`os-macos-widget os-focus-ring !rounded-[22px] flex items-center text-left min-w-0 active:scale-[0.97] transition-transform duration-100 motion-reduce:active:scale-100 ${
                      isCompactHeight
                        ? "!px-2.5 !py-2 min-h-[74px] gap-2"
                        : "!px-3 !py-3 min-h-[96px] gap-2.5"
                    }`}
                  >
                    <div
                      className={`shrink-0 ${
                        isCompactHeight
                          ? "h-10 w-10"
                          : "h-10 w-10 min-[380px]:h-11 min-[380px]:w-11"
                      }`}
                    >
                      <AppIcon id={tile.appId} size={44} className="h-full w-full" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-semibold leading-tight text-[var(--text)]">
                        {tile.title}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-tight text-[var(--text-2)]">
                        {tile.subtitle}
                      </p>
                    </div>
                  </button>
                ))}
              </div>

              {/* Row of 4 Medium Icons (64px) */}
              <div
                aria-label="Quick tools"
                className="grid grid-cols-4 gap-1.5"
              >
                {PAGE1_ROW_APPS.map((item) => renderGridIcon(item, 64))}
              </div>
            </section>

            {/* PAGE 2: Extras (Weather & Clock widgets + 4-column grid + Classic View) */}
            <section
              aria-label="More apps page"
              style={{ scrollSnapStop: "always" }}
              className={`os-scroll flex h-full w-full shrink-0 min-w-0 snap-start flex-col justify-between overflow-y-auto px-3.5 sm:px-4 ${
                isCompactHeight ? "gap-2.5 py-1" : "gap-4 py-1.5"
              }`}
            >
              <div className="space-y-3.5">
                {/* Small Weather & Clock Widgets */}
                <div
                  aria-label="Weather and clock widgets"
                  className="grid grid-cols-2 gap-2.5"
                >
                  {/* Small Weather Widget */}
                  <button
                    type="button"
                    onClick={(e) => {
                      trackMobileEvent("mobile_tile_tap", { tile_id: "widget_weather" });
                      openApp("weather", getOrigin(e.currentTarget));
                    }}
                    aria-label={
                      weather.status === "error"
                        ? "Weather unavailable, open Weather app"
                        : "Open Weather app"
                    }
                    style={weatherStyle}
                    className={`os-macos-widget os-focus-ring !rounded-[22px] flex flex-col justify-between text-left active:scale-[0.97] transition-transform duration-100 motion-reduce:active:scale-100 ${
                      isCompactHeight ? "!p-3 min-h-[116px]" : "!p-3.5 min-h-[138px]"
                    }`}
                  >
                    {weatherData ? (
                      <>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[13px] font-semibold text-[var(--text)] truncate">
                            {weatherData.location}
                          </span>
                          <WeatherIcon
                            condition={weatherData.current.conditionKind}
                            isDay={weatherData.current.isDay}
                            size={18}
                          />
                        </div>
                        <p className="text-[32px] font-light leading-none tabular-nums text-[var(--text)]">
                          {convertTemp(weatherData.current.temperatureC, tempUnit)}°
                        </p>
                        <div>
                          <p className="text-[12px] font-medium text-[var(--text)] truncate">
                            {weatherData.current.conditionLabel}
                          </p>
                          <p className="text-[11px] text-[var(--text-2)] tabular-nums">
                            H:{convertTemp(weatherData.todayHighC, tempUnit)}° L:
                            {convertTemp(weatherData.todayLowC, tempUnit)}°
                          </p>
                        </div>
                      </>
                    ) : (
                      <>
                        <span className="text-[13px] font-semibold text-[var(--text)]">
                          Dhaka
                        </span>
                        <p
                          suppressHydrationWarning
                          className="text-[24px] font-light leading-none tabular-nums text-[var(--text)]"
                        >
                          {dhakaDigitalTime}
                        </p>
                        <p className="text-[11px] text-[var(--text-2)]">
                          {weather.status === "error"
                            ? "Local clock"
                            : "Weather updating…"}
                        </p>
                      </>
                    )}
                  </button>

                  {/* Small Clock Widget */}
                  <button
                    type="button"
                    onClick={(e) => {
                      trackMobileEvent("mobile_tile_tap", { tile_id: "widget_clock" });
                      openApp("clock", getOrigin(e.currentTarget));
                    }}
                    aria-label="Open Clock app"
                    className={`os-macos-widget os-focus-ring !rounded-[22px] flex flex-col items-center justify-between text-center active:scale-[0.97] transition-transform duration-100 motion-reduce:active:scale-100 ${
                      isCompactHeight ? "!p-3 min-h-[116px]" : "!p-3.5 min-h-[138px]"
                    }`}
                  >
                    <div className="flex flex-1 items-center justify-center">
                      <SmallAnalogClock
                        hour={dhakaSecondParts?.hour ?? 12}
                        minute={dhakaSecondParts?.minute ?? 0}
                        second={dhakaSecondParts?.second ?? 0}
                        size={isCompactHeight ? 48 : 58}
                      />
                    </div>
                    <div className="w-full">
                      <p
                        suppressHydrationWarning
                        className="text-[13px] font-semibold text-[var(--text)] tabular-nums leading-tight"
                      >
                        {dhakaDigitalTime}
                      </p>
                      <p className="text-[11px] text-[var(--text-2)] leading-tight">
                        Dhaka
                      </p>
                    </div>
                  </button>
                </div>

                {/* 4-Column Extras App Grid */}
                <div
                  aria-label="Additional applications"
                  className="grid grid-cols-4 gap-x-1.5 gap-y-3"
                >
                  {PAGE2_GRID_APPS.map((item) => renderGridIcon(item, 64))}
                </div>
              </div>

              {/* Classic View & Guide Controls */}
              <div className="grid grid-cols-2 gap-2.5 pb-1">
                <button
                  type="button"
                  onClick={() => {
                    trackMobileEvent("mobile_tile_tap", { tile_id: "classic_view" });
                    setClassicView(true);
                  }}
                  aria-label="Switch to Classic View"
                  className="os-btn-secondary os-focus-ring inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3 py-2 text-[12px] active:scale-[0.97] transition-transform duration-100 motion-reduce:active:scale-100"
                >
                  <Monitor size={13} aria-hidden="true" />
                  <span>Classic View</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    trackMobileEvent("mobile_tile_tap", { tile_id: "guide" });
                    openApp("guide", getOrigin(e.currentTarget));
                  }}
                  aria-label="Open Portfolio Guide"
                  className="os-btn-secondary os-focus-ring inline-flex min-h-[44px] items-center justify-center px-3 py-2 text-[12px] active:scale-[0.97] transition-transform duration-100 motion-reduce:active:scale-100"
                >
                  Portfolio Guide
                </button>
              </div>
            </section>
          </div>

          {/* Bottom Controls: 2 Page Dots -> Search Pill -> 4-App Dock (60px icons) */}
          <div
            className={`shrink-0 px-3.5 sm:px-4 pb-[max(env(safe-area-inset-bottom),0.25rem)] ${
              isCompactHeight ? "space-y-1" : "space-y-2"
            }`}
          >
            {/* Page Dots */}
            <div
              role="tablist"
              aria-label="Home screen pages"
              className="flex items-center justify-center gap-1"
            >
              {([0, 1] as const).map((idx) => {
                const isActive = activePage === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={idx === 0 ? "Page 1: Essentials" : "Page 2: More apps"}
                    onClick={() => scrollToPage(idx)}
                    className="os-focus-ring -my-2 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full"
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full transition-opacity duration-150 ${
                        isActive
                          ? "bg-[var(--text)] opacity-100"
                          : "bg-[var(--text-3)] opacity-70"
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Search Pill */}
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setSpotlightOpen(true)}
                aria-label="Open Spotlight search"
                className="os-popover os-focus-ring inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-[12px] font-medium text-[var(--text)] active:scale-[0.97] transition-transform duration-100 motion-reduce:active:scale-100"
              >
                <Search size={13} aria-hidden="true" />
                <span>Search</span>
              </button>
            </div>

            {/* 4-App iOS Dock (60px icons) */}
            <nav
              aria-label="iOS Dock"
              className={`os-ios-dock mx-auto grid max-w-sm grid-cols-4 gap-3 rounded-[28px] px-3.5 ${
                isCompactHeight ? "py-2" : "py-2.5"
              }`}
            >
              {IOS_DOCK_APPS.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={(e) => launchShortcut(app, e)}
                  aria-label={`Open ${app.label}`}
                  className="os-focus-ring flex min-h-[44px] min-w-[44px] flex-col items-center justify-center rounded-2xl active:scale-[0.97] transition-transform duration-100 motion-reduce:active:scale-100"
                >
                  <div className="h-[60px] w-[60px]">
                    <AppIcon
                      id={app.appId}
                      size={60}
                      showBadge={app.appId === "messages"}
                      className="h-full w-full"
                    />
                  </div>
                </button>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Full-Screen Active App Sheet (Spring Zoom from Tile + Swipe to Close + Home Bar) */}
      <AnimatePresence>
        {mobileActiveApp && (
          <motion.section
            ref={activeModalRef}
            key={mobileActiveApp}
            role="dialog"
            aria-modal="true"
            aria-label={APP_TITLES[mobileActiveApp]}
            initial={
              prefersReducedMotion
                ? false
                : {
                    opacity: 0.4,
                    scale: 0.24,
                    x: zoomOffset.x,
                    y: zoomOffset.y,
                    borderRadius: 28,
                  }
            }
            animate={{ opacity: 1, scale: 1, x: 0, y: 0, borderRadius: 0 }}
            exit={
              prefersReducedMotion
                ? undefined
                : {
                    opacity: 0,
                    scale: 0.24,
                    x: zoomOffset.x,
                    y: zoomOffset.y,
                    borderRadius: 28,
                  }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 320, damping: 29 }
            }
            onTouchStart={(e) => handleTouchStart(e, false)}
            onTouchEnd={handleTouchEnd}
            className="os-ios-app-bg fixed inset-0 z-40 flex flex-col text-[var(--text)] will-change-transform"
          >
            {/* iOS Safe-Area Top + Back/Close + Large Title */}
            <header
              onTouchStart={(e) => handleTouchStart(e, true)}
              onTouchEnd={handleTouchEnd}
              onPointerDown={handleHeaderPointerDown}
              onPointerUp={handleHeaderPointerUp}
              className="os-sidebar shrink-0 border-b border-[var(--separator)] px-3 pb-3 pt-[max(env(safe-area-inset-top),0.5rem)]"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-2)] px-1 pb-1">
                <span suppressHydrationWarning className="tabular-nums">
                  {clockLabel}
                </span>
                <span
                  aria-hidden="true"
                  className="h-1 w-9 rounded-full bg-white/25"
                />
                <Wifi size={12} aria-hidden="true" />
              </div>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={closeMobileApp}
                  aria-label="Back to Home screen"
                  className="os-focus-ring inline-flex min-h-[44px] min-w-[44px] items-center gap-0.5 rounded-[6px] px-1.5 text-[13px] font-medium text-[var(--accent)] active:bg-[var(--fill)] transition-colors"
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                  <span>Home</span>
                </button>

                <span className="text-[11px] font-medium text-[var(--text-2)] pr-2">
                  Swipe right or down
                </span>
              </div>

              <h1 className="px-2 text-[20px] font-semibold text-[var(--text)]">
                {SHORT_IOS_TITLES[mobileActiveApp] ?? APP_TITLES[mobileActiveApp]}
              </h1>
            </header>

            {/* Shared App Body */}
            <div className="flex-1 min-h-0 overflow-hidden">
              <AppContent appId={mobileActiveApp} />
            </div>

            {/* Bottom Home-Indicator Bar (returns Home) */}
            <div className="shrink-0 bg-[var(--bg)] pb-[max(env(safe-area-inset-bottom),0.35rem)]">
              <button
                type="button"
                onClick={closeMobileApp}
                aria-label="Return to Home screen"
                className="os-focus-ring flex min-h-[44px] w-full items-center justify-center active:opacity-70"
              >
                <span
                  aria-hidden="true"
                  className="h-1.5 w-32 rounded-full bg-white/80"
                />
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
