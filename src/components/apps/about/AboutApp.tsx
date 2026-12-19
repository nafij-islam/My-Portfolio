"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Briefcase,
  Code2,
  FileText,
  GraduationCap,
  Layers,
  MapPin,
  PanelLeftClose,
  PanelLeftOpen,
  Wrench,
} from "lucide-react";

import { usePublicAboutData } from "@/components/os/OSDataContext";
import { useIsMobileOS } from "@/components/os/useDeviceTier";
import { profile, profileStats } from "@/data/profile";
import { services } from "@/data/services";
import { skillCategories } from "@/data/skills";
import { useOSStore } from "@/store/os-store";

type AboutNoteId = "intro" | "skills" | "what-i-do" | "experience" | "education";

interface NoteSidebarItem {
  id: AboutNoteId;
  title: string;
  time: string;
  preview: string;
}

export default function AboutApp() {
  const aboutData = usePublicAboutData();
  const openApp = useOSStore((s) => s.openApp);
  const isMobileOS = useIsMobileOS();

  const [activeNote, setActiveNote] = useState<AboutNoteId>("intro");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isCompactWindow, setIsCompactWindow] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 700;
      setIsCompactWindow(width < 560);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const realStats = useMemo(
    () =>
      profileStats.filter(
        (stat) =>
          !stat.label.toLowerCase().includes("coffee") &&
          !stat.label.toLowerCase().includes("dedication")
      ),
    []
  );

  const notes: NoteSidebarItem[] = useMemo(
    () => [
      {
        id: "intro",
        title: "Hi I'm Nafij",
        time: "Today",
        preview: `${profile.availabilityLabel} · ${aboutData.intro.currentCity}`,
      },
      {
        id: "skills",
        title: "Skills summary",
        time: "Updated",
        preview: `${aboutData.skills.proficiencies.length} core proficiencies & stacks`,
      },
      {
        id: "what-i-do",
        title: "What I do",
        time: "Updated",
        preview: `${services.length} engineering & e-commerce services`,
      },
      {
        id: "experience",
        title: "Experience",
        time: "2024–25",
        preview: `${aboutData.experience.length} roles · Bubble.io, Shopify & Full-Stack`,
      },
      {
        id: "education",
        title: "Education",
        time: "Verified",
        preview: `${aboutData.education.length} credentials & internships`,
      },
    ],
    [aboutData]
  );

  const activeMeta = notes.find((n) => n.id === activeNote) ?? notes[0];

  const handleSelectNote = (id: AboutNoteId) => {
    setActiveNote(id);
    if (isCompactWindow) {
      setSidebarOpen(false);
    }
  };

  return (
    <div ref={rootRef} className="flex h-full min-h-0 flex-col bg-[var(--bg)] text-[var(--text)]">
      {/* Top Toolbar */}
      <div
        role="toolbar"
        aria-label="About Notes toolbar"
        className="os-sidebar flex h-11 shrink-0 items-center justify-between border-r-0 border-b border-[var(--separator)] px-3"
      >
        <div className="flex items-center gap-2">
          {!isMobileOS && (
            <>
              <button
                type="button"
                onClick={() => setSidebarOpen((prev) => !prev)}
                aria-label={sidebarOpen ? "Hide notes sidebar" : "Show notes sidebar"}
                aria-expanded={sidebarOpen}
                className="os-focus-ring inline-flex items-center gap-1.5 rounded-[6px] px-2 py-1 text-[12px] text-[var(--text-2)] hover:bg-[var(--fill)] hover:text-[var(--text)] transition-colors"
              >
                {sidebarOpen ? (
                  <PanelLeftClose size={14} aria-hidden="true" />
                ) : (
                  <PanelLeftOpen size={14} aria-hidden="true" />
                )}
                <span className="hidden sm:inline">Notes</span>
              </button>
              <span className="h-3.5 w-px bg-[var(--separator)]" aria-hidden="true" />
            </>
          )}
          <span className="text-[13px] font-medium text-[var(--text-2)] truncate">
            {activeMeta.title}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openApp("photos")}
            className="os-btn-primary os-focus-ring min-h-[28px] px-2.5 py-1 text-[12px]"
          >
            View Projects
          </button>
          <button
            type="button"
            onClick={() => openApp("mail")}
            className="os-btn-secondary os-focus-ring min-h-[28px] px-2.5 py-1 text-[12px]"
          >
            Hire Me
          </button>
        </div>
      </div>

      {/* Body Split: Sidebar + Content Pane */}
      <div className="relative flex flex-1 min-h-0">
        {!isMobileOS && sidebarOpen && (
          <aside
            aria-label="About notes list"
            className={`${
              isCompactWindow
                ? "os-popover absolute inset-y-0 left-0 z-10 w-60"
                : "os-sidebar w-56 shrink-0"
            } p-2 overflow-y-auto`}
          >
            <p className="os-sidebar-header px-2 pb-1.5">About Portfolio</p>
            <nav aria-label="Note sections" className="space-y-0.5">
              {notes.map((note) => {
                const isActive = activeNote === note.id;
                return (
                  <button
                    key={note.id}
                    type="button"
                    data-selected={isActive ? "true" : "false"}
                    onClick={() => handleSelectNote(note.id)}
                    aria-current={isActive ? "page" : undefined}
                    className="os-sidebar-row os-focus-ring w-full text-left px-2.5 py-2"
                  >
                    <p className="text-[13px] font-semibold truncate text-current">
                      {note.title}
                    </p>
                    <p
                      className={`mt-0.5 flex items-center gap-1.5 text-[11px] truncate ${
                        isActive ? "text-current opacity-85" : "text-[var(--text-2)]"
                      }`}
                    >
                      <span className="shrink-0">{note.time}</span>
                      <span className="truncate opacity-80">{note.preview}</span>
                    </p>
                  </button>
                );
              })}
            </nav>
          </aside>
        )}

        {/* Rich Notes Content Pane */}
        <article className="os-scroll flex-1 min-w-0 overflow-y-auto p-5 sm:p-6 bg-[var(--bg)]">
          <div className="mx-auto max-w-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-[var(--separator)] pb-2 text-[11px] text-[var(--text-2)]">
              <span className="inline-flex items-center gap-1.5">
                <FileText size={12} className="text-[var(--text-3)]" aria-hidden="true" />
                Notes · {activeMeta.title}
              </span>
              <span>{aboutData.intro.currentCity}</span>
            </div>

            {activeNote === "intro" && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                  <div className="os-card relative h-28 w-28 sm:h-32 sm:w-32 shrink-0 overflow-hidden rounded-[14px] p-1">
                    <div className="relative h-full w-full overflow-hidden rounded-[10px]">
                      <Image
                        src={profile.avatarUrl}
                        alt={profile.avatarAlt}
                        fill
                        priority={false}
                        loading="lazy"
                        placeholder="blur"
                        blurDataURL={profile.avatarBlurDataURL}
                        sizes="(max-width: 640px) 112px, 128px"
                        className="object-cover"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--text-2)]">
                      <span className="os-status-dot" aria-hidden="true" />
                      {profile.availabilityLabel}
                    </div>

                    <div>
                      <h2 className="text-[20px] font-semibold text-[var(--text)]">
                        {aboutData.intro.fullName}
                      </h2>
                      <p className="text-[13px] font-medium mt-0.5 text-[var(--text-2)]">
                        {aboutData.intro.title}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[12px] text-[var(--text-2)]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin
                          size={12}
                          className="text-[var(--text-2)]"
                          aria-hidden="true"
                        />
                        {aboutData.intro.currentCity}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {aboutData.intro.languages
                          .map((l) => `${l.language} (${l.proficiency})`)
                          .join(" · ")}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => openApp("photos")}
                    className="os-btn-primary os-focus-ring inline-flex items-center px-3.5 py-1.5"
                  >
                    View Projects
                  </button>
                  <button
                    type="button"
                    onClick={() => openApp("mail")}
                    className="os-btn-secondary os-focus-ring inline-flex items-center px-3.5 py-1.5"
                  >
                    Hire Me
                  </button>
                </div>

                {/* Intro Copy */}
                <div className="os-card space-y-3 p-4 text-[13px] leading-relaxed text-[var(--text-2)]">
                  <p className="text-[var(--text)] font-medium">{aboutData.intro.shortIntro}</p>
                  <p>{aboutData.intro.aboutSummary}</p>
                  <p>{aboutData.intro.story}</p>
                </div>

                {/* Real Highlights Only */}
                <div className="grid grid-cols-2 gap-2.5">
                  {realStats.map((stat) => (
                    <div key={stat.label} className="os-card p-3 text-center">
                      <p className="text-[18px] font-semibold text-[var(--text)]">
                        {stat.value}
                      </p>
                      <p className="text-[11px] text-[var(--text-2)] mt-0.5">{stat.label}</p>
                    </div>
                  ))}
                </div>

                {aboutData.intro.futureGoals.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="os-sidebar-header">Engineering goals</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {aboutData.intro.futureGoals.map((goal) => (
                        <span key={goal} className="os-tag font-sans px-2.5 py-1 text-[12px]">
                          {goal}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeNote === "skills" && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-[18px] font-semibold text-[var(--text)]">
                    Skills Summary
                  </h2>
                  <p className="text-[13px] text-[var(--text-2)] mt-1">
                    Full-stack JavaScript/TypeScript engineering, Shopify theme architecture, and Bubble.io SaaS systems.
                  </p>
                </div>

                <div className="os-card space-y-3 p-4">
                  <h3 className="os-sidebar-header flex items-center gap-1.5">
                    <Code2 size={13} aria-hidden="true" />
                    Core proficiencies
                  </h3>
                  <div className="space-y-3">
                    {aboutData.skills.proficiencies.map((item) => (
                      <div key={item.name} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[13px]">
                          <span className="font-medium text-[var(--text)]">{item.name}</span>
                          <span className="text-[var(--text-2)] tabular-nums">{item.level}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--fill)]">
                          <div
                            className="h-full rounded-full bg-[var(--accent)]"
                            style={{ width: `${item.level}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-[var(--text-2)]">{item.details}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  {[
                    { label: "Frontend Development", items: aboutData.skills.frontend },
                    { label: "Backend & Databases", items: aboutData.skills.backend },
                    { label: "Shopify Development", items: aboutData.skills.shopify },
                    { label: "Bubble.io SaaS", items: aboutData.skills.bubble },
                  ].map((group) => (
                    <div key={group.label} className="os-card p-3.5 space-y-2.5">
                      <h4 className="text-[13px] font-semibold text-[var(--text)]">
                        {group.label}
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {group.items.map((tech) => (
                          <span key={tech} className="os-tag font-sans">
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="os-card p-3.5 space-y-2">
                  <h4 className="text-[13px] font-semibold text-[var(--text)] flex items-center gap-1.5">
                    <Wrench size={13} className="text-[var(--text-2)]" aria-hidden="true" />
                    Developer Tools ({skillCategories.length} categories total)
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {aboutData.skills.tools.map((tool) => (
                      <span key={tool} className="os-tag font-sans">
                        {tool}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeNote === "what-i-do" && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-[18px] font-semibold text-[var(--text)]">What I Do</h2>
                  <p className="text-[13px] text-[var(--text-2)] mt-1">
                    End-to-end digital product engineering for startups, e-commerce brands, and SaaS teams.
                  </p>
                </div>

                <div className="os-card p-4 space-y-2.5">
                  <h3 className="os-sidebar-header flex items-center gap-1.5">
                    <Layers size={13} aria-hidden="true" />
                    Current engineering workflow
                  </h3>
                  <ul className="space-y-2">
                    {[...aboutData.whatIDo.currentFocus, ...aboutData.whatIDo.dailyWork]
                      .slice(0, 7)
                      .map((line) => (
                        <li
                          key={line}
                          className="text-[13px] text-[var(--text)] leading-relaxed pl-3 relative before:content-['•'] before:absolute before:left-0 before:text-[var(--text-3)]"
                        >
                          {line}
                        </li>
                      ))}
                  </ul>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  {services.map((service) => (
                    <div key={service.id} className="os-card p-4 space-y-2">
                      <h4 className="text-[13px] font-semibold text-[var(--text)]">
                        {service.title}
                      </h4>
                      <p className="text-[12px] leading-relaxed text-[var(--text-2)]">
                        {service.description}
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {service.features.map((feat) => (
                          <span key={feat} className="os-tag font-sans">
                            {feat}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeNote === "experience" && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-[18px] font-semibold text-[var(--text)]">Experience</h2>
                  <p className="text-[13px] text-[var(--text-2)] mt-1">
                    Practical agency, freelance, and client engineering background.
                  </p>
                </div>

                <div className="space-y-3">
                  {aboutData.experience.map((exp, idx) => (
                    <div
                      key={`${exp.company}-${exp.role}-${idx}`}
                      className="os-card p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="text-[14px] font-semibold text-[var(--text)] flex items-center gap-2">
                            <Briefcase
                              size={14}
                              className="shrink-0 text-[var(--text-2)]"
                              aria-hidden="true"
                            />
                            {exp.role}
                          </h3>
                          <p className="text-[12px] text-[var(--text-2)] mt-0.5">
                            {exp.company}
                            {exp.team ? ` · ${exp.team}` : ""}
                          </p>
                        </div>
                        <span className="os-tag font-sans">{exp.duration}</span>
                      </div>

                      <ul className="space-y-1.5 border-t border-[var(--separator)] pt-2.5">
                        {exp.highlights.map((highlight) => (
                          <li
                            key={highlight}
                            className="text-[13px] text-[var(--text-2)] pl-3 relative before:content-['•'] before:absolute before:left-0 before:text-[var(--text-3)]"
                          >
                            {highlight}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeNote === "education" && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-[18px] font-semibold text-[var(--text)]">
                    Education & Certifications
                  </h2>
                  <p className="text-[13px] text-[var(--text-2)] mt-1">
                    Verified academic credentials, technical training, and industry certifications.
                  </p>
                </div>

                <div className="space-y-3">
                  {aboutData.education.map((edu) => (
                    <div
                      key={`${edu.institute}-${edu.program}`}
                      className="os-card p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="text-[14px] font-semibold text-[var(--text)] flex items-center gap-2">
                            <GraduationCap
                              size={15}
                              className="shrink-0 text-[var(--text-2)]"
                              aria-hidden="true"
                            />
                            {edu.program}
                          </h3>
                          <p className="text-[12px] text-[var(--text-2)] mt-0.5">
                            {edu.institute}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {edu.period && (
                            <span className="os-tag font-sans">{edu.period}</span>
                          )}
                          <span className="os-tag font-sans">{edu.status}</span>
                        </div>
                      </div>

                      {edu.details && (
                        <p className="text-[13px] text-[var(--text-2)]">{edu.details}</p>
                      )}

                      {edu.technologies && edu.technologies.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {edu.technologies.map((tech) => (
                            <span key={tech} className="os-tag font-sans">
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </article>
      </div>

      {isMobileOS && (
        <nav
          aria-label="About sections"
          className="os-sidebar flex shrink-0 items-center justify-around gap-1 border-r-0 border-t border-[var(--separator)] px-1.5 py-1"
        >
          {notes.map((note) => {
            const isActive = activeNote === note.id;
            const shortLabel =
              note.id === "intro"
                ? "Intro"
                : note.id === "skills"
                  ? "Skills"
                  : note.id === "what-i-do"
                    ? "Work"
                    : note.id === "experience"
                      ? "Exp"
                      : "Edu";
            return (
              <button
                key={note.id}
                type="button"
                onClick={() => setActiveNote(note.id)}
                aria-current={isActive ? "page" : undefined}
                className={`os-focus-ring flex min-h-[44px] flex-1 items-center justify-center rounded-[6px] px-2 text-[12px] font-medium transition-colors ${
                  isActive
                    ? "bg-[var(--fill-hover)] text-[var(--accent)]"
                    : "text-[var(--text-2)] active:bg-[var(--fill)]"
                }`}
              >
                {shortLabel}
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
