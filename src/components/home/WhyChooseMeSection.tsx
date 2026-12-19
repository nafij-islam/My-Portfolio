"use client";

import { motion } from "framer-motion";
import {
  Star,
  Code2,
  TrendingUp,
  Smartphone,
  Zap,
  MessageSquare,
  type LucideIcon,
} from "lucide-react";
import { valueProps, type ValuePropIconName } from "@/data/services";

const valuePropIconMap: Record<ValuePropIconName, LucideIcon> = {
  sparkles: Star,
  code: Code2,
  "trending-up": TrendingUp,
  smartphone: Smartphone,
  zap: Zap,
  "message-square": MessageSquare,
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
  hidden: { opacity: 0, y: 25 },
  show: { opacity: 1, y: 0 },
};

export const WhyChooseMeSection = () => {
  return (
    <section className="section-padding relative overflow-hidden">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <span className="text-[12px] font-semibold text-[var(--text-2)] mb-3 block">
            Value Proposition
          </span>
          <h2 className="text-[20px] font-semibold mb-3 text-[var(--text)]">
            Why Choose Me?
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Combining technical excellence with commercial awareness to build digital products that succeed in competitive global markets.
          </p>
        </motion.div>

        <motion.div
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8"
        >
          {valueProps.map((prop) => {
            const Icon = valuePropIconMap[prop.icon];
            return (
              <motion.div
                key={prop.id}
                variants={item}
                className="p-8 rounded-2xl glass hover:border-primary/50 transition-all duration-300 group flex flex-col justify-start"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6 group-hover:bg-primary/20 transition-colors">
                  <Icon className="text-primary" size={24} />
                </div>
                <h3 className="text-[16px] font-semibold mb-2 text-[var(--text)]">
                  {prop.title}
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {prop.description}
                </p>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
};
