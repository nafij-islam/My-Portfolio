// To replace any icon, change the path here and add the new file to /public/icon

export type FileIconId = "file-pdf" | "folder-downloads";

export interface FileIconPaths {
  id: FileIconId;
  icon128: string;
  icon256: string;
}

export const FILE_ICONS: Record<FileIconId, FileIconPaths> = {
  "file-pdf": {
    id: "file-pdf",
    icon128: "/icon/128/file-pdf.webp",
    icon256: "/icon/256/file-pdf.webp",
  },
  "folder-downloads": {
    id: "folder-downloads",
    icon128: "/icon/128/folder-downloads.webp",
    icon256: "/icon/256/folder-downloads.webp",
  },
};

export function getFileIconPath(id: FileIconId, size: 128 | 256 = 128): string {
  return size === 256 ? FILE_ICONS[id].icon256 : FILE_ICONS[id].icon128;
}
