"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { ProfileImage } from "@/components/shared/ProfileImage";
import { ServiceCard } from "@/components/shared/ServiceCard";
import { heroServices } from "@/data/services";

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
    <section className="relative overflow-hidden min-h-screen flex items-center pt-24 pb-16 md:pt-28 md:pb-20">
      {/* Subtle ambient background glow */}
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-primary/5 rounded-full blur-3xl" />
      </div>

      <div className="container mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] xl:grid-cols-[minmax(0,1.22fr)_minmax(0,0.88fr)_minmax(0,0.9fr)] gap-8 md:gap-10 xl:gap-8 items-center">
          {/* Left column on tablet & desktop; splits into order-1 & order-3 around the photo on mobile */}
          <div className="contents md:block md:col-span-1 md:space-y-6 text-left">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="order-1 md:order-none space-y-4"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass border border-border/70">
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-primary motion-safe:animate-pulse"
                />
                <span className="text-xs sm:text-sm text-muted-foreground font-medium">
                  Available for freelance projects
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl xl:text-[2.5rem] 2xl:text-5xl font-bold leading-[1.12] tracking-tight text-foreground">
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

              <h2 className="text-lg sm:text-xl xl:text-[1.25rem] 2xl:text-[1.375rem] font-semibold text-foreground/85 leading-snug">
                {heroSubtitle}
              </h2>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1 }}
              className="order-3 md:order-none space-y-6"
            >
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-xl">
                I am a Full Stack Developer and Web Developer specializing in React, Next.js, Shopify, and Bubble.io. I build modern websites, scalable web applications, SaaS platforms, and e-commerce solutions that help businesses grow online.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-start gap-3 sm:gap-4">
                <Button size="lg" className="glow-primary" asChild>
                  <Link href="/projects">View My Work</Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/contact">Hire Me</Link>
                </Button>
              </div>
            </motion.div>
          </div>

          {/* Center column: Profile photo */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="order-2 md:order-none md:col-span-1 flex justify-center py-2 md:py-0"
          >
            <ProfileImage
              priority
              sizes="(max-width: 767px) 280px, (max-width: 1279px) 340px, 370px"
              className="max-w-[280px] sm:max-w-[320px] md:max-w-[340px] xl:max-w-[360px]"
            />
          </motion.div>

          {/* Right column on desktop; 2x2 grid below on tablet; stacked below buttons on mobile */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.16 }}
            className="order-4 md:order-none md:col-span-2 xl:col-span-1 pt-2 xl:pt-0"
          >
            <h2 className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">
              What I Do
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-3">
              {heroServices.map((service) => (
                <ServiceCard
                  key={service.id}
                  title={service.title}
                  subtitle={service.subtitle}
                  icon={service.icon}
                />
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
