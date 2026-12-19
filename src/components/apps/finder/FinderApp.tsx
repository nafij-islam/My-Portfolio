"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Award,
  Clock,
  Download,
  FileText,
  Folder,
  FolderGit2,
  HardDrive,
  Image as ImageIcon,
  LayoutGrid,
  List as ListIcon,
  Mail,
  Monitor,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

import { getFileIconPath } from "@/components/os/app-registry";
import { usePublicAboutData } from "@/components/os/OSDataContext";
import { useIsMobileOS } from "@/components/os/useDeviceTier";
import { profile } from "@/data/profile";
import { projects } from "@/data/projects";
import { useOSStore } from "@/store/os-store";

type FinderLocationId =
  | "recents"
  | "desktop"
  | "documents"
  | "projects"
  | "downloads"
  | "pictures"
  | "case-studies"
  | "certificates";

type FinderViewMode = "grid" | "list";
type FinderEntryKind =
  | "pdf"
  | "downloads"
  | "folder"
  | "certificate"
  | "note"
  | "mail"
  | "project"
  | "image";

interface FinderEntry {
  id: string;
  name: string;
  kind: FinderEntryKind;
  meta: string;
  detail: string;
  sizeLabel: string;
  imageUrl?: string;
  onOpen: () => void;
}

const SIDEBAR_LOCATIONS: ReadonlyArray<{
  id: "recents" | "desktop" | "documents" | "projects" | "downloads" | "pictures";
  label: string;
  icon: typeof Clock;
}> = [
  { id: "recents", label: "Recents", icon: Clock },
  { id: "desktop", label: "Desktop", icon: Monitor },
  { id: "documents", label: "Documents", icon: FileText },
  { id: "projects", label: "Projects", icon: FolderGit2 },
  { id: "downloads", label: "Downloads", icon: Download },
  { id: "pictures", label: "Pictures", icon: ImageIcon },
];

const LOCATION_LABELS: Record<FinderLocationId, string> = {
  recents: "Recents",
  desktop: "Desktop",
  documents: "Documents",
  projects: "Projects",
  downloads: "Downloads",
  pictures: "Pictures",
  "case-studies": "Case Studies",
  certificates: "Certificates",
};

function triggerResumeDownload() {
  if (typeof document === "undefined") return;
  const link = document.createElement("a");
  link.href = profile.resumeUrl;
  link.download = profile.resumeFilename;
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function renderEntryIcon(entry: FinderEntry, size: number, selected = false) {
  const cls = selected ? "text-current" : "text-[var(--text-2)]";
  switch (entry.kind) {
    case "folder":
      return <Folder size={size} className={cls} aria-hidden="true" />;
    case "pdf":
      return (
        <Image
          src={getFileIconPath("file-pdf", 128)}
          alt=""
          width={size}
          height={size}
          sizes={`${size}px`}
          draggable={false}
          className="object-contain select-none"
        />
      );
    case "downloads":
      return (
        <Image
          src={getFileIconPath("folder-downloads", 128)}
          alt=""
          width={size}
          height={size}
          sizes={`${size}px`}
          draggable={false}
          className="object-contain select-none"
        />
      );
    case "certificate":
      return <Award size={size} className={cls} aria-hidden="true" />;
    case "note":
      return <FileText size={size} className={cls} aria-hidden="true" />;
    case "mail":
      return <Mail size={size} className={cls} aria-hidden="true" />;
    case "project":
      return <FolderGit2 size={size} className={cls} aria-hidden="true" />;
    case "image":
      return <ImageIcon size={size} className={cls} aria-hidden="true" />;
  }
}

export default function FinderApp() {
  const aboutData = usePublicAboutData();
  const openApp = useOSStore((s) => s.openApp);
  const openPhotosSection = useOSStore((s) => s.openPhotosSection);
  const finderLocationDraft = useOSStore((s) => s.finderLocationDraft);
  const clearFinderLocationDraft = useOSStore(
    (s) => s.clearFinderLocationDraft
  );
  const isMobileOS = useIsMobileOS();

  const [location, setLocation] = useState<FinderLocationId>(
    finderLocationDraft ?? "recents"
  );
  const [viewMode, setViewMode] = useState<FinderViewMode>("grid");
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isCompactWindow, setIsCompactWindow] = useState(false);

  useEffect(() => {
    if (!finderLocationDraft) return;
    setLocation(finderLocationDraft);
    setSelectedEntryId(null);
    clearFinderLocationDraft();
  }, [clearFinderLocationDraft, finderLocationDraft]);

  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 720;
      setIsCompactWindow(width < 560);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const entriesByLocation = useMemo<Record<FinderLocationId, FinderEntry[]>>(() => {
    const resumeEntry: FinderEntry = {
      id: "resume-pdf",
      name: "Resume.pdf",
      kind: "pdf",
      meta: "PDF Document",
      detail: `${profile.resumeFilename} — Opens in PDF Viewer or press Space for Quick Look.`,
      sizeLabel: "119 KB",
      onOpen: () => openApp("resume"),
    };

    const caseStudiesFolder: FinderEntry = {
      id: "case-studies-folder",
      name: "Case Studies",
      kind: "folder",
      meta: `Folder · ${projects.length} items`,
      detail: "Client and flagship case studies across Shopify, Bubble.io, and Full-Stack Web.",
      sizeLabel: `${projects.length} items`,
      onOpen: () => {
        setLocation("case-studies");
        setSelectedEntryId(null);
      },
    };

    const downloadsFolderEntry: FinderEntry = {
      id: "downloads-folder",
      name: "Downloads",
      kind: "downloads",
      meta: "Folder · Contains Resume.pdf",
      detail: "Downloaded resume PDF and official brand assets.",
      sizeLabel: "3 items",
      onOpen: () => {
        setLocation("downloads");
        setSelectedEntryId(null);
      },
    };

    const certificatesFolder: FinderEntry = {
      id: "certificates-folder",
      name: "Certificates",
      kind: "folder",
      meta: `Folder · ${aboutData.education.length} items`,
      detail: "Verified academic credentials, NSDA Level 3 certification, and internship records.",
      sizeLabel: `${aboutData.education.length} items`,
      onOpen: () => {
        setLocation("certificates");
        setSelectedEntryId(null);
      },
    };

    const aboutNoteEntry: FinderEntry = {
      id: "about-note",
      name: "About Nafij.note",
      kind: "note",
      meta: "Notes Document",
      detail: "Interactive bio, skills summary, workflow, experience, and education.",
      sizeLabel: "12 KB",
      onOpen: () => openApp("notes"),
    };

    const hireMeEntry: FinderEntry = {
      id: "hire-me-mail",
      name: "Hire Me.eml",
      kind: "mail",
      meta: "Mail Inquiry",
      detail: `Direct email and WhatsApp inquiry options (${profile.email}).`,
      sizeLabel: "4 KB",
      onOpen: () => openApp("mail"),
    };

    const portraitEntry: FinderEntry = {
      id: "portrait-png",
      name: "Nafij-Portrait.webp",
      kind: "image",
      meta: "WebP Portrait",
      detail: "Official developer portrait used across nafij.com.",
      sizeLabel: "233 KB",
      imageUrl: profile.avatarUrl,
      onOpen: () => openApp("notes"),
    };

    const certificateEntries: FinderEntry[] = aboutData.education.map((edu, index) => ({
      id: `cert-${index}`,
      name: `${edu.program}.cert`,
      kind: "certificate",
      meta: `${edu.institute}${edu.period ? ` · ${edu.period}` : ""}`,
      detail: edu.details || `${edu.status} credential at ${edu.institute}`,
      sizeLabel: edu.status,
      onOpen: () => openApp("notes"),
    }));

    const projectEntries: FinderEntry[] = projects.map((project) => ({
      id: `proj-${project.id}`,
      name: `${project.title}.case`,
      kind: "project",
      meta: project.category,
      detail: project.result || project.description,
      sizeLabel: project.featured ? "Flagship" : project.category,
      imageUrl: project.image,
      onOpen: () => openApp("photos"),
    }));

    return {
      recents: [
        resumeEntry,
        caseStudiesFolder,
        certificatesFolder,
        aboutNoteEntry,
        hireMeEntry,
      ],
      desktop: [resumeEntry, downloadsFolderEntry, hireMeEntry, caseStudiesFolder],
      documents: [resumeEntry, certificatesFolder, aboutNoteEntry],
      projects: [caseStudiesFolder, ...projectEntries.slice(0, 6)],
      downloads: [resumeEntry, portraitEntry, ...certificateEntries.slice(0, 1)],
      pictures: [],
      "case-studies": projectEntries,
      certificates: certificateEntries,
    };
  }, [aboutData.education, openApp]);

  const currentEntries = entriesByLocation[location];
  const selectedEntry =
    currentEntries.find((entry) => entry.id === selectedEntryId) ?? null;

  const isNestedFolder = location === "case-studies" || location === "certificates";

  const handleSelectSidebar = (
    loc: "recents" | "desktop" | "documents" | "projects" | "downloads" | "pictures"
  ) => {
    if (loc === "pictures") {
      openPhotosSection("library");
      return;
    }
    setLocation(loc);
    setSelectedEntryId(null);
    if (isCompactWindow) setSidebarOpen(false);
  };

  return (
    <div ref={rootRef} className="flex h-full min-h-0 flex-col bg-[var(--bg)] text-[var(--text)]">
      {/* Finder Toolbar */}
      <div
        role="toolbar"
        aria-label="Finder toolbar"
        className="os-sidebar flex h-11 shrink-0 items-center justify-between gap-2 border-r-0 border-b border-[var(--separator)] px-3"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          {!isMobileOS && (
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label={sidebarOpen ? "Hide Finder sidebar" : "Show Finder sidebar"}
              aria-expanded={sidebarOpen}
              className="os-focus-ring inline-flex items-center justify-center rounded-[6px] p-1.5 text-[var(--text-2)] hover:bg-[var(--fill)] hover:text-[var(--text)] transition-colors"
            >
              {sidebarOpen ? (
                <PanelLeftClose size={14} aria-hidden="true" />
              ) : (
                <PanelLeftOpen size={14} aria-hidden="true" />
              )}
            </button>
          )}

          {isNestedFolder && (
            <button
              type="button"
              onClick={() => {
                setLocation(location === "case-studies" ? "projects" : "documents");
                setSelectedEntryId(null);
              }}
              aria-label="Go back to parent folder"
              className="os-focus-ring inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-[12px] text-[var(--text-2)] hover:bg-[var(--fill)] hover:text-[var(--text)] transition-colors"
            >
              <ArrowLeft size={13} aria-hidden="true" />
              Back
            </button>
          )}

          <div className="flex items-center gap-1.5 text-[13px] text-[var(--text)] truncate pl-1">
            <HardDrive
              size={13}
              className="shrink-0 text-[var(--text-2)]"
              aria-hidden="true"
            />
            <span className="font-semibold truncate">{LOCATION_LABELS[location]}</span>
          </div>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          {location === "case-studies" && (
            <button
              type="button"
              onClick={() => openApp("photos")}
              className="os-btn-secondary os-focus-ring hidden sm:inline-flex px-2.5 py-1 text-[12px]"
            >
              Open Projects Gallery
            </button>
          )}

          <div
            role="group"
            aria-label="View layout"
            className="inline-flex items-center rounded-[6px] border border-[var(--separator)] bg-[var(--bg)] p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              aria-pressed={viewMode === "grid"}
              className={`os-focus-ring rounded-[4px] p-1 transition-colors ${
                viewMode === "grid"
                  ? "bg-[var(--bg-elevated)] text-[var(--text)]"
                  : "text-[var(--text-2)] hover:text-[var(--text)]"
              }`}
            >
              <LayoutGrid size={13} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-label="List view"
              aria-pressed={viewMode === "list"}
              className={`os-focus-ring rounded-[4px] p-1 transition-colors ${
                viewMode === "list"
                  ? "bg-[var(--bg-elevated)] text-[var(--text)]"
                  : "text-[var(--text-2)] hover:text-[var(--text)]"
              }`}
            >
              <ListIcon size={13} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Pane */}
      <div className="relative flex flex-1 min-h-0">
        {!isMobileOS && sidebarOpen && (
          <aside
            aria-label="Finder locations"
            className={`${
              isCompactWindow
                ? "os-popover absolute inset-y-0 left-0 z-10 w-48"
                : "os-sidebar w-44 sm:w-48 shrink-0"
            } p-2 overflow-y-auto`}
          >
            <p className="os-sidebar-header px-2 pb-1.5">Favorites</p>
            <nav aria-label="Finder sidebar" className="space-y-0.5">
              {SIDEBAR_LOCATIONS.map((item) => {
                const Icon = item.icon;
                const isActive =
                  location === item.id ||
                  (item.id === "projects" && location === "case-studies") ||
                  (item.id === "documents" && location === "certificates");

                return (
                  <button
                    key={item.id}
                    type="button"
                    data-selected={isActive ? "true" : "false"}
                    onClick={() => handleSelectSidebar(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    className="os-sidebar-row os-focus-ring flex w-full items-center gap-2 px-2.5 py-1.5 font-medium"
                  >
                    {item.id === "downloads" ? (
                      <Image
                        src={getFileIconPath("folder-downloads", 128)}
                        alt=""
                        width={16}
                        height={16}
                        sizes="16px"
                        draggable={false}
                        className="h-4 w-4 shrink-0 object-contain select-none"
                      />
                    ) : (
                      <Icon
                        size={13}
                        className={isActive ? "text-current" : "text-[var(--text-2)]"}
                        aria-hidden="true"
                      />
                    )}
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        )}

        {/* File Browser Canvas */}
        <div
          onClick={() => setSelectedEntryId(null)}
          className="os-scroll flex-1 min-w-0 overflow-y-auto p-4 bg-[var(--bg)]"
        >
          {viewMode === "grid" ? (
            <div
              className={`grid gap-3 ${
                isMobileOS
                  ? "grid-cols-1"
                  : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4"
              }`}
            >
              {currentEntries.map((entry) => {
                const isSelected = selectedEntryId === entry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isMobileOS) {
                        entry.onOpen();
                      } else {
                        setSelectedEntryId(entry.id);
                      }
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      entry.onOpen();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
                        e.preventDefault();
                        entry.onOpen();
                      }
                    }}
                    aria-pressed={isSelected}
                    className={`os-focus-ring group flex min-h-[44px] ${
                      isMobileOS ? "flex-row items-center gap-3 text-left" : "flex-col items-center text-center"
                    } rounded-[10px] border p-3 transition-colors ${
                      isSelected
                        ? "border-[var(--accent)] bg-[var(--fill-hover)]"
                        : "border-[var(--separator)] bg-[var(--bg-elevated)] hover:bg-[var(--fill-hover)]"
                    }`}
                  >
                    <div
                      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-[6px] bg-[var(--bg)] ${
                        isMobileOS ? "h-11 w-11" : "mb-2.5 h-14 w-16"
                      }`}
                    >
                      {entry.imageUrl ? (
                        <Image
                          src={entry.imageUrl}
                          alt={entry.name}
                          fill
                          loading="lazy"
                          sizes="64px"
                          className="object-cover"
                        />
                      ) : (
                        renderEntryIcon(
                          entry,
                          entry.kind === "pdf" || entry.kind === "downloads"
                            ? isMobileOS
                              ? 32
                              : 44
                            : isMobileOS
                              ? 22
                              : 28
                        )
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[13px] font-medium text-[var(--text)] line-clamp-2 break-words">
                        {entry.name}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-[var(--text-2)] truncate max-w-full">
                        {entry.meta}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="os-card overflow-hidden">
              <div className="grid grid-cols-12 border-b border-[var(--separator)] bg-[var(--bg)] px-3 py-1.5 text-[11px] font-semibold text-[var(--text-3)]">
                <span className="col-span-6">Name</span>
                <span className="col-span-4">Kind</span>
                <span className="col-span-2 text-right">Info</span>
              </div>
              <div className="divide-y divide-[var(--separator)]">
                {currentEntries.map((entry) => {
                  const isSelected = selectedEntryId === entry.id;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isMobileOS) {
                          entry.onOpen();
                        } else {
                          setSelectedEntryId(entry.id);
                        }
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        entry.onOpen();
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          entry.onOpen();
                        }
                      }}
                      aria-pressed={isSelected}
                      className={`os-focus-ring grid w-full grid-cols-12 items-center px-3 py-2 text-left text-[13px] transition-colors ${
                        isSelected
                          ? "bg-[var(--accent)] text-primary-foreground"
                          : "hover:bg-[var(--fill)] text-[var(--text)]"
                      }`}
                    >
                      <span className="col-span-6 flex items-center gap-2.5 min-w-0 pr-2">
                        {renderEntryIcon(entry, 16, isSelected)}
                        <span className="truncate font-medium">{entry.name}</span>
                      </span>
                      <span
                        className={`col-span-4 truncate text-[12px] ${
                          isSelected ? "text-current opacity-85" : "text-[var(--text-2)]"
                        }`}
                      >
                        {entry.meta}
                      </span>
                      <span
                        className={`col-span-2 text-right text-[11px] truncate ${
                          isSelected ? "text-current opacity-85" : "text-[var(--text-3)]"
                        }`}
                      >
                        {entry.sizeLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Status & Quick Action Bar */}
      <footer className="os-sidebar flex min-h-9 shrink-0 flex-wrap items-center justify-between gap-2 border-r-0 border-t border-[var(--separator)] px-3 py-1.5 text-[11px] text-[var(--text-2)]">
        <div className="min-w-0 truncate">
          {selectedEntry ? (
            <span className="text-[var(--text)]">
              <strong className="font-semibold text-[var(--text)]">
                {selectedEntry.name}:
              </strong>{" "}
              {selectedEntry.detail}
            </span>
          ) : (
            <span>
              {currentEntries.length} items in {LOCATION_LABELS[location]} · Double-click or press Enter to open
            </span>
          )}
        </div>

        {selectedEntry && (
          <div className="flex items-center gap-2 shrink-0">
            {selectedEntry.id === "resume-pdf" && (
              <button
                type="button"
                onClick={triggerResumeDownload}
                className="os-btn-secondary os-focus-ring inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px]"
              >
                <Download size={11} aria-hidden="true" />
                Download
              </button>
            )}
            <button
              type="button"
              onClick={selectedEntry.onOpen}
              className="os-btn-primary os-focus-ring px-2.5 py-0.5 text-[11px]"
            >
              Open
            </button>
          </div>
        )}
      </footer>

      {isMobileOS && (
        <nav
          aria-label="Finder locations"
          className="os-sidebar flex shrink-0 items-center justify-around gap-1 border-r-0 border-t border-[var(--separator)] px-1.5 py-1"
        >
          {SIDEBAR_LOCATIONS.map((item) => {
            const Icon = item.icon;
            const isActive =
              location === item.id ||
              (item.id === "projects" && location === "case-studies") ||
              (item.id === "documents" && location === "certificates");
            const shortLabel = item.label === "Documents" ? "Docs" : item.label;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectSidebar(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`os-focus-ring flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[6px] px-1 text-[11px] font-medium transition-colors ${
                  isActive
                    ? "bg-[var(--fill-hover)] text-[var(--accent)]"
                    : "text-[var(--text-2)] active:bg-[var(--fill)]"
                }`}
              >
                {item.id === "downloads" ? (
                  <Image
                    src={getFileIconPath("folder-downloads", 128)}
                    alt=""
                    width={16}
                    height={16}
                    sizes="16px"
                    draggable={false}
                    className="h-4 w-4 shrink-0 object-contain select-none"
                  />
                ) : (
                  <Icon size={14} aria-hidden="true" />
                )}
                <span className="truncate">{shortLabel}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
