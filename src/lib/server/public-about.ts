import portfolioInfo from "@/data/portfolio-info.json";

export interface PublicLanguage {
  language: string;
  proficiency: string;
}

export interface PublicSkillProficiency {
  category: string;
  name: string;
  level: number;
  details: string;
}

export interface PublicExperienceItem {
  company: string;
  role: string;
  team?: string;
  duration: string;
  highlights: string[];
}

export interface PublicEducationItem {
  institute: string;
  program: string;
  period: string;
  status: string;
  details?: string;
  technologies?: string[];
}

export interface PublicAboutData {
  intro: {
    fullName: string;
    title: string;
    shortIntro: string;
    story: string;
    aboutSummary: string;
    currentCity: string;
    languages: PublicLanguage[];
    futureGoals: string[];
  };
  skills: {
    frontend: string[];
    backend: string[];
    shopify: string[];
    bubble: string[];
    tools: string[];
    proficiencies: PublicSkillProficiency[];
  };
  whatIDo: {
    currentFocus: string[];
    dailyWork: string[];
  };
  experience: PublicExperienceItem[];
  education: PublicEducationItem[];
}

const EXCLUDED_PUBLIC_TOOLS = new Set([
  "Hostinger VPS",
  "Virtualizor",
  "Bunny Stream",
  "XAMPP",
]);

function normalizeDuration(rawDuration: string): string {
  const lower = rawDuration.toLowerCase();
  if (lower.includes("4 months") && lower.includes("bubble")) {
    return "~4 Months";
  }
  if (lower.includes("2025 - present")) {
    return "2025 - Present";
  }
  if (lower.includes("2024 - present")) {
    return "2024 - Present";
  }
  return rawDuration.replace(/\([^)]*confirm[^)]*\)/gi, "").trim();
}

/**
 * Extracts strictly curated, public-safe fields from src/data/portfolio-info.json
 * on the server so internal/unconfirmed assistant notes never reach the client bundle.
 */
export function getPublicAboutData(): PublicAboutData {
  const confirmedFocus = portfolioInfo.currentWork.currentWorkAndStudy.filter(
    (item) => !item.toLowerCase().includes("to be confirmed")
  );

  const confirmedEducation: PublicEducationItem[] = portfolioInfo.education
    .filter(
      (edu) =>
        !edu.status.toLowerCase().includes("to be confirmed") &&
        !(edu.year && edu.year.toLowerCase().includes("to be confirmed"))
    )
    .map((edu) => ({
      institute: edu.institute,
      program: edu.program,
      period: edu.year ?? edu.duration ?? "",
      status: edu.status,
      details: edu.result ?? edu.details,
      technologies: edu.technologies,
    }));

  const publicExperience: PublicExperienceItem[] =
    portfolioInfo.experience.map((exp) => ({
      company: exp.companyOrContext,
      role: exp.role,
      team: exp.team,
      duration: normalizeDuration(exp.duration),
      highlights: [...exp.highlights],
    }));

  const publicTools = portfolioInfo.skills.tools
    .filter((tool) => !EXCLUDED_PUBLIC_TOOLS.has(tool))
    .map((tool) => (tool === "Postman / API testing" ? "Postman" : tool));

  return {
    intro: {
      fullName: portfolioInfo.about.fullName,
      title: portfolioInfo.about.title,
      shortIntro: portfolioInfo.about.shortIntro,
      story: portfolioInfo.about.story,
      aboutSummary: portfolioInfo.about.aboutWebsiteSummary,
      currentCity: portfolioInfo.about.currentCity,
      languages: [...portfolioInfo.about.languages],
      futureGoals: [...portfolioInfo.about.futureGoals],
    },
    skills: {
      frontend: [...portfolioInfo.skills.frontendDevelopment],
      backend: [...portfolioInfo.skills.backendDevelopment],
      shopify: [...portfolioInfo.skills.shopifyDevelopment],
      bubble: [...portfolioInfo.skills.bubbleDevelopment],
      tools: publicTools,
      proficiencies: portfolioInfo.skills.proficiencies.map((p) => ({ ...p })),
    },
    whatIDo: {
      currentFocus: confirmedFocus,
      dailyWork: [...portfolioInfo.currentWork.dailyWork],
    },
    experience: publicExperience,
    education: confirmedEducation,
  };
}
