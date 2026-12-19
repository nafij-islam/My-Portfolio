"use client";

import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AnimatePresence,
  cancelFrame,
  frame,
  motion,
  useAnimationControls,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { useOSStore, type OSDockSize } from "@/store/os-store";
import { DOCK_APPS, type DockAppItem } from "@/components/os/os-config";
import { AppIcon } from "@/components/os/AppIcons";

const MAGNIFY_DISTANCE = 150;
const BASE_DESKTOP_SIZE = 64;
const MAX_DESKTOP_SIZE = 92;
const MAGNIFY_RATIO = MAX_DESKTOP_SIZE / BASE_DESKTOP_SIZE;
const DOCK_GAP_PX = 8;
const DOCK_HORIZONTAL_PADDING_PX = 24;
const DOCK_BORDER_PX = 2;
const DOCK_PADDING_TOP_PX = 10;
const DOCK_PADDING_BOTTOM_PX = 12;
const SEPARATOR_EXTRA_PX = 1 + DOCK_GAP_PX;
const TOOLTIP_HOVER_DELAY_MS = 100;
const TOOLTIP_GAP_PX = 10;

const DOCK_SPRING = {
  stiffness: 260,
  damping: 28,
  mass: 0.6,
} as const;

interface DockSizeMetrics {
  base: number;
  max: number;
}

interface TooltipTarget {
  id: string;
  label: string;
  anchorEl: HTMLElement;
  sizeMV?: MotionValue<number>;
}

const SEPARATOR_COUNT = DOCK_APPS.filter((app) => app.separatorBefore).length;

function getDockMetrics(
  viewportWidth: number,
  dockSize: OSDockSize,
  canMagnify: boolean
): DockSizeMetrics {
  const targetBase =
    viewportWidth < 1280
      ? dockSize === "small"
        ? 48
        : dockSize === "large"
          ? 60
          : 56
      : dockSize === "small"
        ? 52
        : dockSize === "large"
          ? 72
          : BASE_DESKTOP_SIZE;

  const fixedOverhead =
    Math.max(0, DOCK_APPS.length - 1) * DOCK_GAP_PX +
    SEPARATOR_COUNT * SEPARATOR_EXTRA_PX +
    DOCK_HORIZONTAL_PADDING_PX +
    DOCK_BORDER_PX;
  const maxDockWidth = Math.max(320, viewportWidth - 32);
  const effectiveSlots = canMagnify ? DOCK_APPS.length + 0.95 : DOCK_APPS.length;
  const fitCap = Math.max(
    32,
    Math.floor((maxDockWidth - fixedOverhead) / effectiveSlots)
  );

  const base = Math.min(targetBase, fitCap);
  const max = canMagnify ? Math.round(base * MAGNIFY_RATIO) : base;
  return { base, max };
}

interface DockProps {
  isTablet?: boolean;
}

export function Dock({ isTablet: _isTablet = false }: DockProps) {
  const mouseLocalX = useMotionValue(Infinity);
  const windows = useOSStore((s) => s.windows);
  const openApp = useOSStore((s) => s.openApp);
  const dockSize = useOSStore((s) => s.dockSize);
  const dockMagnification = useOSStore((s) => s.dockMagnification);
  const isDraggingWindow = useOSStore((s) => s.isDraggingWindow);
  const prefersReducedMotion = Boolean(useReducedMotion());

  const [canHoverMagnify, setCanHoverMagnify] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(1440);
  const [activeTooltip, setActiveTooltip] = useState<TooltipTarget | null>(null);
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const navCenterXRef = useRef<number>(720);

  useEffect(() => {
    const hoverQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const updateHover = () => setCanHoverMagnify(hoverQuery.matches);
    const updateWidth = () => {
      setViewportWidth(window.innerWidth);
      navCenterXRef.current = window.innerWidth / 2;
    };

    updateHover();
    updateWidth();
    hoverQuery.addEventListener("change", updateHover);
    window.addEventListener("resize", updateWidth);
    return () => {
      hoverQuery.removeEventListener("change", updateHover);
      window.removeEventListener("resize", updateWidth);
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    };
  }, []);

  const clearTooltip = useCallback(() => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setActiveTooltip(null);
  }, []);

  useEffect(() => {
    if (isDraggingWindow) {
      clearTooltip();
    }
  }, [isDraggingWindow, clearTooltip]);

  const scheduleHoverTooltip = useCallback(
    (target: TooltipTarget) => {
      if (isDraggingWindow) return;
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = setTimeout(() => {
        setActiveTooltip(target);
      }, TOOLTIP_HOVER_DELAY_MS);
    },
    [isDraggingWindow]
  );

  const showFocusTooltip = useCallback(
    (target: TooltipTarget) => {
      if (isDraggingWindow) return;
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
      setActiveTooltip(target);
    },
    [isDraggingWindow]
  );

  const canMagnify = canHoverMagnify && dockMagnification && !prefersReducedMotion;
  const hasFullscreenWindow = windows.some((w) => w.fullscreen && !w.minimized);
  const metrics = getDockMetrics(viewportWidth, dockSize, canMagnify);
  const dockHeight =
    metrics.base + DOCK_PADDING_TOP_PX + DOCK_PADDING_BOTTOM_PX;

  useEffect(() => {
    if (hasFullscreenWindow) {
      clearTooltip();
    }
    if (!canMagnify || hasFullscreenWindow) {
      mouseLocalX.set(Infinity);
      navRef.current?.removeAttribute("data-dock-active");
    }
  }, [canMagnify, hasFullscreenWindow, clearTooltip, mouseLocalX]);

  // Precompute symmetric rest centers around 0 so neighbors move smoothly without layout feedback loops
  const totalRestContentWidth =
    DOCK_APPS.length * metrics.base +
    Math.max(0, DOCK_APPS.length - 1) * DOCK_GAP_PX +
    SEPARATOR_COUNT * SEPARATOR_EXTRA_PX;

  let passedSeparators = 0;

  return (
    <>
      <div
        aria-hidden={hasFullscreenWindow}
        className={`fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-max max-w-[calc(100vw-32px)] transition-all duration-200 ease-out ${
          hasFullscreenWindow
            ? "translate-y-28 opacity-0 pointer-events-none"
            : "translate-y-0 opacity-100"
        }`}
      >
        <nav
          ref={navRef}
          aria-label="Application Dock"
          onPointerEnter={(e) => {
            if (!canMagnify || e.pointerType === "touch") return;
            if (navRef.current) {
              const rect = navRef.current.getBoundingClientRect();
              navCenterXRef.current = rect.left + rect.width / 2;
              navRef.current.setAttribute("data-dock-active", "true");
            }
            mouseLocalX.set(e.clientX - navCenterXRef.current);
          }}
          onPointerMove={(e) => {
            if (!canMagnify || e.pointerType === "touch") return;
            mouseLocalX.set(e.clientX - navCenterXRef.current);
          }}
          onPointerLeave={() => {
            mouseLocalX.set(Infinity);
            navRef.current?.removeAttribute("data-dock-active");
            clearTooltip();
          }}
          style={{
            height: dockHeight,
            paddingTop: DOCK_PADDING_TOP_PX,
            paddingBottom: DOCK_PADDING_BOTTOM_PX,
            paddingLeft: DOCK_HORIZONTAL_PADDING_PX / 2,
            paddingRight: DOCK_HORIZONTAL_PADDING_PX / 2,
            gap: DOCK_GAP_PX,
            maxWidth: "calc(100vw - 32px)",
          }}
          className="group os-dock flex items-end justify-center overflow-visible"
        >
          {DOCK_APPS.map((app, index) => {
            if (app.separatorBefore) passedSeparators += 1;
            const restCenterOffset =
              -totalRestContentWidth / 2 +
              index * (metrics.base + DOCK_GAP_PX) +
              passedSeparators * SEPARATOR_EXTRA_PX +
              metrics.base / 2;

            const isRunning =
              app.opensWindow && windows.some((w) => w.appId === app.id);

            return (
              <Fragment key={app.id}>
                {app.separatorBefore && (
                  <div
                    role="separator"
                    aria-orientation="vertical"
                    style={{ height: Math.round(metrics.base * 0.72) }}
                    className="w-px shrink-0 self-center bg-[var(--separator)]"
                  />
                )}
                <DockIconButton
                  app={app}
                  baseSize={metrics.base}
                  maxSize={metrics.max}
                  restCenterOffset={restCenterOffset}
                  mouseLocalX={mouseLocalX}
                  canMagnify={canMagnify}
                  prefersReducedMotion={prefersReducedMotion}
                  isRunning={isRunning}
                  tooltipId={
                    activeTooltip?.id === app.id ? `dock-tooltip-${app.id}` : undefined
                  }
                  onHoverStart={(el, sizeMV) =>
                    scheduleHoverTooltip({
                      id: app.id,
                      label: app.title,
                      anchorEl: el,
                      sizeMV,
                    })
                  }
                  onHoverEnd={clearTooltip}
                  onFocusShow={(el, sizeMV) =>
                    showFocusTooltip({
                      id: app.id,
                      label: app.title,
                      anchorEl: el,
                      sizeMV,
                    })
                  }
                  onFocusHide={clearTooltip}
                  onOpen={() => openApp(app.id)}
                />
              </Fragment>
            );
          })}
        </nav>
      </div>

      <AnimatePresence>
        {activeTooltip && !isDraggingWindow && !hasFullscreenWindow && (
          <DockTooltipPortal
            key="dock-tooltip"
            target={activeTooltip}
            prefersReducedMotion={prefersReducedMotion}
          />
        )}
      </AnimatePresence>
    </>
  );
}

function DockTooltipPortal({
  target,
  prefersReducedMotion,
}: {
  target: TooltipTarget;
  prefersReducedMotion: boolean;
}) {
  const tipRef = useRef<HTMLDivElement>(null);
  const tipX = useMotionValue(0);
  const tipY = useMotionValue(0);

  const syncPosition = useCallback(() => {
    const tipEl = tipRef.current;
    if (!tipEl || !target.anchorEl.isConnected) return;

    const anchorRect = target.anchorEl.getBoundingClientRect();
    const tipWidth = tipEl.offsetWidth || 80;
    const tipHeight = tipEl.offsetHeight || 28;

    const liveSize = target.sizeMV ? target.sizeMV.get() : anchorRect.height;
    const liveTop =
      target.sizeMV && anchorRect.bottom > 0
        ? anchorRect.bottom - liveSize
        : anchorRect.top;

    const rawLeft = anchorRect.left + anchorRect.width / 2 - tipWidth / 2;
    const clampedLeft = Math.max(
      8,
      Math.min(rawLeft, window.innerWidth - tipWidth - 8)
    );
    const top = Math.max(8, liveTop - tipHeight - TOOLTIP_GAP_PX);

    tipX.set(clampedLeft);
    tipY.set(top);
  }, [target, tipX, tipY]);

  useLayoutEffect(() => {
    syncPosition();
    const unsubSize = target.sizeMV?.on("change", syncPosition);
    frame.preRender(syncPosition, true);
    return () => {
      unsubSize?.();
      cancelFrame(syncPosition);
    };
  }, [target, syncPosition]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <motion.div
      ref={tipRef}
      id={`dock-tooltip-${target.id}`}
      role="tooltip"
      className="os-dock-tooltip fixed top-0 left-0 z-[9999] pointer-events-none"
      style={{ x: tipX, y: tipY }}
      initial={{ opacity: prefersReducedMotion ? 1 : 0 }}
      animate={{
        opacity: 1,
        transition: {
          duration: prefersReducedMotion ? 0 : 0.1,
          ease: "easeOut",
        },
      }}
      exit={{
        opacity: 0,
        transition: {
          duration: prefersReducedMotion ? 0 : 0.06,
          ease: "easeOut",
        },
      }}
    >
      {target.label}
    </motion.div>,
    document.body
  );
}

interface DockIconButtonProps {
  app: DockAppItem;
  baseSize: number;
  maxSize: number;
  restCenterOffset: number;
  mouseLocalX: MotionValue<number>;
  canMagnify: boolean;
  prefersReducedMotion: boolean;
  isRunning: boolean;
  tooltipId?: string;
  onHoverStart: (el: HTMLElement, sizeMV?: MotionValue<number>) => void;
  onHoverEnd: () => void;
  onFocusShow: (el: HTMLElement, sizeMV?: MotionValue<number>) => void;
  onFocusHide: () => void;
  onOpen: () => void;
}

function DockIconButton({
  app,
  baseSize,
  maxSize,
  restCenterOffset,
  mouseLocalX,
  canMagnify,
  prefersReducedMotion,
  isRunning,
  tooltipId,
  onHoverStart,
  onHoverEnd,
  onFocusShow,
  onFocusHide,
  onOpen,
}: DockIconButtonProps) {
  const buttonRef = useRef<HTMLAnchorElement & HTMLButtonElement>(null);
  const bounceControls = useAnimationControls();

  const restCenterMV = useMotionValue(restCenterOffset);
  const baseSizeMV = useMotionValue(baseSize);
  const maxSizeMV = useMotionValue(maxSize);

  const rawSize = useTransform(
    [mouseLocalX, restCenterMV, baseSizeMV, maxSizeMV] as const,
    ([localX, centerOffset, base, max]: number[]) => {
      if (!canMagnify || !Number.isFinite(localX)) return base;
      const dist = Math.abs(localX - centerOffset);
      if (dist >= MAGNIFY_DISTANCE) return base;
      const weight = 0.5 * (1 + Math.cos((Math.PI * dist) / MAGNIFY_DISTANCE));
      return base + (max - base) * weight;
    }
  );

  const size = useSpring(rawSize, DOCK_SPRING);

  useLayoutEffect(() => {
    restCenterMV.set(restCenterOffset);
    baseSizeMV.set(baseSize);
    maxSizeMV.set(maxSize);
    if (!canMagnify || !Number.isFinite(mouseLocalX.get())) {
      size.jump(baseSize);
    }
  }, [
    restCenterOffset,
    baseSize,
    maxSize,
    canMagnify,
    restCenterMV,
    baseSizeMV,
    maxSizeMV,
    mouseLocalX,
    size,
  ]);

  const handleActivate = () => {
    if (!prefersReducedMotion && app.opensWindow) {
      void bounceControls.start({
        y: [0, -14, 0, -8, 0, -3, 0],
        transition: {
          duration: 0.62,
          ease: "easeOut",
        },
      });
    }
    onOpen();
  };

  const isExternalOnly = !app.opensWindow && Boolean(app.externalUrl);
  const itemClasses =
    "os-focus-ring relative block shrink-0 rounded-[22.37%] group-data-[dock-active=true]:[contain:layout_paint] group-data-[dock-active=true]:[will-change:width,height]";
  const itemStyle = canMagnify
    ? {
        width: size,
        height: size,
        aspectRatio: 1,
      }
    : {
        width: baseSize,
        height: baseSize,
        aspectRatio: 1,
      };
  const activeSizeMV = canMagnify ? size : undefined;

  return (
    <div className="relative flex flex-col items-center shrink-0">
      <motion.div animate={bounceControls} className="will-change-transform">
        {isExternalOnly && app.externalUrl ? (
          <motion.a
            ref={buttonRef}
            href={app.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-dock-app={app.id}
            aria-label={`Open ${app.title} in a new tab`}
            aria-describedby={tooltipId}
            onPointerEnter={(e) => {
              if (e.pointerType !== "touch" && buttonRef.current) {
                onHoverStart(buttonRef.current, activeSizeMV);
              }
            }}
            onPointerLeave={onHoverEnd}
            onFocus={() => {
              if (buttonRef.current) onFocusShow(buttonRef.current, activeSizeMV);
            }}
            onBlur={onFocusHide}
            style={itemStyle}
            className={itemClasses}
          >
            <AppIcon id={app.id} size={baseSize} className="w-full h-full" />
          </motion.a>
        ) : (
          <motion.button
            ref={buttonRef}
            type="button"
            data-dock-app={app.id}
            aria-label={`Open ${app.title}`}
            aria-describedby={tooltipId}
            onClick={handleActivate}
            onPointerEnter={(e) => {
              if (e.pointerType !== "touch" && buttonRef.current) {
                onHoverStart(buttonRef.current, activeSizeMV);
              }
            }}
            onPointerLeave={onHoverEnd}
            onFocus={() => {
              if (buttonRef.current) onFocusShow(buttonRef.current, activeSizeMV);
            }}
            onBlur={onFocusHide}
            style={itemStyle}
            className={itemClasses}
          >
            <AppIcon
              id={app.id}
              size={baseSize}
              showBadge
              className="w-full h-full"
            />
          </motion.button>
        )}
      </motion.div>

      {/* Running indicator: crisp 4px white dot, 4px below the icon */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-white/90 transition-opacity duration-150 ${
          isRunning ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}
