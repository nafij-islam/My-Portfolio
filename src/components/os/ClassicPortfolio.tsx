"use client";

import Link from "next/link";
import { Monitor } from "lucide-react";
import { HeroSection } from "@/components/home/HeroSection";
import { WhatIDoSection } from "@/components/home/WhatIDoSection";
import { ProjectsSection } from "@/components/home/ProjectsSection";
import { SkillsSection } from "@/components/home/SkillsSection";
import { ServicesSection } from "@/components/home/ServicesSection";
import { WhyChooseMeSection } from "@/components/home/WhyChooseMeSection";
import { ReviewsSection } from "@/components/home/ReviewsSection";
import { Footer } from "@/components/layout/Footer";
import { navLinks, profile } from "@/data/profile";
import { useOSStore } from "@/store/os-store";

/**
 * Standard single-page recruiter-friendly portfolio layout toggled via
 * "Classic View" from the MenuBar or Spotlight search.
 */
export default function ClassicPortfolio() {
  const setClassicView = useOSStore((s) => s.setClassicView);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Classic Header Bar with Desktop OS Switch */}
      <header className="sticky top-0 z-50 border-b border-[var(--separator)] bg-[var(--bg)]/90 backdrop-blur-xl">
        <div className="container mx-auto flex h-16 items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-6">
            <span className="font-semibold text-[15px] tracking-[-0.011em] text-[var(--text)]">
              {profile.name}
            </span>
            <nav aria-label="Classic portfolio navigation" className="hidden md:flex items-center gap-5 text-[13px]">
              {navLinks
                .filter((l) => l.path !== "/")
                .map((link) => (
                  <Link
                    key={link.path}
                    href={link.path}
                    className="os-focus-ring rounded text-[var(--text-2)] hover:text-[var(--accent)] transition-colors"
                  >
                    {link.name}
                  </Link>
                ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href={profile.resumeUrl}
              download={profile.resumeFilename}
              className="os-btn-secondary os-focus-ring hidden sm:inline-flex min-h-[34px] items-center px-3 py-1.5"
            >
              Download CV
            </a>
            <button
              type="button"
              onClick={() => setClassicView(false)}
              className="os-btn-primary os-focus-ring inline-flex min-h-[34px] items-center gap-1.5 px-3.5 py-1.5"
            >
              <Monitor size={14} aria-hidden="true" />
              Switch to OS Desktop
            </button>
          </div>
        </div>
      </header>

      <main aria-label="Nafij Islam Classic Portfolio">
        <HeroSection />
        <WhatIDoSection />
        <ProjectsSection />
        <SkillsSection />
        <ServicesSection />
        <WhyChooseMeSection />
        <ReviewsSection />
      </main>

      <Footer />
    </div>
  );
}
