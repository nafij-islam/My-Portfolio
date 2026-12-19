"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import {
  Code2,
  ShoppingBag,
  Award,
  Users,
  Coffee,
  Heart,
  Briefcase,
  GraduationCap,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SplitHero } from "@/components/shared/SplitHero";
import Link from "next/link";
import {
  journeyItems,
  profile,
  profileStats,
  type JourneyIconName,
  type ProfileStatIconName,
} from "@/data/profile";

const statIconMap: Record<ProfileStatIconName, LucideIcon> = {
  award: Award,
  users: Users,
  coffee: Coffee,
  heart: Heart,
};

const journeyIconMap: Record<JourneyIconName, LucideIcon> = {
  code: Code2,
  "shopping-bag": ShoppingBag,
  "graduation-cap": GraduationCap,
};

export default function About() {
  return (
    <div className="min-h-screen">
      <Header />

      <main className="pt-24 md:pt-32">
        {/* Hero Section */}
        <SplitHero>
          <span className="text-[12px] font-semibold text-[var(--text-2)] mb-3 block">
            About Me
          </span>

          <h1 className="text-[20px] font-semibold mb-4 text-[var(--text)]">
            {profile.aboutHeadlinePrimary}
            <br />
            {profile.aboutHeadlineAccent}
          </h1>

          {profile.aboutParagraphs.map((paragraph, index) => (
            <p
              key={index}
              className={`text-muted-foreground leading-relaxed ${
                index === 0 ? "text-lg mb-6" : index === profile.aboutParagraphs.length - 1 ? "mb-8" : "mb-6"
              }`}
            >
              {paragraph}
            </p>
          ))}

          <div className="flex flex-wrap gap-3">
            <Button size="lg" className="os-btn-primary" asChild>
              <Link href="/contact">Get In Touch</Link>
            </Button>

            <Button size="lg" variant="secondary" asChild>
              <a href={profile.resumeUrl} download={profile.resumeFilename}>
                Download CV
              </a>
            </Button>
          </div>
        </SplitHero>

        {/* Stats Section */}
        <section className="py-16 bg-card/30">
          <div className="container mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="grid grid-cols-2 gap-6"
            >
              {profileStats
                .filter(
                  (s) =>
                    !s.label.toLowerCase().includes("coffee") &&
                    !s.label.toLowerCase().includes("dedication")
                )
                .map((stat, index) => {
                  const StatIcon = statIconMap[stat.icon];
                  return (
                    <motion.div
                      key={stat.label}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: index * 0.1 }}
                      className="os-card text-center p-6"
                    >
                      <StatIcon className="w-6 h-6 text-[var(--text-2)] mx-auto mb-3" />
                      <p className="text-[20px] font-semibold text-[var(--text)]">
                        {stat.value}
                      </p>
                      <p className="text-[var(--text-2)] text-[12px] mt-1">
                        {stat.label}
                      </p>
                    </motion.div>
                  );
                })}
            </motion.div>
          </div>
        </section>

        {/* Journey Section */}
        <section className="section-padding overflow-hidden">
          <div className="container mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-16"
            >
              <span className="text-[12px] font-semibold text-[var(--text-2)] mb-3 block">
                My Journey
              </span>
              <h2 className="text-[20px] font-semibold text-[var(--text)]">
                Experience & Education
              </h2>
            </motion.div>

            <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
              {journeyItems.map((item, index) => {
                const JourneyIcon = journeyIconMap[item.icon];
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 40 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.15, duration: 0.5 }}
                    className="group relative"
                  >
                    <div className="os-card relative p-6 h-full">
                      {/* Year badge */}
                      <div className="flex items-center justify-between mb-5">
                        <span className="os-tag inline-flex items-center gap-1.5 px-3 py-1 text-[12px] font-medium text-[var(--text)]">
                          <Briefcase size={13} />
                          {item.year}
                        </span>

                        <div className="w-10 h-10 rounded-[8px] bg-[var(--fill)] flex items-center justify-center">
                          <JourneyIcon size={20} className="text-[var(--text-2)]" />
                        </div>
                      </div>

                      {/* Content */}
                      <div>
                        <h3 className="text-[16px] font-semibold mb-1.5 text-[var(--text)]">
                          {item.title}
                        </h3>
                        <p className="text-[var(--text-2)] text-[13px] font-medium mb-3">
                          {item.company}
                        </p>
                        <p className="text-[var(--text-2)] text-[13px] leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            <div className="mt-12 h-px bg-[var(--separator)]" />
            <div className="pt-14">
              <h2 className="text-[20px] text-center pb-6 font-semibold text-[var(--text)]">
                The Mission
              </h2>
              <div>
                <Image
                  src={profile.missionBannerUrl}
                  alt="Nafij Islam Web Development & Digital Mission"
                  width={1200}
                  height={675}
                  loading="lazy"
                  sizes="(max-width: 1023px) 92vw, 1100px"
                  className="rounded-2xl w-full h-auto"
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
