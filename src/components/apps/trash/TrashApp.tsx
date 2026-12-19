"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";

import { AppIcon } from "@/components/os/AppIcons";
import { useOSStore } from "@/store/os-store";

const EASTER_EGG_LINES = [
  "Sweep complete: 0 bugs left behind.",
  "Checked archived drafts — all 9 portfolio projects are shipped & live!",
  "Bonus fact: even this Trash icon was compressed under 40 KB WebP.",
  "Clean desk mode active. Ready to build something new?",
];

export default function TrashApp() {
  const openApp = useOSStore((s) => s.openApp);
  const [eggClicks, setEggClicks] = useState(0);

  const eggMessage =
    eggClicks > 0
      ? EASTER_EGG_LINES[(eggClicks - 1) % EASTER_EGG_LINES.length]
      : null;

  return (
    <div className="flex h-full min-h-[210px] flex-col items-center justify-center bg-[var(--bg)] p-6 text-center text-[var(--text)] space-y-4">
      <button
        type="button"
        onClick={() => setEggClicks((c) => c + 1)}
        aria-label="Inspect Trash bin"
        className="os-focus-ring group rounded-[10px] p-2 transition-transform hover:scale-105 active:scale-95"
      >
        <AppIcon id="trash" size={128} className="h-16 w-16" />
      </button>

      <div className="space-y-1.5">
        <p className="text-[15px] font-semibold text-[var(--text)]">
          Nothing here, my work is all live
        </p>
        <p className="text-[13px] text-[var(--text-2)]">
          {eggMessage ?? "Click the bin if you want to double-check for leftovers."}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setEggClicks((c) => c + 1)}
          className="os-btn-secondary os-focus-ring inline-flex items-center gap-1.5 px-3 py-1.5"
        >
          <RotateCcw
            size={12}
            className="text-[var(--text-2)]"
            aria-hidden="true"
          />
          Check Again
        </button>

        <button
          type="button"
          onClick={() => openApp("photos")}
          className="os-btn-primary os-focus-ring px-3 py-1.5"
        >
          View Live Projects
        </button>
      </div>
    </div>
  );
}
