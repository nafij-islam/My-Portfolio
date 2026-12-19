"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { useEffect, useRef, useState, type TouchEvent as ReactTouchEvent } from "react";
import { ChevronLeft, ChevronRight, Heart, X } from "lucide-react";

import type { GalleryPhoto } from "@/data/gallery";

interface PhotoViewerProps {
  photos: GalleryPhoto[];
  activeIndex: number;
  isFavorite: boolean;
  isMobileOS: boolean;
  reducedMotion: boolean;
  onChangeIndex: (index: number) => void;
  onToggleFavorite: (id: string) => void;
  onClose: () => void;
}

const VIEWER_SPRING = {
  type: "spring" as const,
  stiffness: 300,
  damping: 30,
};

export function PhotoViewer({
  photos,
  activeIndex,
  isFavorite,
  isMobileOS,
  reducedMotion,
  onChangeIndex,
  onToggleFavorite,
  onClose,
}: PhotoViewerProps) {
  const photo = photos[activeIndex];
  const [loadedFullId, setLoadedFullId] = useState<string | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const canNavigate = photos.length > 1;
  const goPrev = () => {
    if (!canNavigate) return;
    onChangeIndex((activeIndex - 1 + photos.length) % photos.length);
  };
  const goNext = () => {
    if (!canNavigate) return;
    onChangeIndex((activeIndex + 1) % photos.length);
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        if (photos.length > 1) {
          onChangeIndex((activeIndex - 1 + photos.length) % photos.length);
        }
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        if (photos.length > 1) {
          onChangeIndex((activeIndex + 1) % photos.length);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [activeIndex, onChangeIndex, onClose, photos.length]);

  // Preload adjacent medium & full images for smooth next/prev browsing
  useEffect(() => {
    if (photos.length <= 1 || typeof window === "undefined") return;
    const prevPhoto = photos[(activeIndex - 1 + photos.length) % photos.length];
    const nextPhoto = photos[(activeIndex + 1) % photos.length];

    const preload = (src: string) => {
      const img = new window.Image();
      img.decoding = "async";
      img.src = src;
    };

    if (prevPhoto) {
      preload(prevPhoto.medium);
      preload(prevPhoto.full);
    }
    if (nextPhoto) {
      preload(nextPhoto.medium);
      preload(nextPhoto.full);
    }
  }, [activeIndex, photos]);

  if (!photo) return null;

  const isFullLoaded = loadedFullId === photo.id;

  const handleTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: ReactTouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    if (!t) return;

    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;

    if (dy > 65 && Math.abs(dx) < 55) {
      onClose();
      return;
    }
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`${photo.alt} viewer`}
      initial={reducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reducedMotion ? undefined : { opacity: 0 }}
      transition={reducedMotion ? { duration: 0 } : { duration: 0.14 }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`os-gallery-viewer-backdrop flex flex-col select-none ${
        isMobileOS ? "fixed inset-0 z-50" : "absolute inset-0 z-30"
      }`}
    >
      {/* Top Bar */}
      <div className="os-sidebar flex h-11 shrink-0 items-center justify-between border-r-0 border-b border-[var(--separator)] px-3 sm:px-4">
        <span className="text-[12px] font-medium text-[var(--text-2)] tabular-nums">
          {activeIndex + 1} of {photos.length}
        </span>

        <span className="text-[13px] font-medium text-[var(--text)] truncate max-w-[45%]">
          {photo.caption || photo.alt}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleFavorite(photo.id)}
            aria-label={isFavorite ? "Remove from Favorites" : "Add to Favorites"}
            aria-pressed={isFavorite}
            className="os-focus-ring inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-[6px] px-2 text-[var(--text)] hover:bg-[var(--fill)] transition-colors"
          >
            <Heart
              size={15}
              className={
                isFavorite
                  ? "fill-[var(--error)] text-[var(--error)]"
                  : "text-[var(--text-2)]"
              }
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo viewer"
            className="os-focus-ring inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-[6px] text-[var(--text-2)] hover:bg-[var(--fill)] hover:text-[var(--text)] transition-colors"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main Photo Canvas */}
      <div className="relative flex flex-1 min-h-0 items-center justify-center p-3 sm:p-6 overflow-hidden">
        {canNavigate && (
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous photo"
            className="os-popover os-focus-ring absolute left-3 z-20 flex h-9 w-9 items-center justify-center rounded-full text-[var(--text)] hover:bg-[var(--fill-hover)] transition-colors"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
        )}

        <motion.div
          layoutId={reducedMotion ? undefined : `photo-tile-${photo.id}`}
          transition={reducedMotion ? { duration: 0 } : VIEWER_SPRING}
          className="relative flex h-full w-full items-center justify-center"
        >
          <div className="relative flex max-h-full max-w-full items-center justify-center overflow-hidden rounded-[8px]">
            <Image
              src={photo.medium}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              sizes="(max-width: 767px) 96vw, 85vw"
              placeholder="blur"
              blurDataURL={photo.blur}
              decoding="async"
              className="max-h-[calc(100vh-180px)] sm:max-h-[72vh] w-auto max-w-full object-contain"
            />
            <Image
              key={photo.full}
              src={photo.full}
              alt=""
              width={photo.width}
              height={photo.height}
              sizes="(max-width: 767px) 96vw, 85vw"
              decoding="async"
              onLoad={() => setLoadedFullId(photo.id)}
              className={`pointer-events-none absolute inset-0 h-full w-full object-contain transition-opacity duration-200 ${
                isFullLoaded ? "opacity-100" : "opacity-0"
              }`}
              aria-hidden="true"
            />
          </div>
        </motion.div>

        {canNavigate && (
          <button
            type="button"
            onClick={goNext}
            aria-label="Next photo"
            className="os-popover os-focus-ring absolute right-3 z-20 flex h-9 w-9 items-center justify-center rounded-full text-[var(--text)] hover:bg-[var(--fill-hover)] transition-colors"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Bottom Footer Hint */}
      <div className="flex h-9 shrink-0 items-center justify-between border-t border-[var(--separator)] px-4 text-[11px] text-[var(--text-2)]">
        <span className="truncate">{photo.alt}</span>
        <span className="hidden sm:inline">← → Navigate · Esc Close</span>
      </div>
    </motion.div>
  );
}
