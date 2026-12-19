import { ServiceCard } from "@/components/shared/ServiceCard";
import { heroServices } from "@/data/services";

/**
 * Compact four-card service highlight row positioned directly below the Home hero.
 */
export function WhatIDoSection() {
  return (
    <section className="py-12 md:py-16 border-t border-[var(--separator)] bg-[var(--bg)]">
      <div className="container mx-auto px-6">
        <h2 className="text-[12px] font-semibold text-[var(--text-2)] mb-5">
          What I Do
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {heroServices.map((service) => (
            <ServiceCard
              key={service.id}
              title={service.title}
              subtitle={service.subtitle}
              icon={service.icon}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
