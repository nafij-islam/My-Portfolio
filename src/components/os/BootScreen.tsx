"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type TouchEvent as ReactTouchEvent,
} from "react";
import { profile } from "@/data/profile";

const BOOT_SESSION_KEY = "nafij-os-booted-v1";

/**
 * Quick (< 1.2s), skippable macOS-style startup screen shown once per browser session.
 * Supports tap, keyboard, and mobile swipe-up unlock.
 */
export function BootScreen() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [visible, setVisible] = useState(false);
  const touchStartYRef = useRef<number | null>(null);

  const dismiss = useCallback(() => {
    try {
      window.sessionStorage.setItem(BOOT_SESSION_KEY, "1");
    } catch {
      // Ignore private browsing sessionStorage restrictions
    }
    setVisible(false);
  }, []);

  const handleTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (touch) {
      touchStartYRef.current = touch.clientY;
    }
  };

  const handleTouchEnd = (e: ReactTouchEvent<HTMLDivElement>) => {
    const startY = touchStartYRef.current;
    touchStartYRef.current = null;
    if (startY === null) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    if (startY - touch.clientY > 36) {
      dismiss();
    }
  };

  useLayoutEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("open")) {
        window.sessionStorage.setItem(BOOT_SESSION_KEY, "1");
        return;
      }
      if (window.sessionStorage.getItem(BOOT_SESSION_KEY) === "1") {
        return;
      }
    } catch {
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      try {
        window.sessionStorage.setItem(BOOT_SESSION_KEY, "1");
      } catch {
        // Ignore
      }
      return;
    }

    setVisible(true);
  }, []);

  useEffect(() => {
    if (!visible) return;

    const timer = setTimeout(() => {
      dismiss();
    }, 700);

    const handleKey = () => dismiss();
    window.addEventListener("keydown", handleKey);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", handleKey);
    };
  }, [dismiss, visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="os-boot-screen"
          role="dialog"
          aria-label="Nafij OS starting up"
          onClick={dismiss}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          initial={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className="os-boot-backdrop fixed inset-0 z-[100] flex flex-col items-center justify-center cursor-pointer select-none"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="flex flex-col items-center gap-4"
          >
            <div className="relative h-16 w-16 overflow-hidden rounded-full border border-white/20">
              <Image
                src={profile.avatar128Url}
                alt={profile.avatarAlt}
                width={64}
                height={64}
                priority
                sizes="64px"
                className="h-full w-full object-cover"
              />
            </div>

            <p className="text-[13px] font-semibold text-white/90">
              {profile.name}
            </p>

            <div className="h-1 w-40 overflow-hidden rounded-full bg-white/15">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
                style={{ originX: 0, width: "100%" }}
                className="h-full rounded-full bg-white/90"
              />
            </div>

            <p className="text-[11px] font-semibold text-white/55">Nafij OS</p>
          </motion.div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              dismiss();
            }}
            className="os-btn-secondary os-focus-ring absolute bottom-8 px-3 py-1 text-[12px]"
          >
            Click or press any key to skip
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
