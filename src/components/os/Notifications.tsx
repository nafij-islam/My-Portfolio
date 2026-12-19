"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import {
  Bell,
  FolderKanban,
  MessageSquarePlus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";

import { MacOSWidgetStack } from "@/components/os/DesktopWidgets";
import { useFocusTrap } from "@/components/os/useFocusTrap";
import { profile } from "@/data/profile";
import { useOSStore } from "@/store/os-store";

export function Notifications() {
  const toastVisible = useOSStore((s) => s.toastVisible);
  const setToastVisible = useOSStore((s) => s.setToastVisible);
  const notificationCenterOpen = useOSStore((s) => s.notificationCenterOpen);
  const setNotificationCenterOpen = useOSStore(
    (s) => s.setNotificationCenterOpen
  );
  const notifications = useOSStore((s) => s.notifications);
  const dismissNotification = useOSStore((s) => s.dismissNotification);
  const restoreDefaultNotifications = useOSStore(
    (s) => s.restoreDefaultNotifications
  );
  const openContactWithSubject = useOSStore((s) => s.openContactWithSubject);
  const openApp = useOSStore((s) => s.openApp);

  const prefersReducedMotion = Boolean(useReducedMotion());
  const [toastHovered, setToastHovered] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  useFocusTrap(panelRef, notificationCenterOpen);

  useEffect(() => {
    const timer = setTimeout(() => {
      const state = useOSStore.getState();
      if (!state.notificationCenterOpen) {
        setToastVisible(true);
      }
    }, 5000);
    return () => clearTimeout(timer);
  }, [setToastVisible]);

  // Auto-dismiss notification toast cleanly into Notification Center after 5.5s unless hovered
  useEffect(() => {
    if (!toastVisible || toastHovered || notificationCenterOpen) return;
    const hideTimer = setTimeout(() => {
      setToastVisible(false);
    }, 5500);
    return () => clearTimeout(hideTimer);
  }, [toastVisible, toastHovered, notificationCenterOpen, setToastVisible]);

  useEffect(() => {
    if (!notificationCenterOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setNotificationCenterOpen(false);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [notificationCenterOpen, setNotificationCenterOpen]);

  const handleReply = () => {
    setToastVisible(false);
    setNotificationCenterOpen(false);
    openContactWithSubject("Hi Nafij — Freelance Project Inquiry");
  };

  const todayFormatted = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  return (
    <>
      <AnimatePresence>
        {toastVisible && !notificationCenterOpen && (
          <motion.div
            key="freelance-toast"
            role="status"
            aria-live="polite"
            initial={
              prefersReducedMotion
                ? false
                : { opacity: 0, x: 24, scale: 0.96 }
            }
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? undefined
                : { opacity: 0, x: 24, scale: 0.96 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 300, damping: 28 }
            }
            onMouseEnter={() => setToastHovered(true)}
            onMouseLeave={() => setToastHovered(false)}
            className="os-popover fixed top-9 right-3 sm:right-4 z-[60] w-[min(340px,calc(100vw-1.5rem))] rounded-[10px] p-3.5"
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-2.5 min-w-0">
                <Image
                  src={profile.avatar128Url}
                  alt={profile.avatarAlt}
                  width={32}
                  height={32}
                  sizes="32px"
                  className="mt-0.5 h-8 w-8 shrink-0 rounded-full object-cover border border-[var(--separator)]"
                />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[var(--text)]">
                    {profile.name}
                  </p>
                  <p className="text-[12px] text-[var(--text-2)] mt-0.5">
                    Open to freelance work. Say hi
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setToastVisible(false)}
                aria-label="Dismiss notification"
                className="os-focus-ring rounded-[6px] p-1 text-[var(--text-2)] hover:bg-[var(--fill)] hover:text-[var(--text)] transition-colors"
              >
                <X size={13} aria-hidden="true" />
              </button>
            </div>

            <div className="mt-3 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setToastVisible(false)}
                className="os-btn-secondary os-focus-ring px-2.5 py-1 text-[12px]"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={handleReply}
                className="os-btn-primary os-focus-ring inline-flex items-center gap-1 px-3 py-1 text-[12px]"
              >
                <MessageSquarePlus size={12} aria-hidden="true" />
                Reply
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {notificationCenterOpen && (
          <>
            <motion.div
              key="nc-backdrop"
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={
                prefersReducedMotion ? { duration: 0 } : { duration: 0.12 }
              }
              onClick={() => setNotificationCenterOpen(false)}
              className="fixed inset-0 z-[54]"
            />

            <motion.aside
              ref={panelRef}
              key="nc-panel"
              role="dialog"
              aria-modal="true"
              aria-label="Notification Center"
              initial={
                prefersReducedMotion ? false : { opacity: 0, x: 28, scale: 0.98 }
              }
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={
                prefersReducedMotion
                  ? undefined
                  : { opacity: 0, x: 28, scale: 0.98 }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 300, damping: 30 }
              }
              className="os-window fixed top-9 right-2 sm:right-3 bottom-20 z-[55] flex w-[min(396px,calc(100vw-1rem))] flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-[var(--separator)] px-4 py-3">
                <div>
                  <p className="text-[13px] font-semibold text-[var(--text)] flex items-center gap-1.5">
                    <Bell size={13} className="text-[var(--text-2)]" aria-hidden="true" />
                    Notification Center
                  </p>
                  <p
                    suppressHydrationWarning
                    className="text-[11px] text-[var(--text-2)] mt-0.5"
                  >
                    {todayFormatted}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  {notifications.length === 0 ? (
                    <button
                      type="button"
                      onClick={restoreDefaultNotifications}
                      aria-label="Restore notifications"
                      className="os-focus-ring rounded-[6px] p-1.5 text-[var(--text-2)] hover:bg-[var(--fill)] hover:text-[var(--text)] transition-colors"
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        notifications.forEach((n) => dismissNotification(n.id))
                      }
                      aria-label="Clear all notifications"
                      className="os-focus-ring rounded-[6px] p-1.5 text-[var(--text-2)] hover:bg-[var(--fill)] hover:text-[var(--text)] transition-colors"
                    >
                      <Trash2 size={13} aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setNotificationCenterOpen(false)}
                    aria-label="Close Notification Center"
                    className="os-focus-ring rounded-[6px] p-1.5 text-[var(--text-2)] hover:bg-[var(--fill)] hover:text-[var(--text)] transition-colors"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="os-scroll flex-1 overflow-y-auto p-3.5 space-y-2.5">
                {notifications.length === 0 ? (
                  <div className="os-card flex h-40 flex-col items-center justify-center text-center p-4">
                    <p className="text-[13px] font-medium text-[var(--text)]">
                      No pending notifications
                    </p>
                    <p className="text-[12px] text-[var(--text-2)] mt-1">
                      You&apos;re all caught up.
                    </p>
                  </div>
                ) : (
                  notifications.map((item) => (
                    <div key={item.id} className="os-card p-3.5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[13px] font-semibold text-[var(--text)]">
                            {item.title}
                          </p>
                          <p className="text-[12px] text-[var(--text-2)] mt-0.5 leading-relaxed">
                            {item.body}
                          </p>
                        </div>
                        <span className="text-[11px] text-[var(--text-3)] shrink-0">
                          {item.timeLabel}
                        </span>
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => dismissNotification(item.id)}
                          className="os-btn-secondary os-focus-ring px-2.5 py-1 text-[12px]"
                        >
                          Dismiss
                        </button>
                        {item.actionType === "reply" ? (
                          <button
                            type="button"
                            onClick={handleReply}
                            className="os-btn-primary os-focus-ring px-2.5 py-1 text-[12px]"
                          >
                            Reply
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setNotificationCenterOpen(false);
                              openApp("photos");
                            }}
                            className="os-btn-secondary os-focus-ring inline-flex items-center gap-1 px-2.5 py-1 text-[12px]"
                          >
                            <FolderKanban size={12} aria-hidden="true" />
                            Projects
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}

                <div className="os-card p-3.5 space-y-1.5">
                  <p className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--text)]">
                    <span className="os-status-dot" aria-hidden="true" />
                    {profile.availabilityLabel}
                  </p>
                  <p className="text-[12px] text-[var(--text-2)]">
                    Location: {profile.location} · Reply time: under 24h
                  </p>
                </div>

                {/* Widgets Drawer for viewports narrower than 1280px */}
                <div className="xl:hidden pt-1 space-y-2">
                  <p className="os-sidebar-header px-0.5">Widgets</p>
                  <MacOSWidgetStack
                    variant="drawer"
                    onBeforeLaunch={() => setNotificationCenterOpen(false)}
                  />
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
