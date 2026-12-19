"use client";

import { createContext, useContext, type ReactNode } from "react";
import { profile } from "@/data/profile";
import { skillCategories } from "@/data/skills";
import { heroServices } from "@/data/services";
import type { PublicAboutData } from "@/lib/server/public-about";

const DEFAULT_ABOUT_DATA: PublicAboutData = {
  intro: {
    fullName: profile.name,
    title: profile.heroSubtitle,
    shortIntro: profile.heroDescription,
    story: profile.aboutParagraphs[1] ?? profile.heroDescription,
    aboutSummary: profile.aboutParagraphs[0] ?? profile.heroDescription,
    currentCity: profile.location,
    languages: [
      { language: "Bangla", proficiency: "Native" },
      { language: "English", proficiency: "Professional Working Proficiency" },
    ],
    futureGoals: [
      "Build scalable full-stack software solutions",
      "Develop high-impact SaaS products",
    ],
  },
  skills: {
    frontend: ["React.js", "Next.js", "TypeScript", "Tailwind CSS"],
    backend: ["Node.js", "Express", "PostgreSQL", "MongoDB"],
    shopify: ["Shopify Themes", "Liquid", "Store Customization"],
    bubble: ["Bubble.io", "SaaS Workflows", "API Connector"],
    tools: ["VS Code", "Git", "GitHub", "Figma"],
    proficiencies: skillCategories.flatMap((cat) =>
      cat.skills.slice(0, 2).map((s) => ({
        category: cat.name,
        name: s.name,
        level: s.level,
        details: s.tags.join(", "),
      }))
    ),
  },
  whatIDo: {
    currentFocus: heroServices.map((s) => `${s.title} — ${s.subtitle}`),
    dailyWork: [
      "Developing responsive React.js & Next.js web applications.",
      "Customizing Shopify Liquid themes and conversion-focused storefronts.",
      "Building scalable SaaS products and automation workflows on Bubble.io.",
    ],
  },
  experience: [],
  education: [],
};

const OSDataContext = createContext<PublicAboutData>(DEFAULT_ABOUT_DATA);

interface OSDataProviderProps {
  aboutData: PublicAboutData;
  children: ReactNode;
}

export function OSDataProvider({ aboutData, children }: OSDataProviderProps) {
  return (
    <OSDataContext.Provider value={aboutData}>
      {children}
    </OSDataContext.Provider>
  );
}

export function usePublicAboutData(): PublicAboutData {
  return useContext(OSDataContext);
}
