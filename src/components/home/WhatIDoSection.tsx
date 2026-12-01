import { ServiceCard } from "@/components/shared/ServiceCard";
import { heroServices } from "@/data/services";

/**
 * Compact four-card service highlight row positioned directly below the Home hero.
 */
export function WhatIDoSection() {
  return (
    <section className="py-12 md:py-16 bg-card/30">
      <div className="container mx-auto px-6">
        <h2 className="text-primary text-sm font-medium tracking-wider uppercase mb-6">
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
