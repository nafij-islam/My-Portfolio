// To replace any icon, change the path here and add the new file to /public/icon

import {
  FILE_ICONS,
  getFileIconPath,
  type FileIconId,
  type FileIconPaths,
} from "@/components/os/file-icons";
import { profile } from "@/data/profile";

export { FILE_ICONS, getFileIconPath, type FileIconId, type FileIconPaths };

export type OSAppId =
  | "finder"
  | "launchpad"
  | "notes"
  | "messages"
  | "mail"
  | "photos"
  | "spotify"
  | "calendar"
  | "preview"
  | "terminal"
  | "settings"
  | "linkedin"
  | "trash"
  | "resume"
  | "guide"
  | "weather"
  | "clock";

export interface AppRegistryEntry {
  id: OSAppId;
  title: string;
  /** Default 256x256 WebP icon path (Dock & compact surfaces) */
  icon: string;
  /** High-resolution 512x512 WebP icon path (large cards & sheets) */
  largeIcon?: string;
  /** Position in Dock (1-based left-to-right); -1 means hidden from Dock */
  dockOrder: number;
  opensWindow: boolean;
  externalUrl?: string;
  description: string;
  separatorBefore?: boolean;
}

export const APP_REGISTRY: ReadonlyArray<AppRegistryEntry> = [
  {
    id: "finder",
    title: "Finder",
    icon: "/icon/256/finder.webp",
    largeIcon: "/icon/512/finder.webp",
    dockOrder: 1,
    opensWindow: true,
    description: "Browse my files, Resume.pdf, Case Studies, and Certificates.",
  },
  {
    id: "launchpad",
    title: "Services",
    icon: "/icon/256/launchpad.webp",
    largeIcon: "/icon/512/launchpad.webp",
    dockOrder: 2,
    opensWindow: true,
    description: "Explore a Launchpad grid of my 6 development services.",
  },
  {
    id: "notes",
    title: "About",
    icon: "/icon/256/notes.webp",
    largeIcon: "/icon/512/notes.webp",
    dockOrder: 3,
    opensWindow: true,
    description: "About me notes covering bio, skills, experience, and education.",
  },
  {
    id: "messages",
    title: "Assistant",
    icon: "/icon/256/messages.webp",
    largeIcon: "/icon/512/messages.webp",
    dockOrder: 4,
    opensWindow: true,
    description: "My AI voice & text assistant representing me, styled like iMessage.",
  },
  {
    id: "mail",
    title: "Contact",
    icon: "/icon/256/mail.webp",
    largeIcon: "/icon/512/mail.webp",
    dockOrder: 5,
    opensWindow: true,
    description: "Compose a project message via Web3Forms or reach out directly.",
  },
  {
    id: "photos",
    title: "Projects",
    icon: "/icon/256/photos.webp",
    largeIcon: "/icon/512/photos.webp",
    dockOrder: 6,
    opensWindow: true,
    description:
      "Project gallery with case studies (Move Store, The Ball Hall, Timeless Media Box, Try Nurova, Catch 'Em Claw Arcade, OneMat).",
  },
  {
    id: "spotify",
    title: "Music",
    icon: "/icon/256/spotify.webp",
    largeIcon: "/icon/512/spotify.webp",
    dockOrder: 7,
    opensWindow: true,
    externalUrl: profile.spotifyUrl,
    description: "Opens a window linking to my Spotify profile (no audio playback).",
  },
  {
    id: "calendar",
    title: "Calendar",
    icon: "/icon/256/calendar.webp",
    largeIcon: "/icon/512/calendar.webp",
    dockOrder: 8,
    opensWindow: true,
    externalUrl: profile.bookingUrl,
    description:
      "Interactive macOS-style Calendar with timezone-aware availability and Book a Call.",
  },
  {
    id: "preview",
    title: "Client Quick View",
    icon: "/icon/256/preview.webp",
    largeIcon: "/icon/512/preview.webp",
    dockOrder: 9,
    opensWindow: true,
    description:
      "30-second client summary: headline, key stats, services, 3 testimonials, and Hire Me actions.",
  },
  {
    id: "terminal",
    title: "Terminal",
    icon: "/icon/256/terminal.webp",
    largeIcon: "/icon/512/terminal.webp",
    dockOrder: 10,
    opensWindow: true,
    description:
      "Command-line interface supporting help, whoami, skills, projects, contact, resume, clear, open <app>, and ai <question>.",
  },
  {
    id: "settings",
    title: "Settings",
    icon: "/icon/256/settings.webp",
    largeIcon: "/icon/512/settings.webp",
    dockOrder: 11,
    opensWindow: true,
    description: "Skills proficiency tab, appearance themes, wallpapers, and Dock settings.",
  },
  {
    id: "linkedin",
    title: "LinkedIn",
    icon: "/icon/256/linkedin.webp",
    largeIcon: "/icon/512/linkedin.webp",
    dockOrder: 12,
    opensWindow: false,
    externalUrl: profile.linkedinUrl,
    description: "Opens my LinkedIn profile in a new tab.",
  },
  {
    id: "trash",
    title: "Trash",
    icon: "/icon/256/trash.webp",
    largeIcon: "/icon/512/trash.webp",
    dockOrder: 13,
    opensWindow: true,
    separatorBefore: true,
    description: "Nothing here, my work is all live — with a hidden easter egg.",
  },
  {
    id: "resume",
    title: "Nafij-Islam-Resume.pdf",
    icon: FILE_ICONS["file-pdf"].icon128,
    largeIcon: FILE_ICONS["file-pdf"].icon256,
    dockOrder: -1,
    opensWindow: true,
    description: "In-OS PDF Viewer for Nafij-Islam-Resume.pdf with zoom, print, and download.",
  },
  {
    id: "guide",
    title: "Portfolio Guide",
    icon: "",
    dockOrder: -1,
    opensWindow: true,
    description: "Keyboard shortcuts and desktop navigation guide.",
  },
  {
    id: "weather",
    title: "Weather",
    icon: "",
    dockOrder: -1,
    opensWindow: true,
    description: "Dhaka hourly and 7-day weather forecast from MET Norway.",
  },
  {
    id: "clock",
    title: "Clock",
    icon: "",
    dockOrder: -1,
    opensWindow: true,
    description: "World Clock comparing Dhaka time with your local timezone.",
  },
];

export const APP_REGISTRY_MAP: Record<OSAppId, AppRegistryEntry> =
  APP_REGISTRY.reduce(
    (acc, entry) => {
      acc[entry.id] = entry;
      return acc;
    },
    {} as Record<OSAppId, AppRegistryEntry>
  );

export const DOCK_APPS: AppRegistryEntry[] = APP_REGISTRY.filter(
  (entry) => entry.dockOrder > 0
).sort((a, b) => a.dockOrder - b.dockOrder);

export const APP_TITLES: Record<OSAppId, string> = APP_REGISTRY.reduce(
  (acc, entry) => {
    acc[entry.id] = entry.title;
    return acc;
  },
  {} as Record<OSAppId, string>
);

export function getAppRegistryEntry(id: OSAppId): AppRegistryEntry {
  return APP_REGISTRY_MAP[id];
}
