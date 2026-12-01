"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { SplitHero } from "@/components/shared/SplitHero";

const DEFAULT_HERO_TITLE = "Hi, I'm Nafij Islam";
const DEFAULT_HERO_SUBTITLE =
  "Full Stack Developer Creating Modern Digital Experiences";

export const HeroSection = () => {
  const [heroTitle, setHeroTitle] = useState(DEFAULT_HERO_TITLE);
  const [heroSubtitle, setHeroSubtitle] = useState(DEFAULT_HERO_SUBTITLE);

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

  const titleParts = heroTitle.includes("Nafij")
    ? heroTitle.split("Nafij")
    : null;

  return (
    <SplitHero>
      <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass border border-border/70 mb-6">
        <span
          aria-hidden="true"
          className="w-2 h-2 rounded-full bg-primary motion-safe:animate-pulse"
        />
        <span className="text-sm text-muted-foreground font-medium">
          Available for freelance projects
        </span>
      </div>

      <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6">
        {titleParts ? (
          <>
            {titleParts[0]}
            <span className="text-gradient">Nafij</span>
            {titleParts.slice(1).join("Nafij")}
          </>
        ) : (
          heroTitle
        )}
      </h1>

      <h2 className="text-xl md:text-2xl font-semibold text-foreground/90 mb-6 leading-snug">
        {heroSubtitle}
      </h2>

      <p className="text-muted-foreground text-lg mb-8 leading-relaxed">
        I am a Full Stack Developer and Web Developer specializing in React, Next.js, Shopify, and Bubble.io. I build modern websites, scalable web applications, SaaS platforms, and e-commerce solutions that help businesses grow online.
      </p>

      <div className="flex flex-wrap gap-4">
        <Button size="lg" className="glow-primary" asChild>
          <Link href="/projects">View My Work</Link>
        </Button>

        <Button size="lg" variant="outline" asChild>
          <Link href="/contact">Hire Me</Link>
        </Button>
      </div>
    </SplitHero>
  );
};
