"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AudioLines,
  Briefcase,
  Code2,
  CornerDownLeft,
  FolderKanban,
  Image as ImageIcon,
  LayoutList,
  Mail,
  Search,
  Wrench,
} from "lucide-react";

import { AppIcon } from "@/components/os/AppIcons";
import { getFileIconPath } from "@/components/os/app-registry";
import { APP_TITLES } from "@/components/os/os-config";
import { useFocusTrap } from "@/components/os/useFocusTrap";
import { profile } from "@/data/profile";
import { projects } from "@/data/projects";
import { services } from "@/data/services";
import { skillCategories } from "@/data/skills";
import { useOSStore, type OSAppId } from "@/store/os-store";

interface SpotlightResult {
  id: string;
  group: "Quick Actions" | "Apps" | "Projects" | "Skills" | "Services";
  title: string;
  subtitle: string;
  keywords: string;
  appId?: OSAppId;
  actionKind:
    | "openApp"
    | "photosLibrary"
    | "skills"
    | "hire"
    | "resume"
    | "email"
    | "ai"
    | "classic";
}

const APP_SEARCH_ORDER: OSAppId[] = [
  "finder",
  "launchpad",
  "notes",
  "messages",
  "mail",
  "photos",
  "spotify",
  "calendar",
  "weather",
  "clock",
  "preview",
  "terminal",
  "settings",
  "linkedin",
  "resume",
  "guide",
  "trash",
];

export function SpotlightModal() {
  const spotlightOpen = useOSStore((s) => s.spotlightOpen);
  const classicView = useOSStore((s) => s.classicView);
  const setSpotlightOpen = useOSStore((s) => s.setSpotlightOpen);
  const setClassicView = useOSStore((s) => s.setClassicView);
  const openApp = useOSStore((s) => s.openApp);
  const openPhotosSection = useOSStore((s) => s.openPhotosSection);
  const openSettingsTab = useOSStore((s) => s.openSettingsTab);
  const openContactWithSubject = useOSStore((s) => s.openContactWithSubject);

  const prefersReducedMotion = Boolean(useReducedMotion());
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, spotlightOpen);

  // Global Cmd/Ctrl + K and Escape handler
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        const current = useOSStore.getState().spotlightOpen;
        setSpotlightOpen(!current);
        return;
      }

      if (event.key === "Escape" && useOSStore.getState().spotlightOpen) {
        event.preventDefault();
        setSpotlightOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [setSpotlightOpen]);

  // Reset search & focus input on open
  useEffect(() => {
    if (!spotlightOpen) return;
    setQuery("");
    setActiveIndex(0);
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [spotlightOpen]);

  const allItems = useMemo<SpotlightResult[]>(() => {
    const quickActions: SpotlightResult[] = [
      {
        id: "qa-hire",
        group: "Quick Actions",
        title: "Hire Me",
        subtitle: "Open Mail compose with freelance inquiry",
        keywords: "hire freelance project inquiry book contact",
        actionKind: "hire",
      },
      {
        id: "qa-resume",
        group: "Quick Actions",
        title: "Resume.pdf",
        subtitle: `${profile.resumeFilename} — Open PDF Viewer inside OS`,
        keywords: "resume.pdf resume cv pdf viewer curriculum vitae",
        appId: "resume",
        actionKind: "resume",
      },
      {
        id: "qa-email",
        group: "Quick Actions",
        title: "Email Me",
        subtitle: `Compose message to ${profile.email}`,
        keywords: `email mail direct compose ${profile.email}`,
        appId: "mail",
        actionKind: "email",
      },
      {
        id: "qa-ai",
        group: "Quick Actions",
        title: "Ask AI Assistant",
        subtitle: "Open voice & text portfolio assistant",
        keywords: "ai voice chat siri assistant ask question",
        actionKind: "ai",
      },
      {
        id: "qa-gallery",
        group: "Quick Actions",
        title: "Photos & Gallery",
        subtitle: "Browse 19 photos & pictures in Photos Library",
        keywords: "photo photos gallery pictures library images album",
        appId: "photos",
        actionKind: "photosLibrary",
      },
      {
        id: "qa-classic",
        group: "Quick Actions",
        title: classicView ? "Switch to macOS Desktop View" : "Classic Portfolio View",
        subtitle: "Recruiter-friendly standard scrollable layout",
        keywords: "classic view standard simple recruiter portfolio toggle layout",
        actionKind: "classic",
      },
    ];

    const EXTRA_KEYWORDS: Partial<Record<OSAppId, string>> = {
      calendar: "schedule availability booking book a call timezone",
      weather: "dhaka forecast temperature humidity wind rain met norway",
      clock: "world clock time timezone dhaka overlap call",
    };

    const appItems: SpotlightResult[] = APP_SEARCH_ORDER.map((id) => ({
      id: `app-${id}`,
      group: "Apps",
      title: APP_TITLES[id],
      subtitle: "Application",
      keywords: `${id} ${APP_TITLES[id]} ${EXTRA_KEYWORDS[id] ?? ""} app window`,
      appId: id,
      actionKind: "openApp",
    }));

    const projectItems: SpotlightResult[] = projects.map((p) => ({
      id: `proj-${p.id}`,
      group: "Projects",
      title: p.title,
      subtitle: `${p.category} — ${p.result}`,
      keywords: `${p.title} ${p.subtitle} ${p.category} ${p.tags.join(" ")}`,
      appId: "photos",
      actionKind: "openApp",
    }));

    const skillItems: SpotlightResult[] = skillCategories.flatMap((cat) =>
      cat.skills.map((skill) => ({
        id: `skill-${cat.id}-${skill.name}`,
        group: "Skills",
        title: skill.name,
        subtitle: `${cat.name} · ${skill.level}%`,
        keywords: `${skill.name} ${cat.name} ${skill.tags.join(" ")}`,
        appId: "settings",
        actionKind: "skills",
      }))
    );

    const serviceItems: SpotlightResult[] = services.map((service) => ({
      id: `service-${service.id}`,
      group: "Services",
      title: service.title,
      subtitle: service.features.join(" · "),
      keywords: `${service.title} ${service.description} ${service.features.join(" ")}`,
      appId: "launchpad",
      actionKind: "openApp",
    }));

    return [
      ...quickActions,
      ...appItems,
      ...projectItems,
      ...skillItems,
      ...serviceItems,
    ];
  }, [classicView]);

  const filteredResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return allItems.filter(
        (item) =>
          item.group === "Quick Actions" ||
          (item.group === "Apps" &&
            ["finder", "launchpad", "notes", "messages", "photos", "settings"].includes(
              item.appId ?? ""
            ))
      );
    }

    return allItems
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.keywords.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q)
      )
      .slice(0, 18);
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!spotlightOpen || !listRef.current) return;
    const activeButton = listRef.current.querySelector<HTMLElement>(
      `[data-spotlight-index="${activeIndex}"]`
    );
    activeButton?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, spotlightOpen]);

  const executeResult = (item: SpotlightResult) => {
    setSpotlightOpen(false);
    switch (item.actionKind) {
      case "hire":
        openContactWithSubject("Project Inquiry — Let's Work Together");
        return;
      case "resume":
        openApp("resume");
        return;
      case "email":
        openContactWithSubject("Hi Nafij — Project Inquiry");
        return;
      case "ai":
        openApp("messages");
        return;
      case "skills":
        openSettingsTab("skills");
        return;
      case "photosLibrary":
        openPhotosSection("library");
        return;
      case "classic":
        setClassicView(!classicView);
        return;
      case "openApp":
        if (item.appId) openApp(item.appId);
        return;
    }
  };

  const renderResultIcon = (item: SpotlightResult) => {
    if (item.actionKind === "resume" || item.appId === "resume") {
      return (
        <Image
          src={getFileIconPath("file-pdf", 128)}
          alt=""
          width={22}
          height={22}
          sizes="22px"
          draggable={false}
          className="h-5 w-5 shrink-0 object-contain select-none"
        />
      );
    }
    if (item.appId && item.group === "Apps") {
      return <AppIcon id={item.appId} size={24} className="h-6 w-6 shrink-0" />;
    }
    if (item.actionKind === "photosLibrary") {
      return <ImageIcon size={15} className="text-[var(--accent)]" aria-hidden="true" />;
    }
    if (item.actionKind === "hire") {
      return <Briefcase size={15} className="text-[var(--accent)]" aria-hidden="true" />;
    }
    if (item.actionKind === "email") {
      return <Mail size={15} className="text-[var(--accent)]" aria-hidden="true" />;
    }
    if (item.actionKind === "ai") {
      return <AudioLines size={15} className="text-[var(--accent)]" aria-hidden="true" />;
    }
    if (item.actionKind === "classic") {
      return <LayoutList size={15} className="text-[var(--accent)]" aria-hidden="true" />;
    }
    if (item.group === "Projects") {
      return <FolderKanban size={15} className="text-[var(--text-2)]" aria-hidden="true" />;
    }
    if (item.group === "Skills") {
      return <Code2 size={15} className="text-[var(--text-2)]" aria-hidden="true" />;
    }
    return <Wrench size={15} className="text-[var(--text-2)]" aria-hidden="true" />;
  };

  return (
    <AnimatePresence>
      {spotlightOpen && (
        <motion.div
          key="spotlight-backdrop"
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.14 }}
          onClick={() => setSpotlightOpen(false)}
          className="fixed inset-0 z-[70] flex items-start justify-center bg-black/45 px-4 pt-16 sm:pt-24"
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Spotlight Search"
            initial={
              prefersReducedMotion
                ? false
                : { opacity: 0, scale: 0.96, y: -8 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? undefined
                : { opacity: 0, scale: 0.96, y: -8 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 320, damping: 28 }
            }
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                if (filteredResults.length > 0) {
                  setActiveIndex((prev) => (prev + 1) % filteredResults.length);
                }
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                if (filteredResults.length > 0) {
                  setActiveIndex(
                    (prev) =>
                      (prev - 1 + filteredResults.length) % filteredResults.length
                  );
                }
              } else if (e.key === "Enter") {
                e.preventDefault();
                const picked = filteredResults[activeIndex];
                if (picked) executeResult(picked);
              } else if (e.key === "Escape") {
                e.preventDefault();
                setSpotlightOpen(false);
              }
            }}
            className="os-popover w-full max-w-xl overflow-hidden rounded-[12px]"
          >
            {/* Search Input Row */}
            <div className="flex items-center gap-3 border-b border-[var(--separator)] px-4 py-3">
              <Search
                size={18}
                className="text-[var(--text-2)]"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Spotlight Search"
                aria-label="Spotlight search query"
                aria-activedescendant={
                  filteredResults[activeIndex]
                    ? `spotlight-opt-${filteredResults[activeIndex].id}`
                    : undefined
                }
                className="flex-1 bg-transparent text-[15px] text-[var(--text)] placeholder:text-[var(--text-3)] focus:outline-none"
              />
              <kbd className="os-tag hidden sm:inline-flex font-sans">
                ESC
              </kbd>
            </div>

            {/* Results List */}
            <div
              ref={listRef}
              role="listbox"
              aria-label="Spotlight results"
              className="os-scroll max-h-[min(380px,55vh)] overflow-y-auto p-2"
            >
              {filteredResults.length === 0 ? (
                <p className="py-10 text-center text-[13px] text-[var(--text-2)]">
                  No matches for &ldquo;{query}&rdquo;
                </p>
              ) : (
                filteredResults.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  const showGroupHeader =
                    idx === 0 || filteredResults[idx - 1]?.group !== item.group;

                  return (
                    <div key={item.id}>
                      {showGroupHeader && (
                        <p className="px-2.5 pb-1 pt-2 text-[11px] font-semibold text-[var(--text-3)]">
                          {item.group}
                        </p>
                      )}
                      <button
                        id={`spotlight-opt-${item.id}`}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        data-spotlight-index={idx}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => executeResult(item)}
                        className={`flex w-full items-center justify-between gap-3 rounded-[6px] px-2.5 py-1.5 text-left transition-colors ${
                          isActive
                            ? "bg-[var(--accent)] text-primary-foreground"
                            : "text-[var(--text)] hover:bg-[var(--fill)]"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[var(--fill)]">
                            {renderResultIcon(item)}
                          </span>
                          <div className="min-w-0">
                            <p
                              className={`text-[13px] font-medium truncate ${
                                isActive ? "text-primary-foreground" : "text-[var(--text)]"
                              }`}
                            >
                              {item.title}
                            </p>
                            <p
                              className={`text-[11px] truncate ${
                                isActive ? "text-primary-foreground/85" : "text-[var(--text-2)]"
                              }`}
                            >
                              {item.subtitle}
                            </p>
                          </div>
                        </div>

                        {isActive && (
                          <CornerDownLeft
                            size={14}
                            className="shrink-0 text-primary-foreground"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Hints */}
            <div className="flex items-center justify-between border-t border-[var(--separator)] px-4 py-2 text-[11px] text-[var(--text-2)]">
              <span>↑↓ Navigate · ↵ Open · Esc Close</span>
              <span>{filteredResults.length} results</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
