"use client";

import { memo } from "react";
import { getImageProps } from "next/image";
import { useOSStore } from "@/store/os-store";

/**
 * Tiny 24x16 WebP placeholder generated from /public/wallpaper/wallpaper-blur.webp
 * so the background renders instantaneously with zero blank flash.
 */
const WALLPAPER_BLUR_DATA_URL =
  "data:image/webp;base64,UklGRmYAAABXRUJQVlA4IFoAAABQAwCdASoYABAAPpE6mEeloyKhMAgAsBIJYwCdAC0HhSwAAAD+9usmV380XhgkFIXaOpCKatsoE9Yg+EIdFPcQOkKel0BJdJXtCnb6FLH43aOhOcmTUHMAAAA=";

const IMAGE_PROPS = {
  alt: "",
  fill: true,
  priority: true,
  quality: 80,
  sizes: "100vw",
  placeholder: "blur" as const,
  blurDataURL: WALLPAPER_BLUR_DATA_URL,
  className: "object-cover select-none pointer-events-none",
};

/**
 * Fixed, non-draggable, non-animated desktop background layer.
 * Uses CSS classes in globals.css for fallback/gradient wallpapers.
 */
function WallpaperInner() {
  const wallpaper = useOSStore((s) => s.wallpaper);
  const showPhoto = wallpaper === "default";

  const mobileImg = showPhoto
    ? getImageProps({ ...IMAGE_PROPS, src: "/wallpaper/wallpaper-1080-mobile.webp" })
    : null;
  const desktopImg = showPhoto
    ? getImageProps({ ...IMAGE_PROPS, src: "/wallpaper/wallpaper-1920.webp" })
    : null;
  const wideImg = showPhoto
    ? getImageProps({ ...IMAGE_PROPS, src: "/wallpaper/wallpaper-2560.webp" })
    : null;

  return (
    <div
      aria-hidden="true"
      data-wp={wallpaper}
      className="os-wallpaper-fallback pointer-events-none fixed inset-0 z-0 select-none overflow-hidden"
    >
      {showPhoto && mobileImg && desktopImg && wideImg ? (
        <>
          <picture className="pointer-events-none select-none absolute inset-0 block h-full w-full">
            <source
              media="(max-width: 767px)"
              srcSet={mobileImg.props.srcSet}
              sizes="100vw"
            />
            <source
              media="(min-width: 1921px)"
              srcSet={wideImg.props.srcSet}
              sizes="100vw"
            />
            <img
              {...desktopImg.props}
              alt=""
              aria-hidden="true"
              draggable={false}
              onLoad={(event) => {
                event.currentTarget.style.backgroundImage = "none";
              }}
            />
          </picture>
          <div
            aria-hidden="true"
            className="os-wallpaper-scrim pointer-events-none absolute inset-0"
          />
        </>
      ) : null}
    </div>
  );
}

export const Wallpaper = memo(WallpaperInner);
