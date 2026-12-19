"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowLeft, Github } from "lucide-react";

import type { ProjectItem } from "@/data/projects";

interface ProjectDetailViewProps {
  project: ProjectItem;
  reducedMotion: boolean;
  onBack: () => void;
}

const TRANSITION = {
  type: "spring" as const,
  stiffness: 300,
  damping: 30,
};

export function ProjectDetailView({
  project,
  reducedMotion,
  onBack,
}: ProjectDetailViewProps) {
  const hasLiveUrl = Boolean(project.liveUrl && project.liveUrl !== "#");
  const hasGithubUrl = Boolean(project.githubUrl && project.githubUrl !== "#");

  return (
    <motion.div
      key={`detail-${project.id}`}
      initial={reducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reducedMotion ? undefined : { opacity: 0 }}
      transition={reducedMotion ? { duration: 0 } : { duration: 0.14 }}
      className="flex h-full min-h-0 flex-col"
    >
      {/* Detail Sub-Header */}
      <div className="os-sidebar flex h-11 shrink-0 items-center justify-between border-r-0 border-b border-[var(--separator)] px-3 sm:px-4">
        <button
          type="button"
          onClick={onBack}
          className="os-btn-secondary os-focus-ring inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px]"
        >
          <ArrowLeft size={13} aria-hidden="true" />
          Back to Projects
        </button>

        <div className="flex items-center gap-2">
          {hasGithubUrl && (
            <a
              href={project.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="os-btn-secondary os-focus-ring inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px]"
            >
              <Github size={13} aria-hidden="true" />
              Source
            </a>
          )}

          {hasLiveUrl ? (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="os-btn-primary os-focus-ring inline-flex items-center px-3 py-1 text-[12px]"
            >
              Live Site
            </a>
          ) : (
            <span className="os-tag">Private Demo</span>
          )}
        </div>
      </div>

      {/* Scrollable Case Study Content */}
      <div className="os-scroll flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 bg-[var(--bg)]">
        <div className="mx-auto max-w-3xl space-y-5">
          {/* Shared-element frame & screenshot */}
          <motion.div
            layoutId={reducedMotion ? undefined : `project-card-${project.id}`}
            transition={reducedMotion ? { duration: 0 } : TRANSITION}
            className="os-card overflow-hidden"
          >
            <motion.div
              layoutId={reducedMotion ? undefined : `project-image-${project.id}`}
              transition={reducedMotion ? { duration: 0 } : TRANSITION}
              className="relative aspect-video w-full overflow-hidden bg-[var(--bg)]"
            >
              <Image
                src={project.image}
                alt={`${project.title} project screenshot`}
                fill
                loading="lazy"
                sizes="(max-width: 768px) 92vw, 720px"
                className="object-cover"
              />
              <div className="absolute left-3 top-3 flex items-center gap-2">
                <span className="rounded-[4px] bg-black/75 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                  {project.category}
                </span>
                {project.featured && (
                  <span className="rounded-[4px] bg-black/75 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                    Flagship
                  </span>
                )}
              </div>
            </motion.div>

            <div className="p-4 sm:p-5 space-y-2 border-t border-[var(--separator)]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <motion.h2
                    layoutId={reducedMotion ? undefined : `project-title-${project.id}`}
                    transition={reducedMotion ? { duration: 0 } : TRANSITION}
                    className="text-[20px] font-semibold text-[var(--text)]"
                  >
                    {project.title}
                  </motion.h2>
                  <p className="text-[12px] font-medium mt-0.5 text-[var(--text-2)]">
                    {project.subtitle}
                  </p>
                </div>

                {hasLiveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="os-focus-ring rounded text-[12px] font-medium text-[var(--accent)] hover:underline"
                  >
                    Visit Live Site
                  </a>
                )}
              </div>

              <p className="text-[13px] leading-relaxed text-[var(--text-2)]">
                {project.description}
              </p>
            </div>
          </motion.div>

          {/* Problem / Solution / Result Case Study Breakdown */}
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="os-card p-4 space-y-1.5">
              <h3 className="os-sidebar-header">Problem</h3>
              <p className="text-[13px] leading-relaxed text-[var(--text-2)]">
                {project.problem}
              </p>
            </div>

            <div className="os-card p-4 space-y-1.5">
              <h3 className="os-sidebar-header">Solution</h3>
              <p className="text-[13px] leading-relaxed text-[var(--text-2)]">
                {project.solution}
              </p>
            </div>
          </div>

          <div className="os-card p-4 space-y-1.5">
            <h3 className="os-sidebar-header">Result</h3>
            <p className="text-[13px] leading-relaxed text-[var(--text)] font-medium">
              {project.result}
            </p>
          </div>

          {/* Tech Stack */}
          <div className="os-card p-4 space-y-2.5">
            <h3 className="os-sidebar-header">Tech stack</h3>
            <div className="flex flex-wrap gap-1.5">
              {project.tags.map((tag) => (
                <span key={tag} className="os-tag font-sans">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
