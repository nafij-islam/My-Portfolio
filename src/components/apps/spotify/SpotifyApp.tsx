"use client";

import { Headphones } from "lucide-react";

import { AppIcon } from "@/components/os/AppIcons";
import { profile } from "@/data/profile";

export default function SpotifyApp() {
  return (
    <div className="flex h-full min-h-0 flex-col items-center justify-center bg-[var(--bg)] p-6 text-center text-[var(--text)]">
      <div className="max-w-xs space-y-4">
        <div className="mx-auto flex h-24 w-24 items-center justify-center">
          <AppIcon id="spotify" size={128} className="h-24 w-24" />
        </div>

        <div className="space-y-1.5">
          <span className="os-tag inline-flex items-center gap-1.5">
            <Headphones size={11} className="text-[var(--text-2)]" aria-hidden="true" />
            Coding Focus
          </span>
          <h2 className="text-[18px] font-semibold text-[var(--text)]">
            Music &amp; Focus
          </h2>
          <p className="text-[13px] leading-relaxed text-[var(--text-2)]">
            Deep-work playlists that keep builds shipping smoothly. Opens
            Spotify externally with zero background audio on this site.
          </p>
        </div>

        <a
          href={profile.spotifyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="os-btn-primary os-focus-ring inline-flex min-h-[34px] items-center justify-center px-4 py-1.5"
        >
          Open Spotify Profile
        </a>
      </div>
    </div>
  );
}
