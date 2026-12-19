"use client";

import {
  animate,
  motion,
  useDragControls,
  useMotionValue,
  usePresence,
  useReducedMotion,
} from "framer-motion";
import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { AppContent } from "@/components/os/AppContent";
import { AppIcon } from "@/components/os/AppIcons";
import {
  DOCK_CLEARANCE,
  MENU_BAR_HEIGHT,
  MIN_WINDOW_HEIGHT,
  MIN_WINDOW_WIDTH,
  useOSStore,
  type WidgetLaunchRect,
} from "@/store/os-store";

type ResizeDirection = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
type AnimationControl = ReturnType<typeof animate>;

interface WindowBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

const SPRING_CONFIG = {
  type: "spring" as const,
  stiffness: 300,
  damping: 30,
};

const RESIZE_HANDLES: ReadonlyArray<{
  dir: ResizeDirection;
  className: string;
  cursor: string;
}> = [
  { dir: "n", className: "top-0 left-2 right-2 h-1.5 -translate-y-0.5 cursor-ns-resize", cursor: "ns-resize" },
  { dir: "s", className: "bottom-0 left-2 right-2 h-1.5 translate-y-0.5 cursor-ns-resize", cursor: "ns-resize" },
  { dir: "e", className: "top-2 bottom-2 right-0 w-1.5 translate-x-0.5 cursor-ew-resize", cursor: "ew-resize" },
  { dir: "w", className: "top-2 bottom-2 left-0 w-1.5 -translate-x-0.5 cursor-ew-resize", cursor: "ew-resize" },
  { dir: "nw", className: "top-0 left-0 w-3 h-3 -translate-x-0.5 -translate-y-0.5 cursor-nwse-resize", cursor: "nwse-resize" },
  { dir: "ne", className: "top-0 right-0 w-3 h-3 translate-x-0.5 -translate-y-0.5 cursor-nesw-resize", cursor: "nesw-resize" },
  { dir: "sw", className: "bottom-0 left-0 w-3 h-3 -translate-x-0.5 translate-y-0.5 cursor-nesw-resize", cursor: "nesw-resize" },
  { dir: "se", className: "bottom-0 right-0 w-3 h-3 translate-x-0.5 translate-y-0.5 cursor-nwse-resize", cursor: "nwse-resize" },
];

function computeTargetBox(
  fullscreen: boolean,
  maximized: boolean,
  vw: number,
  vh: number,
  pos: { x: number; y: number },
  size: { width: number; height: number }
): WindowBox {
  if (fullscreen) {
    return {
      x: 0,
      y: -MENU_BAR_HEIGHT,
      width: Math.max(320, vw),
      height: Math.max(260, vh),
    };
  }

  if (maximized) {
    const margin = vw < 640 ? 4 : 8;
    const bottomGap = vw < 640 ? 74 : DOCK_CLEARANCE;
    return {
      x: margin,
      y: 0,
      width: Math.max(280, vw - margin * 2),
      height: Math.max(220, vh - MENU_BAR_HEIGHT - bottomGap),
    };
  }

  const maxFitW = Math.max(280, vw - 16);
  const maxFitH = Math.max(220, vh - MENU_BAR_HEIGHT - 16);
  const width = Math.min(size.width, maxFitW);
  const height = Math.min(size.height, maxFitH);

  const clampedX =
    size.width > maxFitW
      ? Math.max(0, Math.round((vw - width) / 2))
      : Math.max(0, Math.min(pos.x, Math.max(0, vw - width)));

  const workspaceH = Math.max(120, vh - MENU_BAR_HEIGHT);
  const maxY = Math.max(0, workspaceH - Math.min(height, Math.max(120, workspaceH - 44)));
  const clampedY = Math.max(0, Math.min(pos.y, maxY));

  return { x: clampedX, y: clampedY, width, height };
}

function getLiveWidgetRect(
  appId: string,
  fallback?: WidgetLaunchRect
): WidgetLaunchRect | undefined {
  if (typeof document === "undefined") return fallback;
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>(`[data-widget-app="${appId}"]`)
  );
  for (const candidate of candidates) {
    if (candidate.offsetParent === null) continue;
    const rect = candidate.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      };
    }
  }
  return fallback;
}

function getDockIconTarget(appId: string, vw: number, vh: number): { cx: number; cy: number } {
  const dockEl =
    document.querySelector<HTMLElement>(`[data-dock-app="${appId}"]`) ??
    document.querySelector<HTMLElement>('[data-dock-app="finder"]');

  if (dockEl) {
    const rect = dockEl.getBoundingClientRect();
    return {
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2 - MENU_BAR_HEIGHT,
    };
  }

  return {
    cx: vw / 2,
    cy: Math.max(40, vh - MENU_BAR_HEIGHT - 36),
  };
}

interface WindowProps {
  windowId: string;
}

export function Window({ windowId }: WindowProps) {
  const win = useOSStore((state) => state.windows.find((w) => w.id === windowId));
  const isFocused = useOSStore((state) => state.focusedWindowId === windowId);
  const focusWindow = useOSStore((state) => state.focusWindow);
  const closeWindow = useOSStore((state) => state.closeWindow);
  const minimizeWindow = useOSStore((state) => state.minimizeWindow);
  const toggleMaximize = useOSStore((state) => state.toggleMaximize);
  const toggleFullscreen = useOSStore((state) => state.toggleFullscreen);
  const updateWindowBounds = useOSStore((state) => state.updateWindowBounds);
  const setIsDraggingWindow = useOSStore((state) => state.setIsDraggingWindow);

  const prefersReducedMotion = useReducedMotion() ?? false;
  const [isPresent, safeToRemove] = usePresence();
  const dragControls = useDragControls();

  const [viewport, setViewport] = useState<{ vw: number; vh: number }>(() =>
    typeof window !== "undefined"
      ? { vw: window.innerWidth, vh: window.innerHeight }
      : { vw: 1280, vh: 800 }
  );

  const windowRef = useRef<HTMLElement | null>(null);
  const sizeRef = useRef<{ width: number; height: number }>(
    win ? { ...win.size } : { width: 640, height: 420 }
  );
  const hasMountedRef = useRef(false);
  const prevMinimizedRef = useRef<boolean>(win?.minimized ?? false);
  const prevMaximizedRef = useRef<boolean>(win?.maximized ?? false);
  const prevFullscreenRef = useRef<boolean>(win?.fullscreen ?? false);
  const isDraggingRef = useRef(false);
  const isResizingRef = useRef(false);
  const activeAnimationsRef = useRef<AnimationControl[]>([]);
  const resizeCleanupRef = useRef<(() => void) | null>(null);

  const initialBox = win
    ? computeTargetBox(
        win.fullscreen,
        win.maximized,
        viewport.vw,
        viewport.vh,
        win.position,
        win.size
      )
    : { x: 80, y: 40, width: 640, height: 420 };

  const x = useMotionValue(initialBox.x);
  const y = useMotionValue(initialBox.y);
  const scaleX = useMotionValue(1);
  const scaleY = useMotionValue(1);
  const opacity = useMotionValue(1);

  const stopAnimations = useCallback(() => {
    for (const control of activeAnimationsRef.current) {
      control.stop();
    }
    activeAnimationsRef.current = [];
  }, []);

  useEffect(() => {
    const handleViewportResize = () => {
      setViewport({ vw: window.innerWidth, vh: window.innerHeight });
    };
    window.addEventListener("resize", handleViewportResize);
    return () => {
      window.removeEventListener("resize", handleViewportResize);
    };
  }, []);

  useEffect(() => {
    return () => {
      stopAnimations();
      if (resizeCleanupRef.current) {
        resizeCleanupRef.current();
      }
    };
  }, [stopAnimations]);

  useLayoutEffect(() => {
    const el = windowRef.current;
    if (!el || !win) return;

    const targetBox = computeTargetBox(
      win.fullscreen,
      win.maximized,
      viewport.vw,
      viewport.vh,
      win.position,
      win.size
    );

    const startSpring = (controls: AnimationControl[]) => {
      activeAnimationsRef.current = controls;
    };

    // 1. Closing exit via AnimatePresence + usePresence (reverses widget FLIP if opened from widget)
    if (!isPresent) {
      stopAnimations();
      if (prefersReducedMotion || win.minimized) {
        safeToRemove();
        return;
      }
      const curX = x.get();
      const curY = y.get();
      const curW = el.offsetWidth || targetBox.width;
      const curH = el.offsetHeight || targetBox.height;
      const reverseRect = getLiveWidgetRect(win.appId, win.launchRect);

      const controls = reverseRect
        ? [
            animate(x, reverseRect.left, SPRING_CONFIG),
            animate(y, reverseRect.top - MENU_BAR_HEIGHT, SPRING_CONFIG),
            animate(scaleX, Math.max(0.08, reverseRect.width / curW), SPRING_CONFIG),
            animate(scaleY, Math.max(0.08, reverseRect.height / curH), SPRING_CONFIG),
            animate(opacity, 0, { duration: 0.2, ease: [0.22, 1, 0.36, 1] }),
          ]
        : [
            animate(x, curX + curW * 0.05, { duration: 0.14, ease: [0.22, 1, 0.36, 1] }),
            animate(y, curY + curH * 0.05, { duration: 0.14, ease: [0.22, 1, 0.36, 1] }),
            animate(scaleX, 0.9, { duration: 0.14, ease: [0.22, 1, 0.36, 1] }),
            animate(scaleY, 0.9, { duration: 0.14, ease: [0.22, 1, 0.36, 1] }),
            animate(opacity, 0, { duration: 0.14, ease: [0.22, 1, 0.36, 1] }),
          ];
      startSpring(controls);
      void Promise.all(controls.map((c) => Promise.resolve(c))).then(() => {
        safeToRemove();
      });
      return;
    }

    // 2. First mount entrance (FLIP from widget bounding rect when opened via widget)
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      prevMinimizedRef.current = win.minimized;
      prevMaximizedRef.current = win.maximized;
      prevFullscreenRef.current = win.fullscreen;

      el.style.width = `${targetBox.width}px`;
      el.style.height = `${targetBox.height}px`;
      sizeRef.current = { width: targetBox.width, height: targetBox.height };

      if (win.minimized) {
        const dock = getDockIconTarget(win.appId, viewport.vw, viewport.vh);
        x.set(dock.cx - targetBox.width * 0.06);
        y.set(dock.cy - targetBox.height * 0.04);
        scaleX.set(0.12);
        scaleY.set(0.08);
        opacity.set(0);
        el.style.visibility = "hidden";
        return;
      }

      el.style.visibility = "visible";
      if (prefersReducedMotion) {
        x.set(targetBox.x);
        y.set(targetBox.y);
        scaleX.set(1);
        scaleY.set(1);
        opacity.set(1);
        return;
      }

      if (win.launchRect) {
        x.set(win.launchRect.left);
        y.set(win.launchRect.top - MENU_BAR_HEIGHT);
        scaleX.set(Math.max(0.08, win.launchRect.width / targetBox.width));
        scaleY.set(Math.max(0.08, win.launchRect.height / targetBox.height));
        opacity.set(0.25);
      } else {
        x.set(targetBox.x + targetBox.width * 0.05);
        y.set(targetBox.y + targetBox.height * 0.05);
        scaleX.set(0.9);
        scaleY.set(0.9);
        opacity.set(0);
      }

      startSpring([
        animate(x, targetBox.x, SPRING_CONFIG),
        animate(y, targetBox.y, SPRING_CONFIG),
        animate(scaleX, 1, SPRING_CONFIG),
        animate(scaleY, 1, SPRING_CONFIG),
        animate(opacity, 1, { duration: 0.2, ease: "easeOut" }),
      ]);
      return;
    }

    const wasMinimized = prevMinimizedRef.current;
    const wasMaximized = prevMaximizedRef.current;
    const wasFullscreen = prevFullscreenRef.current;
    prevMinimizedRef.current = win.minimized;
    prevMaximizedRef.current = win.maximized;
    prevFullscreenRef.current = win.fullscreen;

    // 3. Genie minimize transition
    if (!wasMinimized && win.minimized) {
      stopAnimations();
      if (prefersReducedMotion) {
        opacity.set(0);
        el.style.visibility = "hidden";
        return;
      }

      const dock = getDockIconTarget(win.appId, viewport.vw, viewport.vh);
      const curW = el.offsetWidth || targetBox.width;
      const curH = el.offsetHeight || targetBox.height;
      const genieScaleX = 0.12;
      const genieScaleY = 0.08;
      const destX = dock.cx - (curW * genieScaleX) / 2;
      const destY = dock.cy - (curH * genieScaleY) / 2;

      const controls = [
        animate(x, destX, SPRING_CONFIG),
        animate(y, destY, SPRING_CONFIG),
        animate(scaleX, genieScaleX, SPRING_CONFIG),
        animate(scaleY, genieScaleY, SPRING_CONFIG),
        animate(opacity, 0, { duration: 0.22, ease: "easeIn" }),
      ];
      startSpring(controls);
      void Promise.all(controls.map((c) => Promise.resolve(c))).then(() => {
        if (prevMinimizedRef.current && windowRef.current) {
          windowRef.current.style.visibility = "hidden";
        }
      });
      return;
    }

    // 4. Genie restore transition
    if (wasMinimized && !win.minimized) {
      stopAnimations();
      el.style.visibility = "visible";
      el.style.width = `${targetBox.width}px`;
      el.style.height = `${targetBox.height}px`;
      sizeRef.current = { width: targetBox.width, height: targetBox.height };

      if (prefersReducedMotion) {
        x.set(targetBox.x);
        y.set(targetBox.y);
        scaleX.set(1);
        scaleY.set(1);
        opacity.set(1);
        return;
      }

      if (opacity.get() < 0.05) {
        const dock = getDockIconTarget(win.appId, viewport.vw, viewport.vh);
        x.set(dock.cx - (targetBox.width * 0.12) / 2);
        y.set(dock.cy - (targetBox.height * 0.08) / 2);
        scaleX.set(0.12);
        scaleY.set(0.08);
        opacity.set(0);
      }

      startSpring([
        animate(x, targetBox.x, SPRING_CONFIG),
        animate(y, targetBox.y, SPRING_CONFIG),
        animate(scaleX, 1, SPRING_CONFIG),
        animate(scaleY, 1, SPRING_CONFIG),
        animate(opacity, 1, { duration: 0.18, ease: "easeOut" }),
      ]);
      return;
    }

    // 5. Maximize / Full Screen / Restore FLIP transform animation
    if (
      (wasMaximized !== win.maximized || wasFullscreen !== win.fullscreen) &&
      !win.minimized
    ) {
      stopAnimations();
      const prevX = x.get();
      const prevY = y.get();
      const prevW = el.offsetWidth || targetBox.width;
      const prevH = el.offsetHeight || targetBox.height;

      el.style.visibility = "visible";
      el.style.width = `${targetBox.width}px`;
      el.style.height = `${targetBox.height}px`;
      sizeRef.current = { width: targetBox.width, height: targetBox.height };

      if (prefersReducedMotion) {
        x.set(targetBox.x);
        y.set(targetBox.y);
        scaleX.set(1);
        scaleY.set(1);
        opacity.set(1);
        return;
      }

      x.set(prevX);
      y.set(prevY);
      scaleX.set(prevW / targetBox.width);
      scaleY.set(prevH / targetBox.height);
      opacity.set(1);

      startSpring([
        animate(x, targetBox.x, SPRING_CONFIG),
        animate(y, targetBox.y, SPRING_CONFIG),
        animate(scaleX, 1, SPRING_CONFIG),
        animate(scaleY, 1, SPRING_CONFIG),
      ]);
      return;
    }

    // 6. Idle bounds sync (e.g., viewport resize, StrictMode remount recovery)
    if (!win.minimized && !isDraggingRef.current && !isResizingRef.current) {
      el.style.visibility = "visible";
      el.style.width = `${targetBox.width}px`;
      el.style.height = `${targetBox.height}px`;
      sizeRef.current = { width: targetBox.width, height: targetBox.height };

      if (opacity.get() < 0.99 || scaleX.get() < 0.99 || scaleY.get() < 0.99) {
        if (prefersReducedMotion) {
          x.set(targetBox.x);
          y.set(targetBox.y);
          scaleX.set(1);
          scaleY.set(1);
          opacity.set(1);
        } else {
          stopAnimations();
          startSpring([
            animate(x, targetBox.x, SPRING_CONFIG),
            animate(y, targetBox.y, SPRING_CONFIG),
            animate(scaleX, 1, SPRING_CONFIG),
            animate(scaleY, 1, SPRING_CONFIG),
            animate(opacity, 1, { duration: 0.16, ease: "easeOut" }),
          ]);
        }
      } else {
        if (Math.abs(x.get() - targetBox.x) > 0.5) x.set(targetBox.x);
        if (Math.abs(y.get() - targetBox.y) > 0.5) y.set(targetBox.y);
      }
    }
  }, [
    isPresent,
    opacity,
    prefersReducedMotion,
    safeToRemove,
    scaleX,
    scaleY,
    stopAnimations,
    viewport.vh,
    viewport.vw,
    win,
    x,
    y,
  ]);

  const handleResizePointerDown = useCallback(
    (dir: ResizeDirection, event: ReactPointerEvent<HTMLDivElement>) => {
      if (!win || win.maximized || win.fullscreen || win.minimized || event.button !== 0)
        return;

      event.stopPropagation();
      event.preventDefault();

      const el = windowRef.current;
      if (!el) return;

      if (!isFocused) {
        focusWindow(win.id);
      }

      if (resizeCleanupRef.current) {
        resizeCleanupRef.current();
      }

      stopAnimations();
      isResizingRef.current = true;

      const startMouseX = event.clientX;
      const startMouseY = event.clientY;
      const startX = x.get();
      const startY = y.get();
      const startW = el.offsetWidth;
      const startH = el.offsetHeight;

      const cursorInfo = RESIZE_HANDLES.find((h) => h.dir === dir);
      const prevBodyCursor = document.body.style.cursor;
      const prevUserSelect = document.body.style.userSelect;
      document.body.style.cursor = cursorInfo?.cursor ?? "default";
      document.body.style.userSelect = "none";

      const handleMove = (moveEvent: PointerEvent) => {
        const dx = moveEvent.clientX - startMouseX;
        const dy = moveEvent.clientY - startMouseY;

        const minW = Math.min(MIN_WINDOW_WIDTH, Math.max(280, window.innerWidth - 16));
        const minH = Math.min(
          MIN_WINDOW_HEIGHT,
          Math.max(220, window.innerHeight - MENU_BAR_HEIGHT - 16)
        );
        const maxRight = window.innerWidth;
        const maxBottom = window.innerHeight - MENU_BAR_HEIGHT;

        let nextX = startX;
        let nextY = startY;
        let nextW = startW;
        let nextH = startH;

        if (dir.includes("e")) {
          nextW = Math.max(minW, Math.min(maxRight - startX, startW + dx));
        } else if (dir.includes("w")) {
          const maxPossibleW = startX + startW;
          nextW = Math.max(minW, Math.min(maxPossibleW, startW - dx));
          nextX = startX + (startW - nextW);
        }

        if (dir.includes("s")) {
          nextH = Math.max(minH, Math.min(maxBottom - startY, startH + dy));
        } else if (dir.includes("n")) {
          const maxPossibleH = startY + startH;
          nextH = Math.max(minH, Math.min(maxPossibleH, startH - dy));
          nextY = startY + (startH - nextH);
        }

        const rx = Math.round(nextX);
        const ry = Math.round(nextY);
        const rw = Math.round(nextW);
        const rh = Math.round(nextH);

        x.set(rx);
        y.set(ry);
        el.style.width = `${rw}px`;
        el.style.height = `${rh}px`;
        sizeRef.current = { width: rw, height: rh };
      };

      const finishResize = () => {
        window.removeEventListener("pointermove", handleMove);
        window.removeEventListener("pointerup", finishResize);
        window.removeEventListener("pointercancel", finishResize);
        document.body.style.cursor = prevBodyCursor;
        document.body.style.userSelect = prevUserSelect;
        resizeCleanupRef.current = null;

        if (!isResizingRef.current) return;
        isResizingRef.current = false;

        updateWindowBounds(
          win.id,
          { x: Math.round(x.get()), y: Math.round(y.get()) },
          { ...sizeRef.current }
        );
      };

      resizeCleanupRef.current = finishResize;
      window.addEventListener("pointermove", handleMove);
      window.addEventListener("pointerup", finishResize);
      window.addEventListener("pointercancel", finishResize);
    },
    [focusWindow, isFocused, stopAnimations, updateWindowBounds, win, x, y]
  );

  if (!win) return null;

  const isExpanded = win.maximized || win.fullscreen;
  const boxWidth = isExpanded
    ? initialBox.width
    : Math.min(win.size.width, Math.max(280, viewport.vw - 16));
  const boxHeight = isExpanded
    ? initialBox.height
    : Math.min(win.size.height, Math.max(220, viewport.vh - MENU_BAR_HEIGHT - 16));

  const workspaceH = Math.max(120, viewport.vh - MENU_BAR_HEIGHT);
  const dragConstraints = {
    left: 0,
    right: Math.max(0, viewport.vw - boxWidth),
    top: 0,
    bottom: Math.max(0, workspaceH - Math.min(boxHeight, Math.max(120, workspaceH - 44))),
  };

  return (
    <motion.section
      ref={windowRef}
      data-os-window="true"
      role="dialog"
      aria-modal="false"
      aria-label={win.title}
      aria-hidden={win.minimized}
      drag={!isExpanded && !win.minimized}
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      dragElastic={0}
      dragConstraints={dragConstraints}
      onDragStart={() => {
        isDraggingRef.current = true;
        setIsDraggingWindow(true);
      }}
      onDragEnd={() => {
        isDraggingRef.current = false;
        setIsDraggingWindow(false);
        const clampedX = Math.max(0, Math.min(Math.round(x.get()), dragConstraints.right));
        const clampedY = Math.max(0, Math.min(Math.round(y.get()), dragConstraints.bottom));
        x.set(clampedX);
        y.set(clampedY);
        if (!win.maximized && !win.fullscreen) {
          updateWindowBounds(
            win.id,
            { x: clampedX, y: clampedY },
            { ...sizeRef.current }
          );
        }
      }}
      onPointerDownCapture={() => {
        if (!isFocused && !win.minimized) {
          focusWindow(win.id);
        }
      }}
      data-window-focused={isFocused}
      data-focused={isFocused ? "true" : "false"}
      style={{
        zIndex: win.fullscreen ? 90 : win.zIndex,
        x,
        y,
        scaleX,
        scaleY,
        opacity,
        transformOrigin: "0 0",
        borderRadius: win.fullscreen ? 0 : undefined,
      }}
      className={`os-window absolute top-0 left-0 flex flex-col will-change-transform overflow-hidden ${
        win.minimized ? "pointer-events-none" : "pointer-events-auto"
      }`}
    >
      {/* 52px macOS Unified Title / Toolbar */}
      <header
        role="toolbar"
        aria-label={`${win.title} controls`}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          const target = event.target as HTMLElement;
          if (target.closest("[data-window-control]")) return;
          if (!isFocused) focusWindow(win.id);
          if (!isExpanded) {
            dragControls.start(event);
          }
        }}
        onDoubleClick={(event) => {
          const target = event.target as HTMLElement;
          if (target.closest("[data-window-control]")) return;
          if (win.fullscreen) {
            toggleFullscreen(win.id);
          } else {
            toggleMaximize(win.id);
          }
        }}
        className={`os-titlebar relative shrink-0 flex items-center justify-between px-4 select-none ${
          isExpanded ? "cursor-default" : "cursor-grab active:cursor-grabbing"
        }`}
      >
        <div
          data-window-control="true"
          className="group/lights relative z-10 flex items-center gap-2"
        >
          <button
            type="button"
            data-window-control="true"
            onClick={(e) => {
              e.stopPropagation();
              closeWindow(win.id);
            }}
            aria-label={`Close ${win.title}`}
            className="os-traffic-btn os-traffic-close os-focus-ring"
          >
            <svg
              viewBox="0 0 8 8"
              className="w-2 h-2 opacity-0 group-hover/lights:opacity-100 group-focus-within/lights:opacity-100 transition-opacity"
              aria-hidden="true"
            >
              <path
                d="M1.75 1.75L6.25 6.25M6.25 1.75L1.75 6.25"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
            </svg>
          </button>

          <button
            type="button"
            data-window-control="true"
            onClick={(e) => {
              e.stopPropagation();
              minimizeWindow(win.id);
            }}
            aria-label={`Minimize ${win.title}`}
            className="os-traffic-btn os-traffic-min os-focus-ring"
          >
            <svg
              viewBox="0 0 8 8"
              className="w-2 h-2 opacity-0 group-hover/lights:opacity-100 group-focus-within/lights:opacity-100 transition-opacity"
              aria-hidden="true"
            >
              <path
                d="M1.5 4H6.5"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
            </svg>
          </button>

          <button
            type="button"
            data-window-control="true"
            onClick={(e) => {
              e.stopPropagation();
              if (!isFocused) focusWindow(win.id);
              if (e.altKey || win.fullscreen) {
                toggleFullscreen(win.id);
              } else {
                toggleMaximize(win.id);
              }
            }}
            title={
              win.fullscreen
                ? `Exit Full Screen (${win.title})`
                : `Maximize (Option-click for Full Screen)`
            }
            aria-label={
              win.fullscreen
                ? `Exit Full Screen ${win.title}`
                : win.maximized
                  ? `Restore ${win.title}`
                  : `Maximize ${win.title} (Option-click for Full Screen)`
            }
            className="os-traffic-btn os-traffic-max os-focus-ring"
          >
            <svg
              viewBox="0 0 8 8"
              className="w-2 h-2 opacity-0 group-hover/lights:opacity-100 group-focus-within/lights:opacity-100 transition-opacity"
              aria-hidden="true"
            >
              {win.maximized || win.fullscreen ? (
                <path
                  d="M2.2 5.8L5.8 2.2M2.2 3.2V5.8H4.8M5.8 4.8V2.2H3.2"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              ) : (
                <path
                  d="M2 2.2H4.5V4.7M6 5.8H3.5V3.3"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              )}
            </svg>
          </button>
        </div>

        {/* Centered Title (13px semibold) */}
        <div
          className={`pointer-events-none absolute inset-x-16 flex items-center justify-center gap-1.5 text-[13px] font-semibold truncate transition-colors ${
            isFocused ? "text-[var(--text)]" : "text-[var(--text-3)]"
          }`}
        >
          <AppIcon id={win.appId} size={14} className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{win.title}</span>
        </div>

        <div className="w-14 shrink-0" aria-hidden="true" />
      </header>

      {/* Window App Body */}
      <div className="os-scroll flex-1 min-h-0 overflow-auto bg-[var(--bg)]">
        <AppContent appId={win.appId} />
      </div>

      {/* 8-Edge & Corner Resize Handles */}
      {!isExpanded &&
        RESIZE_HANDLES.map(({ dir, className }) => (
          <div
            key={dir}
            aria-hidden="true"
            onPointerDown={(e) => handleResizePointerDown(dir, e)}
            className={`absolute z-20 touch-none ${className}`}
          />
        ))}
    </motion.section>
  );
}
