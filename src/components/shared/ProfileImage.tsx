import Image from "next/image";
import { Code2, ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProfileImageProps {
  priority?: boolean;
  sizes?: string;
  className?: string;
}

/**
 * Shared profile portrait with rounded frame, soft cyan glow, and floating skill badges.
 */
export function ProfileImage({
  priority = false,
  sizes = "(max-width: 767px) 280px, (max-width: 1279px) 340px, 380px",
  className,
}: ProfileImageProps) {
  return (
    <div className={cn("relative w-full mx-auto", className)}>
      <div
        aria-hidden="true"
        className="absolute -inset-2 rounded-[2rem] bg-primary/15 blur-2xl opacity-75 pointer-events-none"
      />

      <div className="relative aspect-square rounded-3xl overflow-hidden glass border border-primary/25 p-3 sm:p-4 shadow-[0_0_45px_-12px_hsl(185_100%_50%/0.28)]">
        <div className="relative w-full h-full rounded-2xl overflow-hidden bg-card">
          <Image
            src="/Nafij-Islam.png"
            alt="Nafij Islam - Full-Stack Developer, Shopify & Bubble.io Expert"
            fill
            priority={priority}
            sizes={sizes}
            className="object-cover object-top"
          />
        </div>
      </div>

      <div
        aria-hidden="true"
        className="absolute -top-2 -right-2 sm:-top-4 sm:-right-4 p-3 sm:p-4 glass border border-primary/20 rounded-2xl shadow-lg motion-safe:animate-float"
      >
        <Code2 className="text-primary w-6 h-6 sm:w-8 sm:h-8" />
      </div>

      <div
        aria-hidden="true"
        className="absolute -bottom-2 -left-2 sm:-bottom-4 sm:-left-4 p-3 sm:p-4 glass border border-primary/20 rounded-2xl shadow-lg motion-safe:animate-float [animation-delay:1.5s]"
      >
        <ShoppingBag className="text-primary w-6 h-6 sm:w-8 sm:h-8" />
      </div>
    </div>
  );
}
