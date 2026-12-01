import Image from "next/image";
import { Code2, ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";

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
      <div className="aspect-square rounded-3xl overflow-hidden glass p-4 glow-soft">
        <div className="relative w-full h-full rounded-2xl overflow-hidden">
          <Image
            src="/Nafij-Islam.png"
            alt="Nafij Islam - Full-Stack Developer, Shopify & Bubble.io Expert"
            fill
            priority={priority}
            sizes={sizes}
            className="object-cover"
          />
        </div>
      </div>

      <div
        aria-hidden="true"
        className="absolute -top-4 -right-4 p-4 glass rounded-2xl motion-safe:animate-float"
      >
        <Code2 className="text-primary" size={32} />
      </div>

      <div
        aria-hidden="true"
        className="absolute -bottom-4 -left-4 p-4 glass rounded-2xl motion-safe:animate-float [animation-delay:1.5s]"
      >
        <ShoppingBag className="text-primary" size={32} />
      </div>
    </div>
  );
}
