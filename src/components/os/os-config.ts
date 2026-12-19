import {
  APP_TITLES,
  DOCK_APPS,
  type AppRegistryEntry,
  type OSAppId,
} from "@/components/os/app-registry";
import type { OSAccentId, OSWallpaperId } from "@/store/os-store";

export { APP_TITLES, DOCK_APPS, type AppRegistryEntry };
export type DockAppItem = AppRegistryEntry;

export type DesktopItemKind = "pdf" | "downloads" | "document" | "folder";

export interface DesktopIconItem {
  id: string;
  label: string;
  appId: OSAppId;
  kind: DesktopItemKind;
  finderLocation?: "downloads";
}

export interface AccentPreset {
  id: OSAccentId;
  label: string;
}

export interface WallpaperPreset {
  id: OSWallpaperId;
  label: string;
  subtitle: string;
  kind: "image" | "gradient";
  thumbnailUrl?: string;
}

export const ACCENT_PRESETS: Record<OSAccentId, AccentPreset> = {
  blue: { id: "blue", label: "Blue" },
  purple: { id: "purple", label: "Purple" },
  pink: { id: "pink", label: "Pink" },
  orange: { id: "orange", label: "Orange" },
  green: { id: "green", label: "Green" },
  graphite: { id: "graphite", label: "Graphite" },
};

export const WALLPAPER_OPTIONS: WallpaperPreset[] = [
  {
    id: "default",
    label: "Default",
    subtitle: "macOS dark waves wallpaper",
    kind: "image",
    thumbnailUrl: "/wallpaper/wallpaper-1080-mobile.webp",
  },
  {
    id: "deep-blue",
    label: "Deep Blue",
    subtitle: "Midnight sapphire gradient",
    kind: "gradient",
  },
  {
    id: "purple-dusk",
    label: "Purple Dusk",
    subtitle: "Twilight indigo gradient",
    kind: "gradient",
  },
  {
    id: "dark-graphite",
    label: "Dark Graphite",
    subtitle: "Minimalist carbon slate",
    kind: "gradient",
  },
];

export const DESKTOP_ICONS: DesktopIconItem[] = [
  {
    id: "desktop-resume",
    label: "Resume.pdf",
    appId: "resume",
    kind: "pdf",
  },
  {
    id: "desktop-downloads",
    label: "Downloads",
    appId: "finder",
    kind: "downloads",
    finderLocation: "downloads",
  },
  {
    id: "desktop-hire-me",
    label: "Hire Me",
    appId: "mail",
    kind: "document",
  },
  {
    id: "desktop-projects",
    label: "Projects",
    appId: "photos",
    kind: "folder",
  },
];
