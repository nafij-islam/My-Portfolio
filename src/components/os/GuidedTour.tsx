"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  FileText,
  X,
} from "lucide-react";

import { profile } from "@/data/profile";
import { useOSStore, type OSAppId } from "@/store/os-store";

interface TourStepConfig {
  title: string;
  appId: OSAppId;
  summary: string;
  highlightNote: string;
}

const TOUR_STEPS: TourStepConfig[] = [
  {
    title: "Proof in numbers",
    appId: "notes",
    summary:
      "Opened About Nafij — review 50+ completed projects, 40+ clients, NSDA Level 3 certification, and full-stack experience.",
    highlightNote: "About Notes Window",
  },
  {
    title: "Featured work",
    appId: "photos",
    summary:
      "Opened Projects Gallery — explore Move Store, The Ball Hall, Timeless Media Box, Try Nurova, and click any card for case studies.",
    highlightNote: "Projects Showcase",
  },
  {
    title: "Testimonials",
    appId: "preview",
    summary:
      "Opened Client Quick View — read verified 5-star reviews from Sarah Johnson, Michael Chen, and Emily Davis plus key metrics.",
    highlightNote: "Client Quick View",
  },
  {
    title: "Resume & contact",
    appId: "mail",
    summary:
      "Opened Mail Compose — send a project inquiry directly, connect via WhatsApp, or grab my resume PDF below.",
    highlightNote: "Hire & Download CV",
  },
];

export function GuidedTour() {
  const tourOpen = useOSStore((s) => s.tourOpen);
  const tourStep = useOSStore((s) => s.tourStep);
  const startTour = useOSStore((s) => s.startTour);
  const setTourStep = useOSStore((s) => s.setTourStep);
  const closeTour = useOSStore((s) => s.closeTour);
  const openApp = useOSStore((s) => s.openApp);

  const prefersReducedMotion = Boolean(useReducedMotion());

  useEffect(() => {
    if (!tourOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeTour();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [closeTour, tourOpen]);

  const currentStep = TOUR_STEPS[tourStep] ?? TOUR_STEPS[0];
  const isFirst = tourStep === 0;
  const isLast = tourStep === TOUR_STEPS.length - 1;

  return (
    <>
      {!tourOpen && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            startTour();
          }}
          aria-label="Start 4-step portfolio guided tour"
          className="os-popover os-focus-ring fixed bottom-[72px] sm:bottom-5 left-3 sm:left-5 z-30 inline-flex items-center gap-2 px-3 py-1.5 text-[13px] font-medium text-[var(--text)] hover:bg-[var(--fill-hover)] transition-colors"
        >
          <Compass size={14} className="text-[var(--text-2)]" aria-hidden="true" />
          <span>Guide</span>
        </button>
      )}

      <AnimatePresence>
        {tourOpen && (
          <motion.aside
            key="guided-tour-hud"
            role="dialog"
            aria-modal="false"
            aria-label={`Guided Tour Step ${tourStep + 1} of ${TOUR_STEPS.length}`}
            initial={
              prefersReducedMotion
                ? false
                : { opacity: 0, y: 18, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? undefined
                : { opacity: 0, y: 18, scale: 0.96 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 300, damping: 28 }
            }
            onClick={(e) => e.stopPropagation()}
            className="os-popover fixed bottom-[72px] sm:bottom-5 left-3 sm:left-5 z-[60] w-[min(350px,calc(100vw-1.5rem))] rounded-[12px] p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-[var(--text-3)]">
                  Step {tourStep + 1} of {TOUR_STEPS.length} · {currentStep.highlightNote}
                </p>
                <h3 className="mt-1 text-[15px] font-semibold text-[var(--text)]">
                  {currentStep.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={closeTour}
                aria-label="Exit guided tour"
                className="os-focus-ring rounded-[6px] p-1 text-[var(--text-2)] hover:bg-[var(--fill)] hover:text-[var(--text)] transition-colors"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>

            <p className="text-[13px] leading-relaxed text-[var(--text-2)]">
              {currentStep.summary}
            </p>

            {isLast && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openApp("resume")}
                  className="os-btn-secondary os-focus-ring inline-flex flex-1 items-center justify-center gap-1.5 px-3 py-1.5"
                >
                  <FileText size={13} aria-hidden="true" />
                  View Resume
                </button>
                <a
                  href={profile.resumeUrl}
                  download={profile.resumeFilename}
                  className="os-btn-secondary os-focus-ring inline-flex flex-1 items-center justify-center gap-1.5 px-3 py-1.5"
                >
                  <Download size={13} aria-hidden="true" />
                  Download PDF
                </a>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {TOUR_STEPS.map((stepItem, idx) => (
                  <button
                    key={stepItem.title}
                    type="button"
                    tabIndex={-1}
                    onClick={() => setTourStep(idx)}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === tourStep
                        ? "w-5 bg-[var(--accent)]"
                        : "w-1.5 bg-[var(--fill-hover)]"
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                {!isFirst && (
                  <button
                    type="button"
                    onClick={() => setTourStep(tourStep - 1)}
                    className="os-btn-secondary os-focus-ring inline-flex items-center gap-1 px-2.5 py-1"
                  >
                    <ChevronLeft size={13} aria-hidden="true" />
                    Back
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (isLast) {
                      closeTour();
                    } else {
                      setTourStep(tourStep + 1);
                    }
                  }}
                  className="os-btn-primary os-focus-ring inline-flex items-center gap-1 px-3 py-1"
                >
                  {isLast ? "Finish" : "Next"}
                  {!isLast && <ChevronRight size={13} aria-hidden="true" />}
                </button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
