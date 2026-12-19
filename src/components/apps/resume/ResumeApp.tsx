"use client";

import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist/types/src/display/api";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type TouchEvent as ReactTouchEvent,
} from "react";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  PanelLeft,
  Printer,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

import { useIsMobileOS } from "@/components/os/useDeviceTier";
import { profile } from "@/data/profile";
import { useOSStore } from "@/store/os-store";

type ZoomPreset = "fit-width" | "fit-page" | "50" | "75" | "100" | "150" | "200";

interface PageMeta {
  pageNumber: number;
  baseWidth: number;
  baseHeight: number;
}

const ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

function computeEffectiveScale(
  mode: ZoomPreset | number,
  meta: PageMeta | undefined,
  viewportSize: { width: number; height: number }
): number {
  if (!meta) return 1;
  if (typeof mode === "number") return mode;
  if (mode === "fit-width") {
    const availW = Math.max(240, viewportSize.width - 48);
    return Math.min(2.2, Math.max(0.4, availW / meta.baseWidth));
  }
  if (mode === "fit-page") {
    const availW = Math.max(240, viewportSize.width - 48);
    const availH = Math.max(260, viewportSize.height - 40);
    return Math.min(
      2.2,
      Math.max(0.4, Math.min(availW / meta.baseWidth, availH / meta.baseHeight))
    );
  }
  return Number(mode) / 100;
}

function PdfPageCanvas({
  doc,
  pageNumber,
  scale,
  isVisible,
  registerNode,
}: {
  doc: PDFDocumentProxy;
  pageNumber: number;
  scale: number;
  isVisible: boolean;
  registerNode: (pageNumber: number, el: HTMLDivElement | null) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rendered, setRendered] = useState(false);
  const [dim, setDim] = useState<{ w: number; h: number }>({ w: 612, h: 792 });

  useEffect(() => {
    let cancelled = false;
    let activeTask: RenderTask | null = null;

    async function draw() {
      const page = await doc.getPage(pageNumber);
      if (cancelled) return;
      const viewport = page.getViewport({ scale });
      const cssW = Math.max(100, Math.round(viewport.width));
      const cssH = Math.max(100, Math.round(viewport.height));
      setDim({ w: cssW, h: cssH });

      if (!isVisible) return;
      const canvas = canvasRef.current;
      if (!canvas) return;

      const dpr =
        typeof window !== "undefined"
          ? Math.min(window.devicePixelRatio || 1, 2.5)
          : 1;

      canvas.width = Math.max(1, Math.floor(cssW * dpr));
      canvas.height = Math.max(1, Math.floor(cssH * dpr));
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;

      activeTask = page.render({
        canvas,
        viewport,
        transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
      });

      await activeTask.promise;
      if (!cancelled) {
        setRendered(true);
      }
    }

    draw().catch(() => {
      // Cancelled during fast zoom/scroll transitions is expected
    });

    return () => {
      cancelled = true;
      try {
        activeTask?.cancel();
      } catch {
        // Ignore cancel errors
      }
    };
  }, [doc, isVisible, pageNumber, scale]);

  return (
    <div
      ref={(el) => registerNode(pageNumber, el)}
      data-pdf-page={pageNumber}
      style={{ width: dim.w, height: dim.h }}
      className="os-pdf-page-surface relative mx-auto shrink-0 overflow-hidden rounded-[4px]"
    >
      {!rendered && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[var(--fill)] animate-pulse"
        />
      )}
      <canvas
        ref={canvasRef}
        aria-label={`Resume page ${pageNumber}`}
        className="block"
      />
    </div>
  );
}

function PdfThumbnailCanvas({
  doc,
  pageNumber,
  active,
  onSelect,
}: {
  doc: PDFDocumentProxy;
  pageNumber: number;
  active: boolean;
  onSelect: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    let task: RenderTask | null = null;

    async function renderThumb() {
      const page = await doc.getPage(pageNumber);
      if (cancelled || !canvasRef.current) return;
      const baseVp = page.getViewport({ scale: 1 });
      const scale = 104 / baseVp.width;
      const vp = page.getViewport({ scale });
      const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1;
      const canvas = canvasRef.current;
      canvas.width = Math.floor(vp.width * dpr);
      canvas.height = Math.floor(vp.height * dpr);
      canvas.style.width = `${Math.round(vp.width)}px`;
      canvas.style.height = `${Math.round(vp.height)}px`;

      task = page.render({
        canvas,
        viewport: vp,
        transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
      });
      await task.promise;
    }

    renderThumb().catch(() => {
      // Ignore canceled thumbnail renders
    });

    return () => {
      cancelled = true;
      try {
        task?.cancel();
      } catch {
        // Ignore
      }
    };
  }, [doc, pageNumber]);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`Jump to page ${pageNumber}`}
      aria-current={active ? "page" : undefined}
      className={`os-focus-ring flex w-full flex-col items-center gap-1.5 rounded-[8px] p-2 transition-colors ${
        active
          ? "bg-[var(--accent)]/20 ring-1 ring-[var(--accent)]"
          : "hover:bg-[var(--fill)]"
      }`}
    >
      <div className="os-pdf-page-surface overflow-hidden rounded-[3px]">
        <canvas ref={canvasRef} className="block" />
      </div>
      <span className="text-[11px] font-medium tabular-nums text-[var(--text-2)]">
        {pageNumber}
      </span>
    </button>
  );
}

/**
 * In-OS PDF Viewer powered by dynamically loaded pdfjs-dist with retina canvas rendering,
 * thumbnail sidebar, direct page jump, zoom presets, print via hidden iframe, and embedded fallback.
 */
export default function ResumeApp() {
  const isMobileOS = useIsMobileOS();
  const windows = useOSStore((s) => s.windows);
  const focusedWindowId = useOSStore((s) => s.focusedWindowId);
  const closeWindow = useOSStore((s) => s.closeWindow);
  const closeMobileApp = useOSStore((s) => s.closeMobileApp);

  const [status, setStatus] = useState<"loading" | "ready" | "embed-fallback" | "error">(
    "loading"
  );
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [pageMetas, setPageMetas] = useState<PageMeta[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageInput, setPageInput] = useState<string>("1");
  const [visiblePages, setVisiblePages] = useState<Set<number>>(() => new Set([1]));
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [zoomMode, setZoomMode] = useState<ZoomPreset | number>("fit-width");
  const [viewerSize, setViewerSize] = useState<{ width: number; height: number }>({
    width: 780,
    height: 540,
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const pageNodesRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pinchStartRef = useRef<{ dist: number; startScale: number } | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Dynamically load pdfjs-dist ONLY after window mounts
  useEffect(() => {
    let destroyed = false;
    let loadingTask: { promise: Promise<PDFDocumentProxy>; destroy: () => Promise<void> } | null =
      null;

    async function loadPdf() {
      try {
        setStatus("loading");
        const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");
        if (destroyed) return;

        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        loadingTask = pdfjsLib.getDocument({ url: profile.resumeUrl });
        const doc = await loadingTask.promise;
        if (destroyed) {
          void loadingTask.destroy();
          return;
        }

        const metas: PageMeta[] = [];
        for (let p = 1; p <= doc.numPages; p += 1) {
          const page = await doc.getPage(p);
          const vp = page.getViewport({ scale: 1 });
          metas.push({
            pageNumber: p,
            baseWidth: vp.width,
            baseHeight: vp.height,
          });
        }
        if (destroyed) return;

        setPdfDoc(doc);
        setPageMetas(metas);
        setCurrentPage(1);
        setPageInput("1");
        setVisiblePages(new Set([1, Math.min(2, doc.numPages)]));
        setStatus("ready");
      } catch {
        if (!destroyed) {
          setStatus("embed-fallback");
        }
      }
    }

    void loadPdf();

    return () => {
      destroyed = true;
      if (loadingTask) {
        void loadingTask.destroy();
      }
    };
  }, []);

  // Measure scroll viewport for Fit Width / Fit Page
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const update = () => {
      setViewerSize({
        width: el.clientWidth || 720,
        height: el.clientHeight || 500,
      });
    };
    update();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }

    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [status, sidebarOpen]);

  // Lazily mark scrolled-into-view PDF pages
  useEffect(() => {
    const root = scrollContainerRef.current;
    if (!root || typeof IntersectionObserver === "undefined" || pageMetas.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        setVisiblePages((prev) => {
          const next = new Set(prev);
          let changed = false;
          for (const entry of entries) {
            const p = Number(entry.target.getAttribute("data-pdf-page"));
            if (!p) continue;
            if (entry.isIntersecting && !next.has(p)) {
              next.add(p);
              changed = true;
            }
            if (entry.isIntersecting && entry.intersectionRatio > 0.45) {
              setCurrentPage(p);
              setPageInput(String(p));
            }
          }
          return changed ? next : prev;
        });
      },
      { root, rootMargin: "240px 0px", threshold: [0.1, 0.5] }
    );

    pageNodesRef.current.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [pageMetas]);

  const registerPageNode = useCallback((pageNum: number, el: HTMLDivElement | null) => {
    if (el) {
      pageNodesRef.current.set(pageNum, el);
    } else {
      pageNodesRef.current.delete(pageNum);
    }
  }, []);

  const numPages = pageMetas.length || 1;
  const effectiveScale = useMemo(
    () => computeEffectiveScale(zoomMode, pageMetas[currentPage - 1], viewerSize),
    [zoomMode, pageMetas, currentPage, viewerSize]
  );

  const jumpToPage = useCallback(
    (targetPage: number) => {
      const clamped = Math.max(1, Math.min(numPages, targetPage));
      setCurrentPage(clamped);
      setPageInput(String(clamped));
      setVisiblePages((prev) => {
        const next = new Set(prev);
        next.add(clamped);
        return next;
      });
      const node = pageNodesRef.current.get(clamped);
      if (node) {
        node.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [numPages]
  );

  const stepZoom = useCallback(
    (delta: 1 | -1) => {
      const cur = effectiveScale;
      if (delta > 0) {
        const next = ZOOM_STEPS.find((z) => z > cur + 0.04) ?? 2;
        setZoomMode(next);
      } else {
        const reversed = [...ZOOM_STEPS].reverse();
        const next = reversed.find((z) => z < cur - 0.04) ?? 0.5;
        setZoomMode(next);
      }
    },
    [effectiveScale]
  );

  const handleCloseViewer = useCallback(() => {
    if (isMobileOS) {
      closeMobileApp();
      return;
    }
    const win = windows.find((w) => w.appId === "resume");
    if (win) closeWindow(win.id);
  }, [closeMobileApp, closeWindow, isMobileOS, windows]);

  // Keyboard shortcuts
  const isResumeFocused = useMemo(() => {
    if (isMobileOS) return true;
    const focused = windows.find((w) => w.id === focusedWindowId);
    return focused?.appId === "resume" && !focused.minimized;
  }, [focusedWindowId, isMobileOS, windows]);

  useEffect(() => {
    if (!isResumeFocused) return;

    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const inInput = target.tagName === "INPUT" || target.tagName === "SELECT";

      if (e.key === "Escape") {
        e.preventDefault();
        handleCloseViewer();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && (e.key === "+" || e.key === "=")) {
        e.preventDefault();
        stepZoom(1);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "-") {
        e.preventDefault();
        stepZoom(-1);
        return;
      }

      if (inInput) return;

      if (e.key === "PageDown" || e.key === "ArrowRight") {
        e.preventDefault();
        jumpToPage(currentPage + 1);
      } else if (e.key === "PageUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        jumpToPage(currentPage - 1);
      } else if (e.key === "ArrowDown") {
        if (numPages > 1) {
          e.preventDefault();
          jumpToPage(currentPage + 1);
        }
      } else if (e.key === "ArrowUp") {
        if (numPages > 1) {
          e.preventDefault();
          jumpToPage(currentPage - 1);
        }
      } else if (e.key === "Home") {
        e.preventDefault();
        jumpToPage(1);
      } else if (e.key === "End") {
        e.preventDefault();
        jumpToPage(numPages);
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [currentPage, handleCloseViewer, isResumeFocused, jumpToPage, numPages, stepZoom]);

  const handlePageInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    setPageInput(e.target.value);
  };

  const handlePageInputCommit = (e?: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e && e.key !== "Enter") return;
    const parsed = Number.parseInt(pageInput, 10);
    if (Number.isFinite(parsed)) {
      jumpToPage(parsed);
    } else {
      setPageInput(String(currentPage));
    }
  };

  const handlePrint = () => {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.opacity = "0";
    iframe.style.pointerEvents = "none";
    iframe.title = "Print resume";
    iframe.src = profile.resumeUrl;
    iframe.onload = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        showToast("Use Download to print PDF");
      }
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 60_000);
    };
    document.body.appendChild(iframe);
  };

  const handleCopyLink = async () => {
    const absoluteUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${profile.resumeUrl}`
        : profile.resumeUrl;
    try {
      await navigator.clipboard.writeText(absoluteUrl);
      showToast("Link copied");
    } catch {
      showToast("Copy unavailable");
    }
  };

  // Pinch-to-zoom & horizontal page swipe handlers on touch
  const handleTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartRef.current = {
        dist: Math.hypot(dx, dy),
        startScale: effectiveScale,
      };
      swipeStartRef.current = null;
      return;
    }
    if (e.touches.length === 1 && isMobileOS) {
      swipeStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
    }
  };

  const handleTouchMove = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (pinchStartRef.current.dist > 10) {
        const nextScale = Math.min(
          2,
          Math.max(0.5, pinchStartRef.current.startScale * (dist / pinchStartRef.current.dist))
        );
        setZoomMode(Math.round(nextScale * 20) / 20);
      }
    }
  };

  const handleTouchEnd = (e: ReactTouchEvent<HTMLDivElement>) => {
    pinchStartRef.current = null;
    if (swipeStartRef.current && e.changedTouches.length === 1 && isMobileOS && numPages > 1) {
      const dx = e.changedTouches[0].clientX - swipeStartRef.current.x;
      const dy = e.changedTouches[0].clientY - swipeStartRef.current.y;
      if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        jumpToPage(dx < 0 ? currentPage + 1 : currentPage - 1);
      }
    }
    swipeStartRef.current = null;
  };

  const selectValue = typeof zoomMode === "string" ? zoomMode : String(Math.round(zoomMode * 100));

  const toolbarContent = (
    <div
      role="toolbar"
      aria-label="PDF Viewer controls"
      className={`os-sidebar flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-1.5 ${
        isMobileOS ? "border-r-0 border-t" : "border-r-0 border-b"
      } border-[var(--separator)]`}
    >
      {/* Left: Thumbnails + Page Indicator */}
      <div className="flex items-center gap-1.5">
        {!isMobileOS && (
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label={sidebarOpen ? "Hide page thumbnails" : "Show page thumbnails"}
            aria-pressed={sidebarOpen}
            className="os-btn-secondary os-focus-ring inline-flex h-7 w-7 items-center justify-center p-0"
          >
            <PanelLeft size={14} aria-hidden="true" />
          </button>
        )}

        <div className="flex items-center gap-1 text-[12px]">
          <button
            type="button"
            onClick={() => jumpToPage(currentPage - 1)}
            disabled={currentPage <= 1}
            aria-label="Previous page"
            className="os-btn-secondary os-focus-ring inline-flex h-7 w-7 items-center justify-center p-0"
          >
            <ChevronLeft size={14} aria-hidden="true" />
          </button>

          <div className="inline-flex items-center gap-1 px-1 tabular-nums text-[var(--text)]">
            <input
              type="number"
              min={1}
              max={numPages}
              value={pageInput}
              onChange={handlePageInputChange}
              onBlur={() => handlePageInputCommit()}
              onKeyDown={handlePageInputCommit}
              aria-label="Current page number"
              className="os-input h-6 w-10 text-center text-[12px] px-1"
            />
            <span className="text-[var(--text-2)] whitespace-nowrap">
              of {numPages}
            </span>
          </div>

          <button
            type="button"
            onClick={() => jumpToPage(currentPage + 1)}
            disabled={currentPage >= numPages}
            aria-label="Next page"
            className="os-btn-secondary os-focus-ring inline-flex h-7 w-7 items-center justify-center p-0"
          >
            <ChevronRight size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Center: Zoom Controls */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => stepZoom(-1)}
          aria-label="Zoom out"
          className="os-btn-secondary os-focus-ring inline-flex h-7 w-7 items-center justify-center p-0"
        >
          <ZoomOut size={13} aria-hidden="true" />
        </button>

        <select
          value={selectValue}
          onChange={(e) => {
            const val = e.target.value;
            if (val === "fit-width" || val === "fit-page") {
              setZoomMode(val);
            } else {
              setZoomMode(Number(val) / 100);
            }
          }}
          aria-label="Zoom preset"
          className="os-input h-7 px-2 text-[12px] cursor-pointer"
        >
          <option value="fit-width">Fit Width</option>
          <option value="fit-page">Fit Page</option>
          <option value="50">50%</option>
          <option value="75">75%</option>
          <option value="100">100%</option>
          <option value="150">150%</option>
          <option value="200">200%</option>
          {!["fit-width", "fit-page", "50", "75", "100", "150", "200"].includes(
            selectValue
          ) && <option value={selectValue}>{selectValue}%</option>}
        </select>

        <button
          type="button"
          onClick={() => stepZoom(1)}
          aria-label="Zoom in"
          className="os-btn-secondary os-focus-ring inline-flex h-7 w-7 items-center justify-center p-0"
        >
          <ZoomIn size={13} aria-hidden="true" />
        </button>
      </div>

      {/* Right: Download, Print, Copy Link */}
      <div className="flex items-center gap-1.5">
        <a
          href={profile.resumeUrl}
          download={profile.resumeFilename}
          onClick={() => showToast("Downloaded")}
          className="os-btn-primary os-focus-ring inline-flex h-7 items-center gap-1.5 px-2.5 text-[12px]"
        >
          <Download size={12} aria-hidden="true" />
          <span>Download</span>
        </a>

        {!isMobileOS && (
          <button
            type="button"
            onClick={handlePrint}
            aria-label="Print resume"
            className="os-btn-secondary os-focus-ring inline-flex h-7 items-center gap-1 px-2.5 text-[12px]"
          >
            <Printer size={12} aria-hidden="true" />
            <span className="hidden sm:inline">Print</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => void handleCopyLink()}
          aria-label="Copy resume link"
          className="os-btn-secondary os-focus-ring inline-flex h-7 items-center gap-1 px-2.5 text-[12px]"
        >
          <Copy size={12} aria-hidden="true" />
          <span className="hidden sm:inline">Copy link</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-[var(--bg)] text-[var(--text)]">
      {!isMobileOS && toolbarContent}

      {/* Main Viewer Area */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {!isMobileOS && sidebarOpen && status === "ready" && pdfDoc && (
          <aside
            aria-label="PDF page thumbnails"
            className="os-sidebar os-scroll w-36 shrink-0 overflow-y-auto p-2 space-y-2"
          >
            <p className="os-sidebar-header px-1">Thumbnails</p>
            {pageMetas.map((meta) => (
              <PdfThumbnailCanvas
                key={meta.pageNumber}
                doc={pdfDoc}
                pageNumber={meta.pageNumber}
                active={currentPage === meta.pageNumber}
                onSelect={() => jumpToPage(meta.pageNumber)}
              />
            ))}
          </aside>
        )}

        {/* Scrollable PDF Canvas Viewport */}
        <div
          ref={scrollContainerRef}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="os-scroll flex-1 min-w-0 overflow-auto p-4 sm:p-6 bg-[var(--bg)]"
        >
          {status === "loading" && (
            <div
              role="status"
              aria-label="Loading PDF Viewer"
              className="mx-auto max-w-[612px] space-y-4"
            >
              <div className="os-card h-[540px] w-full animate-pulse p-6 space-y-4">
                <div className="h-6 w-48 rounded bg-[var(--fill-hover)]" />
                <div className="h-3 w-72 rounded bg-[var(--fill)]" />
                <div className="h-3 w-full rounded bg-[var(--fill)]" />
                <div className="h-3 w-5/6 rounded bg-[var(--fill)]" />
              </div>
            </div>
          )}

          {status === "ready" && pdfDoc && (
            <div className="flex flex-col items-center gap-5 pb-4">
              {pageMetas.map((meta) => (
                <PdfPageCanvas
                  key={meta.pageNumber}
                  doc={pdfDoc}
                  pageNumber={meta.pageNumber}
                  scale={effectiveScale}
                  isVisible={visiblePages.has(meta.pageNumber)}
                  registerNode={registerPageNode}
                />
              ))}
            </div>
          )}

          {status === "embed-fallback" && (
            <div className="flex h-full min-h-[380px] flex-col gap-3">
              <object
                data={profile.resumeUrl}
                type="application/pdf"
                aria-label={`${profile.resumeFilename} fallback preview`}
                className="os-card w-full flex-1 min-h-[360px]"
              >
                <iframe
                  src={profile.resumeUrl}
                  title={`${profile.resumeFilename} fallback frame`}
                  className="w-full h-full min-h-[360px] border-0"
                />
                <div className="flex h-full flex-col items-center justify-center p-6 text-center space-y-3">
                  <AlertCircle
                    size={28}
                    className="text-[var(--text-2)]"
                    aria-hidden="true"
                  />
                  <p className="text-[14px] font-semibold text-[var(--text)]">
                    Inline PDF preview is unavailable in this browser
                  </p>
                  <p className="text-[12px] text-[var(--text-2)]">
                    Download {profile.resumeFilename} directly below.
                  </p>
                  <a
                    href={profile.resumeUrl}
                    download={profile.resumeFilename}
                    onClick={() => showToast("Downloaded")}
                    className="os-btn-primary os-focus-ring inline-flex items-center gap-1.5 px-4 py-1.5"
                  >
                    <Download size={13} aria-hidden="true" />
                    Download PDF
                  </a>
                </div>
              </object>
            </div>
          )}

          {status === "error" && (
            <div className="os-card mx-auto max-w-md p-6 text-center space-y-3">
              <AlertCircle
                size={28}
                className="mx-auto text-[var(--error)]"
                aria-hidden="true"
              />
              <p className="text-[14px] font-semibold text-[var(--text)]">
                Could not display {profile.resumeFilename}
              </p>
              <a
                href={profile.resumeUrl}
                download={profile.resumeFilename}
                onClick={() => showToast("Downloaded")}
                className="os-btn-primary os-focus-ring inline-flex items-center gap-1.5 px-4 py-1.5"
              >
                <Download size={13} aria-hidden="true" />
                Download PDF
              </a>
            </div>
          )}
        </div>
      </div>

      {isMobileOS && toolbarContent}

      {/* Inline Action Toast ("Downloaded" / "Link copied") */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="os-popover pointer-events-none absolute right-4 bottom-16 sm:bottom-4 z-30 inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-[var(--text)]"
        >
          <Check size={13} className="text-[var(--success)]" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
