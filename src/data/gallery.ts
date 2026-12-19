import rawGalleryPhotos from "./gallery.generated.json";

export interface GalleryPhoto {
  id: string;
  thumb: string;
  medium: string;
  full: string;
  width: number;
  height: number;
  blur: string;
  alt: string;
  // TODO: add captions and collections
  caption?: string;
  collection?: string;
  takenAt?: string;
}

interface GeneratedGalleryRecord {
  id: string;
  thumb: string;
  medium: string;
  full: string;
  width: number;
  height: number;
  blur: string;
  alt: string;
  caption?: string;
  collection?: string;
  takenAt?: string;
}

// TODO: add captions and collections
export const galleryPhotos: GalleryPhoto[] = (
  rawGalleryPhotos as GeneratedGalleryRecord[]
).map((item) => ({
  id: item.id,
  thumb: item.thumb,
  medium: item.medium,
  full: item.full,
  width: item.width,
  height: item.height,
  blur: item.blur,
  alt: item.alt,
  ...(item.caption ? { caption: item.caption } : {}),
  ...(item.collection ? { collection: item.collection } : {}),
  ...(item.takenAt ? { takenAt: item.takenAt } : {}),
}));

export const galleryCollections: string[] = Array.from(
  new Set(
    galleryPhotos
      .map((photo) => photo.collection?.trim())
      .filter((value): value is string => Boolean(value))
  )
);
