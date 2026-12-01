export type HeroServiceIcon = "code" | "database" | "shopping-bag" | "globe";

export interface HeroService {
  id: string;
  title: string;
  subtitle: string;
  icon: HeroServiceIcon;
}

export const heroServices: HeroService[] = [
  {
    id: "frontend",
    title: "Frontend Development",
    subtitle: "React & Next.js",
    icon: "code",
  },
  {
    id: "backend",
    title: "Backend Development",
    subtitle: "Node.js & APIs",
    icon: "database",
  },
  {
    id: "shopify",
    title: "Shopify Development",
    subtitle: "Custom Themes & Stores",
    icon: "shopping-bag",
  },
  {
    id: "bubble",
    title: "Bubble.io Development",
    subtitle: "SaaS & No-Code Apps",
    icon: "globe",
  },
];
