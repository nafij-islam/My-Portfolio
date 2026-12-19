import Image from "next/image";
import { Code2, ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";
import { profile } from "@/data/profile";

interface ProfileImageProps {
  priority?: boolean;
  sizes?: string;
  className?: string;
}

/**
 * Shared profile portrait matching the About page frame, glow, crop, and floating badges.
 */
export function ProfileImage({
  priority = false,
  sizes = "(max-width: 1023px) 92vw, 45vw",
  className,
}: ProfileImageProps) {
  return (
    <div className={cn("relative w-full", className)}>
      <div className="os-card overflow-hidden p-3">
        <div className="relative w-full h-full rounded-2xl overflow-hidden">
          <Image
            src={profile.avatarUrl}
            alt={profile.avatarAlt}
            fill
            priority={priority}
            placeholder="blur"
            blurDataURL={profile.avatarBlurDataURL}
            sizes={sizes}
            className="object-cover"
          />
        </div>
      </div>

      <div
        aria-hidden="true"
        className="os-card absolute -top-4 -right-4 p-3.5"
      >
        <Code2 className="text-[var(--text)]" size={26} />
      </div>

      <div
        aria-hidden="true"
        className="os-card absolute -bottom-4 -left-4 p-3.5"
      >
        <ShoppingBag className="text-[var(--text)]" size={26} />
      </div>
    </div>
  );
}
