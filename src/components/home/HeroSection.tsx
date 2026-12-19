"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { profile } from "@/data/profile";
import { Button } from "@/components/ui/button";
import { SplitHero } from "@/components/shared/SplitHero";

export const HeroSection = () => {
  const [heroTitle, setHeroTitle] = useState(profile.heroTitle);
  const [heroSubtitle, setHeroSubtitle] = useState(profile.heroSubtitle);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    async function loadHeroSettings() {
      try {
        const { data, error } = await supabase
          .from("portfolio_settings")
          .select("*")
          .in("key", ["hero_title", "hero_subtitle"]);

        if (error) throw error;

        if (data) {
          data.forEach((item) => {
            if (item.key === "hero_title" && item.value) {
              setHeroTitle(item.value);
            }
            if (item.key === "hero_subtitle" && item.value) {
              setHeroSubtitle(item.value);
            }
          });
        }
      } catch (err) {
        console.warn("Could not load dynamic hero settings, using fallbacks:", err);
      }
    }

    loadHeroSettings();
  }, []);

  const titleParts = heroTitle.includes(profile.brand)
    ? heroTitle.split(profile.brand)
    : null;

  return (
    <SplitHero>
      <div className="inline-flex items-center gap-2 mb-6">
        <span className="os-status-dot" aria-hidden="true" />
        <span className="text-[13px] text-[var(--text-2)] font-medium">
          {profile.availabilityLabel}
        </span>
      </div>

      <h1 className="text-[20px] font-semibold mb-4 text-[var(--text)]">
        {titleParts ? (
          <>
            {titleParts[0]}
            <span className="text-[var(--text)]">{profile.brand}</span>
            {titleParts.slice(1).join(profile.brand)}
          </>
        ) : (
          heroTitle
        )}
      </h1>

      <h2 className="text-[16px] font-semibold text-[var(--text-2)] mb-4 leading-snug">
        {heroSubtitle}
      </h2>

      <p className="text-[var(--text-2)] text-[14px] mb-6 leading-relaxed">
        {profile.heroDescription}
      </p>

      <div className="flex flex-wrap gap-3">
        <Button size="lg" className="os-btn-primary" asChild>
          <Link href="/projects">View My Work</Link>
        </Button>

        <Button size="lg" variant="secondary" asChild>
          <Link href="/contact">Hire Me</Link>
        </Button>
      </div>
    </SplitHero>
  );
};
