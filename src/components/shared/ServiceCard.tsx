import { Code2, Database, Globe, ShoppingBag, type LucideIcon } from "lucide-react";
import type { HeroServiceIcon } from "@/data/services";
import { cn } from "@/lib/utils";

const iconMap: Record<HeroServiceIcon, LucideIcon> = {
  code: Code2,
  database: Database,
  "shopping-bag": ShoppingBag,
  globe: Globe,
};

interface ServiceCardProps {
  title: string;
  subtitle: string;
  icon: HeroServiceIcon;
  className?: string;
}

/**
 * Reusable compact service card for showcasing core capabilities.
 */
export function ServiceCard({ title, subtitle, icon, className }: ServiceCardProps) {
  const Icon = iconMap[icon];

  return (
    <div
      className={cn(
        "flex items-center gap-3.5 px-4 py-3.5 rounded-xl glass border border-border/60 hover:border-primary/40 transition-colors duration-200",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0"
      >
        <Icon className="text-primary" size={20} />
      </div>
      <div className="min-w-0 text-left">
        <h3 className="font-semibold text-sm text-foreground leading-snug">
          {title}
        </h3>
        <p className="text-xs text-muted-foreground leading-snug mt-0.5">
          {subtitle}
        </p>
      </div>
    </div>
  );
}
