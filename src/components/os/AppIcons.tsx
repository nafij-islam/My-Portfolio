"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import {
  getAppRegistryEntry,
  getFileIconPath,
  type OSAppId,
} from "@/components/os/app-registry";
import type { DesktopItemKind } from "@/components/os/os-config";
import { useOSStore } from "@/store/os-store";

interface AppIconProps {
  id: OSAppId;
  size?: number;
  className?: string;
  showBadge?: boolean;
}

const MONTH_ABBR = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
] as const;

function LiveCalendarSquircle({
  monthLabel,
  dayNumber,
  className,
}: {
  monthLabel: string;
  dayNumber: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect x="0" y="0" width="256" height="256" className="os-svg-cal-paper" />
      <rect x="0" y="0" width="256" height="76" className="os-svg-cal-band" />
      <text
        x="128"
        y="53"
        textAnchor="middle"
        fontSize="36"
        fontWeight="600"
        className="os-svg-cal-text-white font-sans"
      >
        {monthLabel}
      </text>
      <text
        x="128"
        y="198"
        textAnchor="middle"
        fontSize="124"
        fontWeight="600"
        className="os-svg-cal-text-dark font-sans"
      >
        {dayNumber}
      </text>
    </svg>
  );
}

/**
 * Per-icon scale factor so every squircle artwork fills the 22.37% rounded
 * mask cleanly without outer padding discrepancies or dark/transparent edge halos.
 */
const ICON_MASK_SCALE: Partial<Record<OSAppId, number>> = {
  finder: 1.06,
  photos: 1.04,
  notes: 1.12,
  mail: 1.15,
  launchpad: 1.3,
  messages: 1.3,
  spotify: 1.3,
  calendar: 1.3,
  preview: 1.3,
  terminal: 1.3,
  settings: 1.3,
  linkedin: 1.3,
  trash: 1.05,
};

/**
 * Renders the application's icon from the central app-registry (256px WebP by
 * default, 512px WebP via srcSet for Retina/high-DPI crispness) inside a
 * uniform 22.37% squircle mask with zero drop-shadows or edge halos.
 */
export function AppIcon({
  id,
  size = 48,
  className = "w-full h-full",
  showBadge = false,
}: AppIconProps) {
  const hasOpenedAssistant = useOSStore((s) => s.hasOpenedAssistant);
  const [today, setToday] = useState<{ month: string; day: number } | null>(null);

  useEffect(() => {
    if (id !== "calendar") return;
    const now = new Date();
    setToday({
      month: MONTH_ABBR[now.getMonth()] ?? "DEC",
      day: now.getDate(),
    });
  }, [id]);

  const entry = getAppRegistryEntry(id);
  const showUnreadBadge = showBadge && id === "messages" && !hasOpenedAssistant;

  const badgeOverlay = showUnreadBadge ? (
    <span
      aria-label="1 unread assistant message"
      className="pointer-events-none absolute top-0 right-0 z-10 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--error)] px-1 text-[10px] font-semibold leading-none text-primary-foreground"
    >
      1
    </span>
  ) : null;

  if (id === "calendar" && today) {
    return (
      <span className={`relative inline-flex shrink-0 items-center justify-center ${className}`}>
        <span className="h-full w-full overflow-hidden rounded-[22.37%] bg-transparent">
          <LiveCalendarSquircle
            monthLabel={today.month}
            dayNumber={today.day}
            className="h-full w-full select-none"
          />
        </span>
      </span>
    );
  }

  if (entry.icon) {
    const scale = ICON_MASK_SCALE[id] ?? 1.04;
    const isTrash = id === "trash";
    const srcSet = entry.largeIcon
      ? `${entry.icon} 1x, ${entry.largeIcon} 2x`
      : undefined;

    return (
      <span className={`relative inline-flex shrink-0 items-center justify-center ${className}`}>
        <span className="h-full w-full overflow-hidden rounded-[22.37%] bg-transparent">
          <img
            src={entry.icon}
            srcSet={srcSet}
            alt=""
            width={size}
            height={size}
            decoding="async"
            draggable={false}
            style={
              scale !== 1
                ? { transform: `scale(${scale})`, transformOrigin: "center" }
                : undefined
            }
            className={`h-full w-full select-none ${
              isTrash ? "object-contain" : "object-cover"
            }`}
          />
        </span>
        {badgeOverlay}
      </span>
    );
  }

  if (id === "weather") {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <rect x="2" y="2" width="60" height="60" rx="14" className="os-svg-weather-bg" />
        <circle cx="24" cy="24" r="9.5" className="os-weather-sun" />
        <path
          d="M21 44h23.5a7.5 7.5 0 0 0 .8-15 10.5 10.5 0 0 0-20-2.4A8 8 0 0 0 21 44Z"
          className="os-weather-cloud"
        />
      </svg>
    );
  }

  if (id === "clock") {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <rect x="2" y="2" width="60" height="60" rx="14" className="os-svg-clock-bg" />
        <circle cx="32" cy="32" r="22" className="os-svg-clock-face" />
        <path
          d="M32 32V19M32 32L41 37"
          className="os-svg-clock-hand"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M32 35L23 23"
          className="os-clock-second-hand"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx="32" cy="32" r="2.2" className="os-clock-second-dot" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="14"
        className="os-file-paper-fill"
        strokeWidth="1.5"
      />
      <path
        d="M20 14H36L46 24V50H20V14Z"
        className="os-file-paper-accent"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M25 32H39M25 39H35"
        className="os-file-paper-line"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface DesktopFileIconProps {
  kind: DesktopItemKind;
  size?: number;
  className?: string;
}

/**
 * Renders 128px optimized WebP assets for Resume.pdf and Downloads folder,
 * and neutral code-generated macOS blue folder / white document icons for
 * Projects, Hire Me, and other items without image files.
 */
export function DesktopFileIcon({
  kind,
  size = 64,
  className = "w-16 h-16",
}: DesktopFileIconProps) {
  if (kind === "pdf") {
    return (
      <Image
        src={getFileIconPath("file-pdf", 128)}
        alt=""
        width={size}
        height={size}
        sizes={`${size}px`}
        draggable={false}
        className={`${className} object-contain select-none pointer-events-none`}
      />
    );
  }

  if (kind === "downloads") {
    return (
      <Image
        src={getFileIconPath("folder-downloads", 128)}
        alt=""
        width={size}
        height={size}
        sizes={`${size}px`}
        draggable={false}
        className={`${className} object-contain select-none pointer-events-none`}
      />
    );
  }

  if (kind === "folder") {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <path
          d="M6 16C6 13.79 7.79 12 10 12H23.5L27.5 17H54C56.21 17 58 18.79 58 21V24H6V16Z"
          className="os-file-folder-back"
        />
        <rect
          x="6"
          y="18"
          width="52"
          height="34"
          rx="5"
          className="os-file-folder-fill"
          strokeWidth="1.2"
        />
      </svg>
    );
  }

  // Neutral white document icon (e.g. Hire Me)
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path
        d="M14 9C14 7.34 15.34 6 17 6H38L50 18V55C50 56.66 48.66 58 47 58H17C15.34 58 14 56.66 14 55V9Z"
        className="os-file-paper-fill"
        strokeWidth="1.3"
      />
      <path
        d="M38 6V16C38 17.1 38.9 18 40 18H50L38 6Z"
        className="os-file-paper-fold"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M21 26H43M21 33H43M21 40H37M21 47H31"
        className="os-file-paper-line"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
