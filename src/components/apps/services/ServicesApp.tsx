"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import {
  Code2,
  Database,
  Globe,
  Layers,
  Palette,
  ShoppingBag,
  X,
  type LucideIcon,
} from "lucide-react";

import { useIsMobileOS } from "@/components/os/useDeviceTier";
import { useFocusTrap } from "@/components/os/useFocusTrap";
import {
  services,
  type ServiceIconName,
  type ServiceItem,
} from "@/data/services";
import { useOSStore } from "@/store/os-store";

const SERVICE_ICONS: Record<ServiceIconName, LucideIcon> = {
  layers: Layers,
  palette: Palette,
  database: Database,
  "shopping-bag": ShoppingBag,
  globe: Globe,
  code: Code2,
};

const SHORT_SERVICE_LABELS: Record<string, string> = {
  "full-stack": "Full Stack",
  frontend: "Frontend",
  backend: "Backend",
  shopify: "Shopify",
  bubble: "Bubble.io",
  "custom-software": "Custom Software",
};

export default function ServicesApp() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const isMobileOS = useIsMobileOS();
  const openContactWithSubject = useOSStore((s) => s.openContactWithSubject);
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  useFocusTrap(sheetRef, Boolean(selectedService));

  useEffect(() => {
    if (!selectedService) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setSelectedService(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedService]);

  const handleStartProject = (service: ServiceItem) => {
    setSelectedService(null);
    openContactWithSubject(`Project Inquiry: ${service.title}`);
  };

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden bg-[var(--bg)] text-[var(--text)]">
      {/* Header */}
      <div className="shrink-0 px-6 pt-5 pb-3 text-center border-b border-[var(--separator)]">
        <p className="text-[11px] font-semibold text-[var(--text-3)]">
          Services Launchpad
        </p>
        <h2 className="mt-1 text-[18px] font-semibold text-[var(--text)]">
          Engineering &amp; Development Services
        </h2>
        <p className="mt-1 text-[12px] text-[var(--text-2)]">
          Select any service tile to inspect deliverables and start a project
        </p>
      </div>

      {/* 6 Service Tiles */}
      <div className="os-scroll flex-1 min-h-0 overflow-y-auto px-4 py-4 sm:px-8 sm:py-5">
        <div
          className={`mx-auto max-w-2xl grid ${
            isMobileOS ? "grid-cols-1 gap-2.5" : "grid-cols-2 sm:grid-cols-3 gap-4"
          }`}
        >
          {services.map((service) => {
            const Icon = SERVICE_ICONS[service.icon];
            const shortTitle = SHORT_SERVICE_LABELS[service.id] ?? service.title;

            return (
              <button
                key={service.id}
                type="button"
                onClick={() => setSelectedService(service)}
                className={`os-card-interactive os-focus-ring group flex min-h-[44px] ${
                  isMobileOS
                    ? "flex-row items-center gap-3.5 p-3 text-left"
                    : "flex-col items-center p-4 text-center"
                }`}
              >
                <div
                  className={`flex shrink-0 items-center justify-center bg-[var(--fill)] transition-transform duration-150 group-active:scale-95 ${
                    isMobileOS ? "h-11 w-11 rounded-[8px]" : "h-14 w-14 rounded-[12px]"
                  }`}
                >
                  <Icon
                    size={isMobileOS ? 20 : 24}
                    className="text-[var(--text)]"
                    aria-hidden="true"
                  />
                </div>
                <div className="min-w-0">
                  <span
                    className={`${
                      isMobileOS ? "block" : "mt-3 block"
                    } text-[13px] font-semibold text-[var(--text)]`}
                  >
                    {isMobileOS ? service.title : shortTitle}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-[var(--text-2)] line-clamp-1">
                    {service.features[0]} · {service.features[1]}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Service Detail Sheet Overlay */}
      <AnimatePresence>
        {selectedService && (
          <motion.div
            key="service-sheet-backdrop"
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.14 }}
            onClick={() => setSelectedService(null)}
            className="absolute inset-0 z-20 flex items-center justify-center bg-black/55 p-4"
          >
            <motion.div
              ref={sheetRef}
              role="dialog"
              aria-modal="true"
              aria-label={selectedService.title}
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                prefersReducedMotion
                  ? undefined
                  : { opacity: 0, scale: 0.96, y: 6 }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 300, damping: 28 }
              }
              onClick={(e) => e.stopPropagation()}
              className="os-popover w-full max-w-md overflow-hidden rounded-[12px]"
            >
              {(() => {
                const ActiveIcon = SERVICE_ICONS[selectedService.icon];

                return (
                  <div className="p-5 sm:p-6 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-[var(--fill)]">
                          <ActiveIcon
                            size={20}
                            className="text-[var(--text)]"
                            aria-hidden="true"
                          />
                        </div>
                        <div>
                          <h3 className="text-[15px] font-semibold text-[var(--text)]">
                            {selectedService.title}
                          </h3>
                          <p className="text-[11px] text-[var(--text-2)]">
                            Scope &amp; Deliverables
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedService(null)}
                        aria-label="Close service details"
                        className="os-focus-ring rounded-[6px] p-1.5 text-[var(--text-2)] hover:bg-[var(--fill)] hover:text-[var(--text)] transition-colors"
                      >
                        <X size={15} aria-hidden="true" />
                      </button>
                    </div>

                    <p className="text-[13px] leading-relaxed text-[var(--text-2)]">
                      {selectedService.description}
                    </p>

                    <div className="os-card space-y-2 p-3.5">
                      <p className="text-[11px] font-semibold text-[var(--text-3)]">
                        What&apos;s included
                      </p>
                      <ul className="space-y-1.5">
                        {selectedService.features.map((feature) => (
                          <li
                            key={feature}
                            className="text-[13px] text-[var(--text)] pl-3 relative before:content-['•'] before:absolute before:left-0 before:text-[var(--text-3)]"
                          >
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setSelectedService(null)}
                        className="os-btn-secondary os-focus-ring px-3 py-1.5"
                      >
                        Close
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartProject(selectedService)}
                        className="os-btn-primary os-focus-ring px-3.5 py-1.5"
                      >
                        Start a project
                      </button>
                    </div>
                  </div>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
