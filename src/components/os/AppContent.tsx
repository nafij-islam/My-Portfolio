"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { AppErrorBoundary } from "@/components/os/AppErrorBoundary";
import type { OSAppId } from "@/store/os-store";

function AppSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading application"
      className="p-6 space-y-4 bg-[var(--bg)]"
    >
      <div className="h-5 w-40 rounded-md bg-[var(--fill-hover)]" />
      <div className="h-3 w-64 rounded-md bg-[var(--fill)]" />
      <div className="grid grid-cols-2 gap-3 pt-2">
        <div className="h-24 rounded-[10px] bg-[var(--fill)]" />
        <div className="h-24 rounded-[10px] bg-[var(--fill)]" />
      </div>
    </div>
  );
}

const APP_COMPONENTS: Record<OSAppId, ComponentType> = {
  finder: dynamic(() => import("@/components/apps/finder/FinderApp"), {
    loading: () => <AppSkeleton />,
    ssr: false,
  }),
  launchpad: dynamic(() => import("@/components/apps/services/ServicesApp"), {
    loading: () => <AppSkeleton />,
    ssr: false,
  }),
  notes: dynamic(() => import("@/components/apps/about/AboutApp"), {
    loading: () => <AppSkeleton />,
    ssr: false,
  }),
  messages: dynamic(() => import("@/components/apps/assistant/AssistantApp"), {
    loading: () => <AppSkeleton />,
    ssr: false,
  }),
  mail: dynamic(() => import("@/components/apps/mail/MailApp"), {
    loading: () => <AppSkeleton />,
    ssr: false,
  }),
  photos: dynamic(() => import("@/components/apps/projects/ProjectsApp"), {
    loading: () => <AppSkeleton />,
    ssr: false,
  }),
  spotify: dynamic(() => import("@/components/apps/spotify/SpotifyApp"), {
    loading: () => <AppSkeleton />,
    ssr: false,
  }),
  calendar: dynamic(() => import("@/components/apps/calendar/CalendarApp"), {
    loading: () => <AppSkeleton />,
    ssr: false,
  }),
  preview: dynamic(() => import("@/components/apps/preview/PreviewApp"), {
    loading: () => <AppSkeleton />,
    ssr: false,
  }),
  terminal: dynamic(() => import("@/components/apps/terminal/TerminalApp"), {
    loading: () => <AppSkeleton />,
    ssr: false,
  }),
  settings: dynamic(() => import("@/components/apps/settings/SettingsApp"), {
    loading: () => <AppSkeleton />,
    ssr: false,
  }),
  linkedin: function LinkedInNoop() {
    return null;
  },
  trash: dynamic(() => import("@/components/apps/trash/TrashApp"), {
    loading: () => <AppSkeleton />,
    ssr: false,
  }),
  resume: dynamic(() => import("@/components/apps/resume/ResumeApp"), {
    loading: () => <AppSkeleton />,
    ssr: false,
  }),
  guide: dynamic(() => import("@/components/apps/guide/GuideApp"), {
    loading: () => <AppSkeleton />,
    ssr: false,
  }),
  weather: dynamic(() => import("@/components/apps/weather/WeatherApp"), {
    loading: () => <AppSkeleton />,
    ssr: false,
  }),
  clock: dynamic(() => import("@/components/apps/clock/ClockApp"), {
    loading: () => <AppSkeleton />,
    ssr: false,
  }),
};

interface AppContentProps {
  appId: OSAppId;
}

export function AppContent({ appId }: AppContentProps) {
  const Component = APP_COMPONENTS[appId];
  return (
    <AppErrorBoundary key={appId} appId={appId}>
      <Component />
    </AppErrorBoundary>
  );
}
