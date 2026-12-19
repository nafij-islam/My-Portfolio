"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Palette,
  ShoppingBag,
  Globe,
  Database,
  Cpu,
  type LucideIcon,
} from "lucide-react";
import { skillCategories, type SkillIconName } from "@/data/skills";

const skillIconMap: Record<SkillIconName, LucideIcon> = {
  palette: Palette,
  database: Database,
  "shopping-bag": ShoppingBag,
  globe: Globe,
  cpu: Cpu,
};

export const SkillsSection = () => {
  const [activeTab, setActiveTab] = useState<string>("all");

  const displayedCategories =
    activeTab === "all"
      ? skillCategories
      : skillCategories.filter((cat) => cat.id === activeTab);

  return (
    <section className="section-padding relative">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <span className="text-[12px] font-semibold text-[var(--text-2)] mb-3 block">
            Technical Expertise
          </span>
          <h2 className="text-[20px] font-semibold mb-3 text-[var(--text)]">
            Skills & Technologies
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            A comprehensive suite of modern full-stack development, e-commerce engineering, and no-code SaaS capabilities.
          </p>
        </motion.div>

        {/* Category Tabs */}
        <div className="flex flex-wrap items-center justify-center gap-2 md:gap-3 mb-12">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-4 py-1.5 rounded-[6px] text-[13px] font-medium transition-colors ${
              activeTab === "all"
                ? "bg-[var(--accent)] text-primary-foreground"
                : "bg-[var(--fill)] text-[var(--text-2)] hover:text-[var(--text)]"
            }`}
          >
            All Skills
          </button>
          {skillCategories.map((cat) => {
            const Icon = skillIconMap[cat.icon];
            return (
              <button
                key={cat.id}
                onClick={() => setActiveTab(cat.id)}
                className={`px-4 py-1.5 rounded-[6px] text-[13px] font-medium transition-colors flex items-center gap-2 ${
                  activeTab === cat.id
                    ? "bg-[var(--accent)] text-primary-foreground"
                    : "bg-[var(--fill)] text-[var(--text-2)] hover:text-[var(--text)]"
                }`}
              >
                <Icon size={15} />
                <span>{cat.name.split(" ")[0]}</span>
              </button>
            );
          })}
        </div>

        {/* Categories Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          <AnimatePresence mode="popLayout">
            {displayedCategories.map((category) => {
              const Icon = skillIconMap[category.icon];
              return (
                <motion.div
                  key={category.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.4 }}
                  className="os-card p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-[8px] bg-[var(--fill)] flex items-center justify-center">
                        <Icon className="text-[var(--text)]" size={20} />
                      </div>
                      <div>
                        <h3 className="font-semibold text-[15px] text-[var(--text)]">{category.name}</h3>
                        <p className="text-[12px] text-[var(--text-2)] line-clamp-1">
                          {category.description}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-4 my-5">
                      {category.skills.map((skill) => (
                        <div key={skill.name}>
                          <div className="flex justify-between items-center text-[13px] mb-1.5">
                            <span className="font-medium text-[var(--text)]">
                              {skill.name}
                            </span>
                            <span className="text-[12px] text-[var(--text-2)] font-medium tabular-nums">
                              {skill.level}%
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-[var(--fill)] overflow-hidden mb-2">
                            <motion.div
                              initial={{ width: 0 }}
                              whileInView={{ width: `${skill.level}%` }}
                              viewport={{ once: true }}
                              transition={{ duration: 0.8, delay: 0.1 }}
                              className="h-full rounded-full bg-[var(--accent)]"
                            />
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {skill.tags.map((tag) => (
                              <span key={tag} className="os-tag font-sans">
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};
