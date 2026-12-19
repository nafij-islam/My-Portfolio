"use client";

import { motion } from "framer-motion";
import {
  Code2,
  ShoppingBag,
  Palette,
  Database,
  Globe,
  Layers,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { services, type ServiceIconName } from "@/data/services";

const serviceIconMap: Record<ServiceIconName, LucideIcon> = {
  layers: Layers,
  palette: Palette,
  database: Database,
  "shopping-bag": ShoppingBag,
  globe: Globe,
  code: Code2,
};

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const item = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0 },
};

export const ServicesSection = () => {
  return (
    <section className="section-padding bg-card/30">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <span className="text-[12px] font-semibold text-[var(--text-2)] mb-3 block">
            What I Do
          </span>
          <h2 className="text-[20px] font-semibold mb-3 text-[var(--text)]">
            Services I Offer
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            From concept to deployment, I provide end-to-end development services tailored to help businesses scale globally.
          </p>
        </motion.div>

        <motion.div
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8"
        >
          {services.map((service) => {
            const Icon = serviceIconMap[service.icon];
            return (
              <motion.div
                key={service.id}
                variants={item}
                className="os-card-interactive p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-[10px] bg-[var(--fill)] flex items-center justify-center mb-5">
                    <Icon className="text-[var(--text)]" size={24} />
                  </div>
                  <h3 className="text-[16px] font-semibold mb-2 text-[var(--text)]">
                    {service.title}
                  </h3>
                  <p className="text-[var(--text-2)] text-[13px] mb-5 leading-relaxed">
                    {service.description}
                  </p>
                </div>
                <ul className="space-y-2 pt-4 border-t border-[var(--separator)]">
                  {service.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-center gap-2 text-[12px] text-[var(--text-2)]"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-3)]" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </motion.div>
            );
          })}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="text-center mt-12"
        >
          <Link
            href="/contact"
            className="text-[var(--accent)] hover:underline font-medium"
          >
            Discuss Your Project
          </Link>
        </motion.div>
      </div>
    </section>
  );
};
