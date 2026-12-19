"use client";

import { useEffect, useState } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { featuredProjects, type ProjectItem } from "@/data/projects";
import { formatDbProject, type DbProjectRow } from "@/lib/projects";
import { motion } from "framer-motion";
import { ExternalLink, Github } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
    },
  },
};

const item = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0 },
};

export const ProjectsSection = () => {
  const [projects, setProjects] = useState<ProjectItem[]>(featuredProjects);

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
          const formatted = (data as DbProjectRow[]).map((row) =>
            formatDbProject(row, "Full Stack")
          );
          setProjects(formatted.slice(0, 6));
        }
      } catch (err) {
        console.warn("Could not load dynamic projects, using static fallbacks:", err);
      }
    }
    loadProjects();
  }, []);

  return (
    <section className="section-padding">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="flex flex-col md:flex-row items-start md:items-end justify-between mb-16 gap-4"
        >
          <div>
            <span className="text-[12px] font-semibold text-[var(--text-2)] mb-3 block">
              Featured Case Studies
            </span>
            <h2 className="text-[20px] font-semibold text-[var(--text)]">
              Featured Projects
            </h2>
            <p className="text-muted-foreground mt-2 max-w-xl">
              Proven digital solutions engineered for growth across Full-Stack Web, Shopify, and Bubble.io.
            </p>
          </div>
          <Button variant="secondary" asChild>
            <Link href="/projects">View All Projects</Link>
          </Button>
        </motion.div>

        <motion.div
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8"
        >
          {projects.map((project) => (
            <motion.article
              key={project.id}
              variants={item}
              className="os-card overflow-hidden flex flex-col justify-between"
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
        </motion.div>
      </div>
    </section>
  );
};
