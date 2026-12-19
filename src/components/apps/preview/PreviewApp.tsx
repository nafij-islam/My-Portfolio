"use client";

import Image from "next/image";
import { Briefcase, Download, FileText, Mail, MessageCircle, Star } from "lucide-react";

import { AppIcon } from "@/components/os/AppIcons";
import { useIsMobileOS } from "@/components/os/useDeviceTier";
import { profile, profileStats } from "@/data/profile";
import { services } from "@/data/services";
import { testimonials } from "@/data/testimonials";
import { useOSStore } from "@/store/os-store";

/**
 * 30-second client & recruiter executive summary window.
 */
export default function PreviewApp() {
  const openApp = useOSStore((s) => s.openApp);
  const openContactWithSubject = useOSStore((s) => s.openContactWithSubject);
  const isMobileOS = useIsMobileOS();

  const realStats = profileStats.filter(
    (s) =>
      !s.label.toLowerCase().includes("coffee") &&
      !s.label.toLowerCase().includes("dedication")
  );

  return (
    <div className="os-scroll h-full min-h-0 overflow-y-auto bg-[var(--bg)] p-5 sm:p-6 text-[var(--text)]">
      <div className="mx-auto max-w-2xl space-y-6">
        {/* 1. Headline & Direct CTAs */}
        <section className="os-card p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-[var(--separator)] bg-[var(--bg)]">
                <Image
                  src={profile.avatar128Url}
                  alt={profile.avatarAlt}
                  width={64}
                  height={64}
                  loading="lazy"
                  sizes="64px"
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--text-2)]">
                  <span className="os-status-dot" aria-hidden="true" />
                  {profile.availabilityLabel}
                </div>
                <h2 className="mt-1 text-[18px] font-semibold text-[var(--text)]">
                  {profile.name}
                </h2>
                <p className="text-[12px] font-medium text-[var(--text-2)]">
                  {profile.heroSubtitle}
                </p>
              </div>
            </div>

            <div className="hidden sm:block shrink-0">
              <AppIcon id="preview" size={128} className="h-12 w-12 opacity-90" />
            </div>
          </div>

          <p className="text-[13px] leading-relaxed text-[var(--text-2)]">
            {profile.heroDescription}
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => openContactWithSubject("Project Inquiry — Hire Me")}
              className={`os-btn-primary os-focus-ring inline-flex items-center gap-1.5 px-3.5 py-1.5 ${
                isMobileOS ? "min-h-[44px]" : "min-h-[34px]"
              }`}
            >
              <Briefcase size={13} aria-hidden="true" />
              Hire Me
            </button>

            <a
              href={profile.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`os-btn-secondary os-focus-ring inline-flex items-center gap-1.5 px-3 py-1.5 ${
                isMobileOS ? "min-h-[44px]" : "min-h-[34px]"
              }`}
            >
              <MessageCircle size={13} className="text-[var(--text-2)]" aria-hidden="true" />
              WhatsApp
            </a>

            <button
              type="button"
              onClick={() => openContactWithSubject("Hi Nafij — Project Inquiry")}
              className={`os-btn-secondary os-focus-ring inline-flex items-center gap-1.5 px-3 py-1.5 ${
                isMobileOS ? "min-h-[44px]" : "min-h-[34px]"
              }`}
            >
              <Mail size={13} className="text-[var(--text-2)]" aria-hidden="true" />
              Email
            </button>

            <button
              type="button"
              onClick={() => openApp("resume")}
              className={`os-btn-secondary os-focus-ring inline-flex items-center gap-1.5 px-3 py-1.5 ${
                isMobileOS ? "min-h-[44px]" : "min-h-[34px]"
              }`}
            >
              <FileText size={13} className="text-[var(--text-2)]" aria-hidden="true" />
              View resume
            </button>

            <a
              href={profile.resumeUrl}
              download={profile.resumeFilename}
              className={`os-btn-secondary os-focus-ring inline-flex items-center gap-1.5 px-3 py-1.5 ${
                isMobileOS ? "min-h-[44px]" : "min-h-[34px]"
              }`}
            >
              <Download size={13} className="text-[var(--text-2)]" aria-hidden="true" />
              Download resume
            </a>
          </div>
        </section>

        {/* 2. Key Stats (Real numbers only) */}
        <section aria-label="Key portfolio metrics">
          <div className="grid grid-cols-2 gap-2.5">
            {realStats.map((stat) => (
              <div key={stat.label} className="os-card p-3 text-center">
                <p className="text-[18px] font-semibold text-[var(--text)]">
                  {stat.value}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-2)]">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Services Snapshot */}
        <section aria-label="Core services" className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="os-sidebar-header">
              Core Services ({services.length})
            </h3>
            <button
              type="button"
              onClick={() => openApp("launchpad")}
              className="os-focus-ring rounded text-[12px] font-medium text-[var(--accent)] hover:underline"
            >
              Open Services
            </button>
          </div>
          <div
            className={`grid gap-2.5 ${
              isMobileOS ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"
            }`}
          >
            {services.map((service) => (
              <div key={service.id} className="os-card p-3">
                <p className="text-[13px] font-semibold text-[var(--text)]">
                  {service.title}
                </p>
                <p className="mt-0.5 text-[12px] text-[var(--text-2)] line-clamp-1">
                  {service.features.join(" · ")}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Client Testimonials */}
        <section aria-label="Client testimonials" className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="os-sidebar-header">
              Client Testimonials ({testimonials.length})
            </h3>
            <button
              type="button"
              onClick={() => openApp("photos")}
              className="os-focus-ring rounded text-[12px] font-medium text-[var(--accent)] hover:underline"
            >
              View Case Studies
            </button>
          </div>

          <div className="space-y-2.5">
            {testimonials.map((review) => (
              <div key={review.id} className="os-card p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-semibold text-[var(--text)]">
                      {review.name}
                    </p>
                    <p className="text-[11px] text-[var(--text-2)]">{review.role}</p>
                  </div>
                  <div
                    className="flex items-center gap-0.5 text-[var(--text)]"
                    aria-label={`${review.rating} out of 5 stars`}
                  >
                    {Array.from({ length: review.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        size={12}
                        className="fill-current text-[var(--text-2)]"
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                </div>
                <p className="text-[13px] leading-relaxed text-[var(--text-2)]">
                  &ldquo;{review.content}&rdquo;
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
