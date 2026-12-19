"use client";

import Image from "next/image";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import {
  Code2,
  FolderKanban,
  Heart,
  Image as ImageIcon,
  Layers,
  PanelLeftClose,
  PanelLeftOpen,
  ShoppingBag,
  Star,
} from "lucide-react";

import { PhotoViewer } from "@/components/apps/projects/PhotoViewer";
import { ProjectDetailView } from "@/components/apps/projects/ProjectDetailView";
import { useIsMobileOS } from "@/components/os/useDeviceTier";
import {
  galleryCollections,
  galleryPhotos,
  type GalleryPhoto,
} from "@/data/gallery";
import {
  projects as staticProjects,
  type ProjectItem,
} from "@/data/projects";
import { formatDbProject, type DbProjectRow } from "@/lib/projects";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { useOSStore } from "@/store/os-store";

type ProjectFilterId = "All" | "Shopify" | "Bubble.io" | "Next.js" | "Flagship";
type GallerySectionId = "library" | "favorites" | `collection:${string}`;
type PhotosActiveTab =
  | { kind: "portfolio"; filter: ProjectFilterId }
  | { kind: "gallery"; section: GallerySectionId };

const FAVORITES_STORAGE_KEY = "nafij-os-photo-favorites-v1";

const PORTFOLIO_FILTERS: ReadonlyArray<{
  id: ProjectFilterId;
  label: string;
  icon: typeof FolderKanban;
}> = [
  { id: "All", label: "All Projects", icon: FolderKanban },
  { id: "Shopify", label: "Shopify", icon: ShoppingBag },
  { id: "Bubble.io", label: "Bubble.io", icon: Layers },
  { id: "Next.js", label: "Next.js", icon: Code2 },
  { id: "Flagship", label: "Flagship", icon: Star },
];

const CARD_TRANSITION = {
  type: "spring" as const,
  stiffness: 300,
  damping: 30,
};

function matchesFilter(project: ProjectItem, filter: ProjectFilterId): boolean {
  if (filter === "All") return true;
  if (filter === "Flagship") return Boolean(project.featured);

  const catLower = project.category.toLowerCase();
  const tagsLower = project.tags.map((t) => t.toLowerCase());

  if (filter === "Shopify") {
    return catLower.includes("shopify") || tagsLower.some((t) => t.includes("shopify"));
  }
  if (filter === "Bubble.io") {
    return catLower.includes("bubble") || tagsLower.some((t) => t.includes("bubble"));
  }
  if (filter === "Next.js") {
    return (
      catLower.includes("next") ||
      tagsLower.some((t) => t.includes("next.js") || t === "nextjs")
    );
  }
  return true;
}

function readFavoriteIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === "string");
  } catch {
    return [];
  }
}

function writeFavoriteIds(ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export default function ProjectsApp() {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const isMobileOS = useIsMobileOS();
  const photosViewDraft = useOSStore((s) => s.photosViewDraft);
  const clearPhotosViewDraft = useOSStore((s) => s.clearPhotosViewDraft);

  const [allProjects, setAllProjects] = useState<ProjectItem[]>(staticProjects);
  const [activeTab, setActiveTab] = useState<PhotosActiveTab>(() => {
    if (photosViewDraft === "library" || photosViewDraft === "favorites") {
      return { kind: "gallery", section: photosViewDraft };
    }
    return { kind: "portfolio", filter: "All" };
  });

  const [selectedProjectId, setSelectedProjectId] = useState<string | number | null>(
    null
  );
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [selectedGridIndex, setSelectedGridIndex] = useState<number>(0);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(readFavoriteIds);
  const [zoomCols, setZoomCols] = useState<number>(4);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isCompactWindow, setIsCompactWindow] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const gridButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!photosViewDraft) return;
    if (photosViewDraft === "library" || photosViewDraft === "favorites") {
      setActiveTab({ kind: "gallery", section: photosViewDraft });
    } else {
      setActiveTab({ kind: "portfolio", filter: "All" });
    }
    setSelectedProjectId(null);
    setViewerIndex(null);
    clearPhotosViewDraft();
  }, [clearPhotosViewDraft, photosViewDraft]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 820;
      setIsCompactWindow(width < 600);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let cancelled = false;
    async function loadDynamicProjects() {
      try {
        const { data, error } = await supabase
          .from("projects")
          .select("*")
          .order("created_at", { ascending: false });

        if (error) throw error;
        if (!cancelled && data && data.length > 0) {
          const formatted = (data as DbProjectRow[]).map((row) =>
            formatDbProject(row, "Shopify")
          );
          setAllProjects(formatted);
        }
      } catch {
        // Keep bundled static fallback projects when Supabase is unreachable
      }
    }

    void loadDynamicProjects();
    return () => {
      cancelled = true;
    };
  }, []);

  const countsByFilter = useMemo(() => {
    const counts: Record<ProjectFilterId, number> = {
      All: allProjects.length,
      Shopify: 0,
      "Bubble.io": 0,
      "Next.js": 0,
      Flagship: 0,
    };
    for (const p of allProjects) {
      if (matchesFilter(p, "Shopify")) counts.Shopify += 1;
      if (matchesFilter(p, "Bubble.io")) counts["Bubble.io"] += 1;
      if (matchesFilter(p, "Next.js")) counts["Next.js"] += 1;
      if (matchesFilter(p, "Flagship")) counts.Flagship += 1;
    }
    return counts;
  }, [allProjects]);

  const filteredProjects = useMemo(() => {
    const filter = activeTab.kind === "portfolio" ? activeTab.filter : "All";
    return allProjects.filter((p) => matchesFilter(p, filter));
  }, [activeTab, allProjects]);

  const selectedProject = useMemo(
    () =>
      selectedProjectId !== null
        ? allProjects.find((p) => p.id === selectedProjectId) ?? null
        : null,
    [allProjects, selectedProjectId]
  );

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const displayedPhotos = useMemo<GalleryPhoto[]>(() => {
    if (activeTab.kind !== "gallery") return [];
    if (activeTab.section === "favorites") {
      return galleryPhotos.filter((photo) => favoriteSet.has(photo.id));
    }
    if (activeTab.section.startsWith("collection:")) {
      const colName = activeTab.section.slice("collection:".length);
      return galleryPhotos.filter((photo) => photo.collection === colName);
    }
    return galleryPhotos;
  }, [activeTab, favoriteSet]);

  const toggleFavorite = useCallback((photoId: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(photoId)
        ? prev.filter((id) => id !== photoId)
        : [...prev, photoId];
      writeFavoriteIds(next);
      return next;
    });
  }, []);

  const handleGridKeyDown = (
    idx: number,
    event: KeyboardEvent<HTMLButtonElement>
  ) => {
    if (event.key === " " || event.key === "Spacebar") {
      event.preventDefault();
      setSelectedGridIndex(idx);
      setViewerIndex(idx);
      return;
    }

    const total = displayedPhotos.length;
    if (total === 0) return;

    const cols = isMobileOS ? 3 : zoomCols;
    let nextIdx: number | null = null;

    if (event.key === "ArrowRight") nextIdx = Math.min(total - 1, idx + 1);
    else if (event.key === "ArrowLeft") nextIdx = Math.max(0, idx - 1);
    else if (event.key === "ArrowDown") nextIdx = Math.min(total - 1, idx + cols);
    else if (event.key === "ArrowUp") nextIdx = Math.max(0, idx - cols);

    if (nextIdx !== null && nextIdx !== idx) {
      event.preventDefault();
      setSelectedGridIndex(nextIdx);
      gridButtonRefs.current[nextIdx]?.focus();
    }
  };

  const toolbarTitle =
    activeTab.kind === "portfolio"
      ? `${activeTab.filter} Projects`
      : activeTab.section === "favorites"
        ? "Favorites"
        : activeTab.section.startsWith("collection:")
          ? activeTab.section.slice("collection:".length)
          : "Photo Library";

  const activePhotoCount = displayedPhotos.length;
  const effectiveCols = isMobileOS ? 3 : zoomCols;
  const gridSizesAttr = `(max-width: 767px) 32vw, ${Math.round(820 / effectiveCols)}px`;

  return (
    <div
      ref={rootRef}
      className="relative flex h-full min-h-0 flex-col bg-[var(--bg)] text-[var(--text)]"
    >
      <LayoutGroup id="projects-photos-gallery">
        {selectedProject ? (
          <ProjectDetailView
            project={selectedProject}
            reducedMotion={prefersReducedMotion}
            onBack={() => setSelectedProjectId(null)}
          />
        ) : (
          <>
            {/* Top Toolbar */}
            <div
              role="toolbar"
              aria-label="Photos & Projects toolbar"
              className="os-sidebar flex h-11 shrink-0 items-center justify-between gap-3 border-r-0 border-b border-[var(--separator)] px-3"
            >
              <div className="flex items-center gap-2 min-w-0">
                {!isMobileOS && (
                  <>
                    <button
                      type="button"
                      onClick={() => setSidebarOpen((prev) => !prev)}
                      aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
                      aria-expanded={sidebarOpen}
                      className="os-focus-ring inline-flex items-center gap-1.5 rounded-[6px] px-2 py-1 text-[12px] text-[var(--text-2)] hover:bg-[var(--fill)] hover:text-[var(--text)] transition-colors"
                    >
                      {sidebarOpen ? (
                        <PanelLeftClose size={14} aria-hidden="true" />
                      ) : (
                        <PanelLeftOpen size={14} aria-hidden="true" />
                      )}
                      <span className="hidden sm:inline">Sidebar</span>
                    </button>
                    <span className="h-3.5 w-px bg-[var(--separator)]" aria-hidden="true" />
                  </>
                )}
                <span className="text-[13px] font-semibold text-[var(--text)] truncate">
                  {toolbarTitle}
                </span>
              </div>

              {activeTab.kind === "gallery" ? (
                <div className="flex items-center gap-3">
                  {!isMobileOS && (
                    <label className="flex items-center gap-2 text-[11px] text-[var(--text-2)]">
                      <span>Zoom</span>
                      <input
                        type="range"
                        min={3}
                        max={8}
                        step={1}
                        value={zoomCols}
                        onChange={(e) => setZoomCols(Number(e.target.value))}
                        aria-label="Adjust photo grid columns"
                        className="w-20 sm:w-24 accent-[var(--accent)] cursor-pointer"
                      />
                    </label>
                  )}
                  <span className="text-[12px] text-[var(--text-2)] tabular-nums shrink-0">
                    {activePhotoCount} {activePhotoCount === 1 ? "Photo" : "Photos"}
                  </span>
                </div>
              ) : (
                <span className="text-[12px] text-[var(--text-2)] tabular-nums shrink-0">
                  {filteredProjects.length}{" "}
                  {filteredProjects.length === 1 ? "project" : "projects"}
                </span>
              )}
            </div>

            {/* Split Layout: Sidebar + Content Pane */}
            <div className="relative flex flex-1 min-h-0">
              {!isMobileOS && sidebarOpen && (
                <aside
                  aria-label="Photos sidebar"
                  className={`${
                    isCompactWindow
                      ? "os-popover absolute inset-y-0 left-0 z-10 w-48"
                      : "os-sidebar w-48 shrink-0"
                  } os-scroll p-2 overflow-y-auto space-y-4`}
                >
                  {/* Section: Portfolio */}
                  <div>
                    <p className="os-sidebar-header px-2 pb-1.5">Portfolio</p>
                    <nav aria-label="Portfolio projects" className="space-y-0.5">
                      {PORTFOLIO_FILTERS.map((filter) => {
                        const Icon = filter.icon;
                        const isActive =
                          activeTab.kind === "portfolio" &&
                          activeTab.filter === filter.id;
                        return (
                          <button
                            key={filter.id}
                            type="button"
                            data-selected={isActive ? "true" : "false"}
                            onClick={() => {
                              setActiveTab({ kind: "portfolio", filter: filter.id });
                              setViewerIndex(null);
                              if (isCompactWindow) setSidebarOpen(false);
                            }}
                            aria-pressed={isActive}
                            className="os-sidebar-row os-focus-ring flex w-full items-center justify-between px-2.5 py-1.5 font-medium"
                          >
                            <span className="flex items-center gap-2 truncate">
                              <Icon
                                size={13}
                                className={
                                  isActive ? "text-current" : "text-[var(--text-2)]"
                                }
                                aria-hidden="true"
                              />
                              <span className="truncate">{filter.label}</span>
                            </span>
                            <span
                              className={`text-[11px] tabular-nums ${
                                isActive
                                  ? "text-current opacity-85"
                                  : "text-[var(--text-2)]"
                              }`}
                            >
                              {countsByFilter[filter.id]}
                            </span>
                          </button>
                        );
                      })}
                    </nav>
                  </div>

                  {/* Section: Library */}
                  <div>
                    <p className="os-sidebar-header px-2 pb-1.5">Library</p>
                    <nav aria-label="Photo library" className="space-y-0.5">
                      <button
                        type="button"
                        data-selected={
                          activeTab.kind === "gallery" &&
                          activeTab.section === "library"
                            ? "true"
                            : "false"
                        }
                        onClick={() => {
                          setActiveTab({ kind: "gallery", section: "library" });
                          setSelectedGridIndex(0);
                          setViewerIndex(null);
                          if (isCompactWindow) setSidebarOpen(false);
                        }}
                        aria-pressed={
                          activeTab.kind === "gallery" &&
                          activeTab.section === "library"
                        }
                        className="os-sidebar-row os-focus-ring flex w-full items-center justify-between px-2.5 py-1.5 font-medium"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <ImageIcon
                            size={13}
                            className={
                              activeTab.kind === "gallery" &&
                              activeTab.section === "library"
                                ? "text-current"
                                : "text-[var(--text-2)]"
                            }
                            aria-hidden="true"
                          />
                          <span className="truncate">Library</span>
                        </span>
                        <span
                          className={`text-[11px] tabular-nums ${
                            activeTab.kind === "gallery" &&
                            activeTab.section === "library"
                              ? "text-current opacity-85"
                              : "text-[var(--text-2)]"
                          }`}
                        >
                          {galleryPhotos.length}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-selected={
                          activeTab.kind === "gallery" &&
                          activeTab.section === "favorites"
                            ? "true"
                            : "false"
                        }
                        onClick={() => {
                          setActiveTab({ kind: "gallery", section: "favorites" });
                          setSelectedGridIndex(0);
                          setViewerIndex(null);
                          if (isCompactWindow) setSidebarOpen(false);
                        }}
                        aria-pressed={
                          activeTab.kind === "gallery" &&
                          activeTab.section === "favorites"
                        }
                        className="os-sidebar-row os-focus-ring flex w-full items-center justify-between px-2.5 py-1.5 font-medium"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <Heart
                            size={13}
                            className={
                              activeTab.kind === "gallery" &&
                              activeTab.section === "favorites"
                                ? "text-current"
                                : "text-[var(--text-2)]"
                            }
                            aria-hidden="true"
                          />
                          <span className="truncate">Favorites</span>
                        </span>
                        <span
                          className={`text-[11px] tabular-nums ${
                            activeTab.kind === "gallery" &&
                            activeTab.section === "favorites"
                              ? "text-current opacity-85"
                              : "text-[var(--text-2)]"
                          }`}
                        >
                          {favoriteIds.length}
                        </span>
                      </button>
                    </nav>
                  </div>

                  {/* Section: Collections (rendered ONLY if at least one photo has a collection set) */}
                  {galleryCollections.length > 0 && (
                    <div>
                      <p className="os-sidebar-header px-2 pb-1.5">Collections</p>
                      <nav aria-label="Photo collections" className="space-y-0.5">
                        {galleryCollections.map((collectionName) => {
                          const targetKey: GallerySectionId = `collection:${collectionName}`;
                          const isActive =
                            activeTab.kind === "gallery" &&
                            activeTab.section === targetKey;
                          const colCount = galleryPhotos.filter(
                            (p) => p.collection === collectionName
                          ).length;

                          return (
                            <button
                              key={collectionName}
                              type="button"
                              data-selected={isActive ? "true" : "false"}
                              onClick={() => {
                                setActiveTab({
                                  kind: "gallery",
                                  section: targetKey,
                                });
                                setSelectedGridIndex(0);
                                setViewerIndex(null);
                                if (isCompactWindow) setSidebarOpen(false);
                              }}
                              aria-pressed={isActive}
                              className="os-sidebar-row os-focus-ring flex w-full items-center justify-between px-2.5 py-1.5 font-medium"
                            >
                              <span className="truncate">{collectionName}</span>
                              <span
                                className={`text-[11px] tabular-nums ${
                                  isActive
                                    ? "text-current opacity-85"
                                    : "text-[var(--text-2)]"
                                }`}
                              >
                                {colCount}
                              </span>
                            </button>
                          );
                        })}
                      </nav>
                    </div>
                  )}
                </aside>
              )}

              {/* Content Pane */}
              <div className="os-scroll flex-1 min-w-0 overflow-y-auto p-3.5 sm:p-5 bg-[var(--bg)]">
                {activeTab.kind === "portfolio" ? (
                  filteredProjects.length === 0 ? (
                    <div className="os-card flex h-48 items-center justify-center text-[13px] text-[var(--text-2)]">
                      No projects found in this category.
                    </div>
                  ) : (
                    <div
                      className={`grid gap-4 ${
                        isMobileOS || isCompactWindow
                          ? "grid-cols-1"
                          : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                      }`}
                    >
                      {filteredProjects.map((project) => (
                        <motion.button
                          key={project.id}
                          type="button"
                          layoutId={
                            prefersReducedMotion
                              ? undefined
                              : `project-card-${project.id}`
                          }
                          transition={
                            prefersReducedMotion ? { duration: 0 } : CARD_TRANSITION
                          }
                          onClick={() => setSelectedProjectId(project.id)}
                          className="os-card-interactive os-focus-ring group text-left flex flex-col justify-between overflow-hidden"
                        >
                          <div className="w-full">
                            <motion.div
                              layoutId={
                                prefersReducedMotion
                                  ? undefined
                                  : `project-image-${project.id}`
                              }
                              transition={
                                prefersReducedMotion
                                  ? { duration: 0 }
                                  : CARD_TRANSITION
                              }
                              className="relative aspect-video w-full overflow-hidden bg-[var(--bg)]"
                            >
                              <Image
                                src={project.image}
                                alt={`${project.title} screenshot`}
                                fill
                                loading="lazy"
                                sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 320px"
                                className="object-cover"
                              />
                              <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                                <span className="rounded-[4px] bg-black/75 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                                  {project.category}
                                </span>
                              </div>
                            </motion.div>

                            <div className="p-3.5 space-y-1.5">
                              <motion.h3
                                layoutId={
                                  prefersReducedMotion
                                    ? undefined
                                    : `project-title-${project.id}`
                                }
                                transition={
                                  prefersReducedMotion
                                    ? { duration: 0 }
                                    : CARD_TRANSITION
                                }
                                className="text-[14px] font-semibold text-[var(--text)] line-clamp-1"
                              >
                                {project.title}
                              </motion.h3>

                              {project.result && (
                                <p className="text-[12px] leading-snug text-[var(--text-2)] line-clamp-2">
                                  {project.result}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="px-3.5 pb-3.5 pt-1 flex flex-wrap gap-1.5">
                            {project.tags.slice(0, 4).map((tag) => (
                              <span key={tag} className="os-tag font-sans">
                                {tag}
                              </span>
                            ))}
                          </div>
                        </motion.button>
                      ))}
                    </div>
                  )
                ) : displayedPhotos.length === 0 ? (
                  <div className="os-card flex h-52 flex-col items-center justify-center p-6 text-center space-y-1.5">
                    <p className="text-[14px] font-semibold text-[var(--text)]">
                      No favorites yet
                    </p>
                    <p className="text-[12px] text-[var(--text-2)]">
                      Open a photo and click the heart icon to save it here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div
                      role="grid"
                      aria-label={toolbarTitle}
                      style={
                        {
                          "--gallery-cols": String(zoomCols),
                        } as CSSProperties
                      }
                      className="os-gallery-grid"
                    >
                      {displayedPhotos.map((photo, idx) => {
                        const isSelected = selectedGridIndex === idx;
                        const isFav = favoriteSet.has(photo.id);
                        return (
                          <motion.button
                            key={photo.id}
                            ref={(el) => {
                              gridButtonRefs.current[idx] = el;
                            }}
                            type="button"
                            layoutId={
                              prefersReducedMotion
                                ? undefined
                                : `photo-tile-${photo.id}`
                            }
                            onClick={() => {
                              setSelectedGridIndex(idx);
                              setViewerIndex(idx);
                            }}
                            onFocus={() => setSelectedGridIndex(idx)}
                            onKeyDown={(e) => handleGridKeyDown(idx, e)}
                            aria-label={`${photo.alt}${
                              isFav ? ", favorite" : ""
                            } — press Space or click to open`}
                            aria-selected={isSelected}
                            className={`os-focus-ring group relative aspect-square w-full overflow-hidden rounded-[6px] bg-[var(--bg-elevated)] ${
                              isSelected
                                ? "ring-2 ring-[var(--accent)]"
                                : ""
                            }`}
                          >
                            <Image
                              src={photo.thumb}
                              alt={photo.alt}
                              width={photo.width}
                              height={photo.height}
                              placeholder="blur"
                              blurDataURL={photo.blur}
                              loading="lazy"
                              decoding="async"
                              sizes={gridSizesAttr}
                              draggable={false}
                              className="h-full w-full object-cover transition-transform duration-150 will-change-transform group-hover:scale-[1.02] select-none"
                            />
                            {isFav && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute right-1.5 bottom-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/55 text-white"
                              >
                                <Heart
                                  size={11}
                                  className="fill-[var(--error)] text-[var(--error)]"
                                />
                              </span>
                            )}
                          </motion.button>
                        );
                      })}
                    </div>

                    <p className="pt-1 text-center text-[12px] text-[var(--text-2)] tabular-nums">
                      {displayedPhotos.length}{" "}
                      {displayedPhotos.length === 1 ? "Photo" : "Photos"}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {isMobileOS && (
              <nav
                aria-label="Photos sections"
                className="os-sidebar flex shrink-0 items-center justify-around gap-1 border-r-0 border-t border-[var(--separator)] px-1.5 py-1"
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab({ kind: "portfolio", filter: "All" });
                    setViewerIndex(null);
                  }}
                  aria-pressed={activeTab.kind === "portfolio"}
                  className={`os-focus-ring flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[6px] px-1 text-[11px] font-medium transition-colors ${
                    activeTab.kind === "portfolio"
                      ? "bg-[var(--fill-hover)] text-[var(--accent)]"
                      : "text-[var(--text-2)] active:bg-[var(--fill)]"
                  }`}
                >
                  <FolderKanban size={14} aria-hidden="true" />
                  <span>Projects</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab({ kind: "gallery", section: "library" });
                    setViewerIndex(null);
                  }}
                  aria-pressed={
                    activeTab.kind === "gallery" &&
                    activeTab.section === "library"
                  }
                  className={`os-focus-ring flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[6px] px-1 text-[11px] font-medium transition-colors ${
                    activeTab.kind === "gallery" &&
                    activeTab.section === "library"
                      ? "bg-[var(--fill-hover)] text-[var(--accent)]"
                      : "text-[var(--text-2)] active:bg-[var(--fill)]"
                  }`}
                >
                  <ImageIcon size={14} aria-hidden="true" />
                  <span>Library</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab({ kind: "gallery", section: "favorites" });
                    setViewerIndex(null);
                  }}
                  aria-pressed={
                    activeTab.kind === "gallery" &&
                    activeTab.section === "favorites"
                  }
                  className={`os-focus-ring flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[6px] px-1 text-[11px] font-medium transition-colors ${
                    activeTab.kind === "gallery" &&
                    activeTab.section === "favorites"
                      ? "bg-[var(--fill-hover)] text-[var(--accent)]"
                      : "text-[var(--text-2)] active:bg-[var(--fill)]"
                  }`}
                >
                  <Heart size={14} aria-hidden="true" />
                  <span>Favorites</span>
                </button>
              </nav>
            )}
          </>
        )}

        {viewerIndex !== null && displayedPhotos[viewerIndex] && (
          <PhotoViewer
            photos={displayedPhotos}
            activeIndex={viewerIndex}
            isFavorite={favoriteSet.has(displayedPhotos[viewerIndex].id)}
            isMobileOS={isMobileOS}
            reducedMotion={prefersReducedMotion}
            onChangeIndex={setViewerIndex}
            onToggleFavorite={toggleFavorite}
            onClose={() => {
              const returnIdx = viewerIndex;
              setViewerIndex(null);
              requestAnimationFrame(() => {
                gridButtonRefs.current[returnIdx]?.focus();
              });
            }}
          />
        )}
      </LayoutGroup>
    </div>
  );
}
