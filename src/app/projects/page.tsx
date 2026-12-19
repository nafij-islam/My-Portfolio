"use client";

import { useEffect, useState } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import {
  projectCategories,
  projects as staticProjects,
  type ProjectItem,
} from "@/data/projects";
import { formatDbProject, type DbProjectRow } from "@/lib/projects";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ExternalLink, Github } from "lucide-react";

export default function Projects() {
  const [allProjects, setAllProjects] = useState<ProjectItem[]>(staticProjects);
  const [selectedCategory, setSelectedCategory] = useState("All");

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    async function loadProjects() {
      try {
        const { data, error } = await supabase
          .from("projects")
          .select("*")
          .order("created_at", { ascending: false });

        if (error) throw error;

        if (data && data.length > 0) {
          const formatted = (data as DbProjectRow[]).map((item) =>
            formatDbProject(item, "Shopify")
          );
          setAllProjects(formatted);
        }
      } catch (err) {
        console.warn("Could not load dynamic projects, using static fallbacks:", err);
      }
    }
    loadProjects();
  }, []);

  const filteredProjects =
    selectedCategory === "All"
      ? allProjects
      : allProjects.filter((p) =>
          p.category.toLowerCase().includes(selectedCategory.toLowerCase())
        );

  return (
    <div className="min-h-screen">
      <Header />
      <main className="pt-24 md:pt-32">
        <section className="section-padding">
          <div className="container mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-center mb-12"
            >
              <span className="text-[12px] font-semibold text-[var(--text-2)] mb-3 block">
                Portfolio Showcase
              </span>
              <h1 className="text-[20px] font-semibold mb-4 text-[var(--text)]">
                Featured Projects
              </h1>
              <p className="text-muted-foreground max-w-2xl mx-auto text-lg leading-relaxed">
                A showcase of international client work spanning Full-Stack Web Applications, high-converting Shopify stores, and scalable Bubble.io SaaS platforms.
              </p>
            </motion.div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center justify-center gap-2 md:gap-3 mb-12">
              {projectCategories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-1.5 rounded-[6px] text-[13px] font-medium transition-colors ${
                    selectedCategory === cat
                      ? "bg-[var(--accent)] text-primary-foreground"
                      : "bg-[var(--fill)] text-[var(--text-2)] hover:text-[var(--text)]"
                  }`}
                >
                  {cat === "All" ? "All Projects" : `${cat} Projects`}
                </button>
              ))}
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              <AnimatePresence mode="popLayout">
                {filteredProjects.map((project) => (
                  <motion.article
                    key={project.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.4 }}
                    className="group rounded-2xl overflow-hidden glass flex flex-col justify-between hover:border-primary/50 transition-all duration-300"
                  >
                    <div>
                      <div className="relative overflow-hidden aspect-video">
                        <Image
                          src={project.image}
                          alt={`Nafij Islam portfolio project – ${project.title}`}
                          fill
                          loading="lazy"
                          sizes="(max-width: 767px) 92vw, (max-width: 1023px) 45vw, 31vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute top-4 left-4">
                          <span className="os-tag bg-black/75 text-white backdrop-blur-sm">
                            {project.category}
                          </span>
                        </div>
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-4 gap-3">
                          {project.liveUrl && project.liveUrl !== "#" && (
                            <a
                              target="_blank"
                              rel="noopener noreferrer"
                              href={project.liveUrl}
                              className="p-2.5 rounded-full bg-[var(--accent)] text-primary-foreground hover:scale-110 transition-transform"
                              aria-label={`View live site for ${project.title}`}
                            >
                              <ExternalLink size={18} />
                            </a>
                          )}
                          {project.githubUrl && project.githubUrl !== "#" && (
                            <a
                              target="_blank"
                              rel="noopener noreferrer"
                              href={project.githubUrl}
                              className="p-2.5 rounded-full bg-[var(--bg-elevated)] text-[var(--text)] hover:scale-110 transition-transform"
                              aria-label={`View source code for ${project.title}`}
                            >
                              <Github size={18} />
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="p-6">
                        <h3 className="text-[16px] font-semibold mb-1 text-[var(--text)]">
                          {project.title}
                        </h3>
                        <p className="text-[12px] text-[var(--text-2)] font-medium mb-3">
                          {project.subtitle || project.category}
                        </p>

                        <p className="text-[var(--text-2)] text-[13px] mb-4 leading-relaxed line-clamp-3">
                          {project.description}
                        </p>

                        {project.result && (
                          <p className="text-[12px] text-[var(--text-2)] mb-4">
                            {project.result}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-6 pb-6 pt-0">
                      <div className="flex flex-wrap gap-1.5 pt-3 border-t border-[var(--separator)]">
                        {project.tags.map((tag) => (
                          <span key={tag} className="os-tag font-sans">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </motion.article>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
