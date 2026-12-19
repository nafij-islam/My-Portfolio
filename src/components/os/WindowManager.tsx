"use client";

import { AnimatePresence } from "framer-motion";
import { useEffect } from "react";
import { useShallow } from "zustand/react/shallow";

import { Window } from "@/components/os/Window";
import { useOSStore } from "@/store/os-store";

export function WindowManager() {
  const windowIds = useOSStore(useShallow((state) => state.windows.map((w) => w.id)));
  const hasFullscreenWindow = useOSStore((state) =>
    state.windows.some((w) => w.fullscreen && !w.minimized)
  );
  const exitFullscreen = useOSStore((state) => state.exitFullscreen);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        const current = useOSStore.getState();
        if (current.windows.some((w) => w.fullscreen && !w.minimized)) {
          event.preventDefault();
          current.exitFullscreen();
          return;
        }
      }

      if (!(event.metaKey || event.ctrlKey)) return;

      const key = event.key.toLowerCase();
      if (key !== "w" && key !== "m") return;

      const state = useOSStore.getState();
      const { focusedWindowId, windows, closeWindow, minimizeWindow } = state;
      if (!focusedWindowId) return;

      const focused = windows.find((w) => w.id === focusedWindowId && !w.minimized);
      if (!focused) return;

      event.preventDefault();
      if (key === "w") {
        closeWindow(focused.id);
      } else if (key === "m") {
        minimizeWindow(focused.id);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!hasFullscreenWindow) return;
    // Brief grace delay so clicking "Enter Full Screen" / green button doesn't immediately exit
    let armed = false;
    const armTimer = setTimeout(() => {
      armed = true;
    }, 450);

    const handlePointerMove = (event: MouseEvent) => {
      if (!armed) return;
      if (event.clientY <= 3) {
        exitFullscreen();
      }
    };

    window.addEventListener("mousemove", handlePointerMove);
    return () => {
      clearTimeout(armTimer);
      window.removeEventListener("mousemove", handlePointerMove);
    };
  }, [hasFullscreenWindow, exitFullscreen]);

  return (
    <section
      aria-label="Application Windows"
      className={`fixed top-[28px] left-0 right-0 bottom-0 pointer-events-none ${
        hasFullscreenWindow ? "z-50 overflow-visible" : "z-20 overflow-hidden"
      }`}
    >
      <AnimatePresence>
        {windowIds.map((id) => (
          <Window key={id} windowId={id} />
        ))}
      </AnimatePresence>
    </section>
  );
}
