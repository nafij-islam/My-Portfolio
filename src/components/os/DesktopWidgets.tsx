"use client";

import { useEffect, useMemo, useState, type KeyboardEvent, type MouseEvent } from "react";
import {
  Github,
  Globe,
  Linkedin,
  Mail,
  MessageCircle,
  Twitter,
  Youtube,
  type LucideIcon,
} from "lucide-react";

import { WeatherIcon } from "@/components/os/WeatherIcon";
import { getWeatherWidgetBackground } from "@/components/os/weather-theme";
import { availability } from "@/data/availability";
import { profileStats, socialLinks, type SocialPlatform } from "@/data/profile";
import { projects } from "@/data/projects";
import { services } from "@/data/services";
import { skillCategories } from "@/data/skills";
import { useSharedMinuteClock, useSharedSecondClock } from "@/lib/shared-clock";
import { getZonedDateParts } from "@/lib/timezone-utils";
import {
  convertTemp,
  readSavedTempUnit,
  useWeatherData,
  type WeatherTempUnit,
} from "@/lib/weather-client";
import { useOSStore, type OSAppId, type WidgetLaunchRect } from "@/store/os-store";

const WEEKDAY_HEADERS = ["S", "M", "T", "W", "T", "F", "S"] as const;

const SOCIAL_ICON_MAP: Record<SocialPlatform, LucideIcon> = {
  github: Github,
  linkedin: Linkedin,
  twitter: Twitter,
  facebook: Globe,
  youtube: Youtube,
  whatsapp: MessageCircle,
  mail: Mail,
};

interface CalendarGridData {
  monthName: string;
  weekdayUpper: string;
  todayDate: number;
  todayWeekday: number;
  cells: Array<number | null>;
}

function buildDhakaCalendar(date: Date): CalendarGridData {
  const parts = getZonedDateParts(date, availability.timezone);
  const firstWeekday = new Date(
    Date.UTC(parts.year, parts.month - 1, 1)
  ).getUTCDay();
  const daysInMonth = new Date(Date.UTC(parts.year, parts.month, 0)).getUTCDate();
  const anchorUtc = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12));

  const monthName = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "long",
  }).format(anchorUtc);

  const weekdayUpper = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
  })
    .format(anchorUtc)
    .toUpperCase();

  const cells: Array<number | null> = [];
  for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);

  return {
    monthName,
    weekdayUpper,
    todayDate: parts.day,
    todayWeekday: parts.weekday,
    cells,
  };
}

function toWidgetRect(el: HTMLElement): WidgetLaunchRect {
  const rect = el.getBoundingClientRect();
  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
  };
}

function AnalogDhakaClock({
  hour,
  minute,
  second,
}: {
  hour: number;
  minute: number;
  second: number;
}) {
  const secAngle = second * 6;
  const minAngle = minute * 6 + second * 0.1;
  const hourAngle = (hour % 12) * 30 + minute * 0.5;

  return (
    <svg viewBox="0 0 100 100" className="h-[78px] w-[78px]" aria-hidden="true">
      <circle cx="50" cy="50" r="46" className="os-clock-face" strokeWidth="1" />
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = i * 30;
        return (
          <line
            key={i}
            x1="50"
            y1="8.5"
            x2="50"
            y2="13.5"
            strokeWidth="1.6"
            strokeLinecap="round"
            className="os-clock-tick-major"
            transform={`rotate(${angle} 50 50)`}
          />
        );
      })}
      {/* Hour hand */}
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
      {/* Minute hand */}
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
      {/* Red second hand */}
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

interface MacOSWidgetStackProps {
  variant: "desktop" | "drawer";
  onBeforeLaunch?: () => void;
}

/**
 * Shared macOS-style widget collection used both on the desktop (>=1280px)
 * and inside the Notification Center drawer (<1280px).
 */
export function MacOSWidgetStack({ variant, onBeforeLaunch }: MacOSWidgetStackProps) {
  const openApp = useOSStore((s) => s.openApp);
  const startTour = useOSStore((s) => s.startTour);
  const weather = useWeatherData();

  const minuteNow = useSharedMinuteClock();
  const secondNow = useSharedSecondClock();
  const [unit, setUnit] = useState<WeatherTempUnit>("C");

  useEffect(() => {
    setUnit(readSavedTempUnit());
    const syncUnit = () => setUnit(readSavedTempUnit());
    window.addEventListener("storage", syncUnit);
    window.addEventListener("nafij-weather-unit-change", syncUnit);
    return () => {
      window.removeEventListener("storage", syncUnit);
      window.removeEventListener("nafij-weather-unit-change", syncUnit);
    };
  }, []);

  const totalSkillsCount = useMemo(
    () => skillCategories.reduce((sum, cat) => sum + cat.skills.length, 0),
    []
  );

  const dhakaCalendar = useMemo(
    () => (minuteNow ? buildDhakaCalendar(minuteNow) : null),
    [minuteNow]
  );

  const dhakaSecondParts = useMemo(
    () => (secondNow ? getZonedDateParts(secondNow, "Asia/Dhaka") : null),
    [secondNow]
  );

  const dhakaDigitalTime = useMemo(() => {
    if (!secondNow) return "--:--";
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Dhaka",
      hour: "numeric",
      minute: "2-digit",
    }).format(secondNow);
  }, [secondNow]);

  const dhakaFallbackClockParts = useMemo(() => {
    if (!minuteNow) return { time: "--:--", period: "" };
    const formatted = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Dhaka",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(minuteNow);
    const [time, period] = formatted.split(" ");
    return { time: time ?? "--:--", period: period ?? "" };
  }, [minuteNow]);

  const isAvailableToday = dhakaCalendar
    ? (availability.days as ReadonlyArray<number>).includes(dhakaCalendar.todayWeekday)
    : false;

  const launchWidget = (appId: OSAppId, el: HTMLElement) => {
    const rect = toWidgetRect(el);
    onBeforeLaunch?.();
    openApp(appId, {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      widgetRect: rect,
    });
  };

  const handleStartKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      launchWidget("guide", e.currentTarget);
    }
  };

  const isDrawer = variant === "drawer";
  const smallSizeCls = isDrawer
    ? "w-full min-h-[154px] aspect-square max-h-[170px]"
    : "w-[var(--widget-sm)] h-[var(--widget-sm)]";
  const mediumSizeCls = isDrawer
    ? "w-full min-h-[154px] h-[170px]"
    : "w-[var(--widget-md)] h-[var(--widget-sm)]";

  const weatherData = weather.status === "ready" ? weather.data : null;
  const weatherStyle = weatherData
    ? {
        background: getWeatherWidgetBackground(
          weatherData.current.conditionKind,
          weatherData.current.isDay
        ),
      }
    : undefined;

  return (
    <div
      className={
        isDrawer
          ? "flex flex-col gap-3"
          : "os-widget-grid"
      }
    >
      {/* 1. Calendar Widget (Medium 360x170) */}
      <button
        type="button"
        role="button"
        data-widget-app="calendar"
        aria-label="Open Calendar app"
        onClick={(e: MouseEvent<HTMLButtonElement>) =>
          launchWidget("calendar", e.currentTarget)
        }
        className={`os-macos-widget os-focus-ring group relative flex items-stretch justify-between text-left cursor-pointer transition-transform duration-150 ease-out hover:scale-[1.02] motion-reduce:hover:scale-100 pointer-events-auto ${
          !isDrawer ? "os-widget-slot-calendar" : ""
        } ${mediumSizeCls}`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[22px] bg-white opacity-0 transition-opacity duration-150 group-hover:opacity-[0.04]"
        />

        <div className="relative z-10 flex flex-1 min-w-0 flex-col justify-between pr-3">
          <div>
            <p
              suppressHydrationWarning
              className="os-text-red text-[11px] font-semibold uppercase"
            >
              {dhakaCalendar?.weekdayUpper ?? "TODAY"}
            </p>
            <p suppressHydrationWarning className="os-widget-numeral mt-1 text-[var(--text)]">
              {dhakaCalendar?.todayDate ?? "—"}
            </p>
          </div>

          <p className="text-[11px] leading-snug text-[var(--text-2)] line-clamp-2">
            {isAvailableToday
              ? `${availability.note}: ${availability.start}–${availability.end}`
              : "No events today"}
          </p>
        </div>

        <div className="relative z-10 flex w-[138px] shrink-0 flex-col justify-between">
          <p
            suppressHydrationWarning
            className="text-[11px] font-semibold text-[var(--text)]"
          >
            {dhakaCalendar?.monthName ?? "Calendar"}
          </p>
          <div>
            <div className="grid grid-cols-7 gap-0.5 text-center text-[9px] font-medium text-[var(--text-3)] mb-0.5">
              {WEEKDAY_HEADERS.map((d, idx) => (
                <span key={`${d}-${idx}`}>{d}</span>
              ))}
            </div>
            <div
              suppressHydrationWarning
              className="grid grid-cols-7 gap-y-0 text-center text-[9px] tabular-nums"
            >
              {dhakaCalendar?.cells.map((day, idx) => {
                if (day === null) return <span key={`e-${idx}`} />;
                const isToday = day === dhakaCalendar.todayDate;
                return (
                  <span
                    key={day}
                    className={`mx-auto flex h-[14px] w-[14px] items-center justify-center rounded-full leading-none ${
                      isToday ? "os-cal-today font-semibold" : "text-[var(--text-2)]"
                    }`}
                  >
                    {day}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </button>

      {/* Row 2: Weather (Small) + Clock (Small) */}
      <div
        className={`flex items-stretch justify-between gap-[var(--widget-gap)] ${
          isDrawer ? "grid grid-cols-2 gap-3" : "os-widget-slot-pair"
        }`}
      >
        {/* 2. Weather Widget (Small 170x170; falls back to clock if weather fetch fails) */}
        <button
          type="button"
          role="button"
          data-widget-app="weather"
          aria-label={
            weather.status === "error"
              ? "Weather unavailable, open Weather app"
              : "Open Weather app for Dhaka"
          }
          onClick={(e: MouseEvent<HTMLButtonElement>) =>
            launchWidget("weather", e.currentTarget)
          }
          style={weatherStyle}
          className={`os-macos-widget os-focus-ring group relative flex flex-col justify-between text-left cursor-pointer transition-transform duration-150 ease-out hover:scale-[1.02] motion-reduce:hover:scale-100 pointer-events-auto ${smallSizeCls}`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[22px] bg-white opacity-0 transition-opacity duration-150 group-hover:opacity-[0.04]"
          />

          {weather.status === "error" ? (
            <div className="relative z-10 flex h-full flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-[var(--text)]">Dhaka</span>
              </div>
              <p suppressHydrationWarning className="os-widget-numeral text-[var(--text)]">
                {dhakaFallbackClockParts.time}
              </p>
              <p className="text-[11px] text-[var(--text-2)]">
                {dhakaFallbackClockParts.period
                  ? `${dhakaFallbackClockParts.period} · Local clock`
                  : "Local clock"}
              </p>
            </div>
          ) : weatherData ? (
            <div className="relative z-10 flex h-full flex-col justify-between">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[13px] font-semibold text-[var(--text)] truncate">
                  {weatherData.location}
                </span>
                <WeatherIcon
                  condition={weatherData.current.conditionKind}
                  isDay={weatherData.current.isDay}
                  size={20}
                />
              </div>

              <p className="os-widget-numeral text-[var(--text)]">
                {convertTemp(weatherData.current.temperatureC, unit)}°
              </p>

              <div>
                <p className="text-[12px] font-medium text-[var(--text)] truncate">
                  {weatherData.current.conditionLabel}
                </p>
                <p className="text-[11px] text-[var(--text-2)] tabular-nums">
                  H:{convertTemp(weatherData.todayHighC, unit)}° L:
                  {convertTemp(weatherData.todayLowC, unit)}°
                </p>
              </div>
            </div>
          ) : (
            <div className="relative z-10 flex h-full flex-col justify-between">
              <span className="text-[13px] font-semibold text-[var(--text)]">Dhaka</span>
              <p className="os-widget-numeral text-[var(--text-3)]">--°</p>
              <p className="text-[11px] text-[var(--text-2)]">Updating…</p>
            </div>
          )}
        </button>

        {/* 3. Clock Widget (Small 170x170) */}
        <button
          type="button"
          role="button"
          data-widget-app="clock"
          aria-label="Open World Clock app"
          onClick={(e: MouseEvent<HTMLButtonElement>) =>
            launchWidget("clock", e.currentTarget)
          }
          className={`os-macos-widget os-focus-ring group relative flex flex-col items-center justify-between text-center cursor-pointer transition-transform duration-150 ease-out hover:scale-[1.02] motion-reduce:hover:scale-100 pointer-events-auto ${smallSizeCls}`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[22px] bg-white opacity-0 transition-opacity duration-150 group-hover:opacity-[0.04]"
          />

          <div className="relative z-10 flex flex-1 items-center justify-center">
            <AnalogDhakaClock
              hour={dhakaSecondParts?.hour ?? 12}
              minute={dhakaSecondParts?.minute ?? 0}
              second={dhakaSecondParts?.second ?? 0}
            />
          </div>

          <div className="relative z-10 w-full">
            <p
              suppressHydrationWarning
              className="text-[13px] font-semibold text-[var(--text)] tabular-nums leading-tight"
            >
              {dhakaDigitalTime}
            </p>
            <p className="text-[11px] text-[var(--text-2)] leading-tight">Dhaka</p>
          </div>
        </button>
      </div>

      {/* 4. Highlights Widget (Small 170x170, real stats separated by thin hairline divider) */}
      <button
        type="button"
        role="button"
        data-widget-app="preview"
        aria-label="Open Client Quick View"
        onClick={(e: MouseEvent<HTMLButtonElement>) =>
          launchWidget("preview", e.currentTarget)
        }
        className={`os-macos-widget os-focus-ring group relative flex flex-col justify-between text-left cursor-pointer transition-transform duration-150 ease-out hover:scale-[1.02] motion-reduce:hover:scale-100 pointer-events-auto ${
          !isDrawer ? "os-widget-slot-highlights" : ""
        } ${smallSizeCls}`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[22px] bg-white opacity-0 transition-opacity duration-150 group-hover:opacity-[0.04]"
        />

        <div className="relative z-10 flex items-center justify-between gap-2 w-full">
          <span className="text-[13px] font-semibold text-[var(--text)]">
            Highlights
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-2)] shrink-0">
            <span className="os-status-dot" aria-hidden="true" />
            Available
          </span>
        </div>

        <div className="relative z-10 flex flex-1 flex-col justify-center gap-1.5 w-full pt-1">
          {profileStats.slice(0, 2).map((stat, index) => (
            <div key={stat.label}>
              {index > 0 && <div className="mb-1.5 h-px w-full bg-[var(--separator)]" />}
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[30px] min-[1440px]:text-[36px] font-light leading-none tabular-nums text-[var(--text)]">
                  {stat.value}
                </span>
                <span className="text-[11px] text-[var(--text-2)] truncate">
                  {stat.label.toLowerCase().includes("client")
                    ? "Clients"
                    : "Projects"}
                </span>
              </div>
            </div>
          ))}
        </div>
      </button>

      {/* 5. Start Here Widget (Medium 360x170) */}
      <div
        role="button"
        tabIndex={0}
        data-widget-app="guide"
        aria-label="Start Here: Open Portfolio Guide"
        onClick={(e: MouseEvent<HTMLDivElement>) =>
          launchWidget("guide", e.currentTarget)
        }
        onKeyDown={handleStartKeyDown}
        className={`os-macos-widget os-focus-ring group relative flex flex-col justify-between text-left cursor-pointer transition-transform duration-150 ease-out hover:scale-[1.02] motion-reduce:hover:scale-100 pointer-events-auto ${
          !isDrawer ? "os-widget-slot-start" : ""
        } ${mediumSizeCls}`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[22px] bg-white opacity-0 transition-opacity duration-150 group-hover:opacity-[0.04]"
        />

        <div className="relative z-10 flex items-center justify-between">
          <span className="text-[13px] font-semibold text-[var(--text)]">
            Start Here
          </span>
          <span className="text-[11px] text-[var(--text-2)]">⌘K</span>
        </div>

        <p className="relative z-10 text-[12px] leading-snug text-[var(--text-2)]">
          Explore {projects.length} projects, {totalSkillsCount} skills across{" "}
          {skillCategories.length} stacks and {services.length} services
        </p>

        <div className="relative z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onBeforeLaunch?.();
              startTour();
            }}
            className="os-btn-primary os-focus-ring px-3 py-1.5 text-[12px]"
          >
            Take the tour
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onBeforeLaunch?.();
              openApp("photos");
            }}
            className="os-btn-secondary os-focus-ring px-3 py-1.5 text-[12px]"
          >
            Projects
          </button>
        </div>
      </div>
    </div>
  );
}

export function DesktopWidgets() {
  const openContactWithSubject = useOSStore((s) => s.openContactWithSubject);
  const featuredSocials = socialLinks.filter((s) =>
    ["github", "linkedin", "whatsapp", "mail", "twitter", "youtube"].includes(s.id)
  );

  return (
    <>
      {/* Left Desktop Widgets Stack (hidden below 1280px; accessible via MenuBar clock & Spotlight) */}
      <aside
        aria-label="Desktop Widgets"
        onClick={(e) => e.stopPropagation()}
        className="pointer-events-none fixed top-[44px] left-[24px] z-10 hidden xl:block"
      >
        <MacOSWidgetStack variant="desktop" />
      </aside>

      {/* Bottom-Right Quick Social Links Card (desktop >=1280px only) */}
      <aside
        aria-label="Find me online widget"
        onClick={(e) => e.stopPropagation()}
        className="os-macos-widget pointer-events-auto fixed bottom-28 right-4 sm:right-6 z-10 hidden xl:block w-56 space-y-2"
      >
        <p className="text-[13px] font-semibold text-[var(--text)]">Find me online</p>
        <div className="grid grid-cols-2 gap-1.5">
          {featuredSocials.map((social) => {
            const Icon = SOCIAL_ICON_MAP[social.id];
            if (social.id === "mail") {
              return (
                <button
                  key={social.id}
                  type="button"
                  onClick={() => openContactWithSubject("Hi Nafij — Project Inquiry")}
                  className="os-focus-ring flex items-center gap-1.5 rounded-[8px] px-2 py-1 text-left text-[12px] font-medium text-[var(--text-2)] hover:text-[var(--text)] transition-colors"
                >
                  <Icon size={12} className="shrink-0" aria-hidden="true" />
                  <span className="truncate">{social.label}</span>
                </button>
              );
            }
            return (
              <a
                key={social.id}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                className="os-focus-ring flex items-center gap-1.5 rounded-[8px] px-2 py-1 text-[12px] font-medium text-[var(--text-2)] hover:text-[var(--text)] transition-colors"
              >
                <Icon size={12} className="shrink-0" aria-hidden="true" />
                <span className="truncate">{social.label}</span>
              </a>
            );
          })}
        </div>
      </aside>
    </>
  );
}
