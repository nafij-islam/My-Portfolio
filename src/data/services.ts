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

export type ServiceIconName =
  | "layers"
  | "palette"
  | "database"
  | "shopping-bag"
  | "globe"
  | "code";

export interface ServiceItem {
  id: string;
  icon: ServiceIconName;
  title: string;
  description: string;
  features: string[];
}

export const services: ServiceItem[] = [
  {
    id: "full-stack",
    icon: "layers",
    title: "Full Stack Web Development",
    description:
      "I build complete web applications with modern frontend interfaces, powerful backend systems, secure databases, and scalable architecture.",
    features: [
      "React & Next.js",
      "Node.js & Express",
      "Database Architecture",
      "Scalable Systems",
    ],
  },
  {
    id: "frontend",
    icon: "palette",
    title: "Frontend Development",
    description:
      "I create responsive, fast, and interactive user interfaces using React, Next.js, JavaScript, and modern frontend technologies.",
    features: [
      "React.js & Next.js",
      "TypeScript",
      "Tailwind CSS",
      "Performance & Core Web Vitals",
    ],
  },
  {
    id: "backend",
    icon: "database",
    title: "Backend Development",
    description:
      "I develop secure APIs, databases, authentication systems, and backend solutions for modern applications.",
    features: [
      "RESTful & GraphQL APIs",
      "Database Management",
      "Authentication & Security",
      "Server Integration",
    ],
  },
  {
    id: "shopify",
    icon: "shopping-bag",
    title: "Shopify Development",
    description:
      "I help businesses build professional Shopify stores with custom themes, integrations, optimization, and e-commerce solutions.",
    features: [
      "Custom Liquid Themes",
      "App Integration",
      "Store Speed Optimization",
      "Conversion UX Design",
    ],
  },
  {
    id: "bubble",
    icon: "globe",
    title: "Bubble.io Development",
    description:
      "I create scalable no-code applications, SaaS platforms, dashboards, and business automation systems using Bubble.io.",
    features: [
      "SaaS Platforms",
      "Complex Workflows",
      "Custom Database Design",
      "API Connectors",
    ],
  },
  {
    id: "custom-software",
    icon: "code",
    title: "Custom Software Development",
    description:
      "I transform business ideas into custom software solutions designed for performance and growth.",
    features: [
      "SaaS Web Applications",
      "Digital Products",
      "Automation Systems",
      "Custom Web Solutions",
    ],
  },
];

export type ValuePropIconName =
  | "sparkles"
  | "code"
  | "trending-up"
  | "smartphone"
  | "zap"
  | "message-square";

export interface ValueProposition {
  id: string;
  icon: ValuePropIconName;
  title: string;
  description: string;
}

export const valueProps: ValueProposition[] = [
  {
    id: "modern-technology",
    icon: "sparkles",
    title: "Modern Technology",
    description:
      "Utilizing industry-standard frameworks like React, Next.js, Shopify Liquid, and Bubble.io to build future-proof digital products.",
  },
  {
    id: "clean-code",
    icon: "code",
    title: "Clean & Scalable Code",
    description:
      "Writing maintainable, well-documented, and modular code that easily scales with your company's growth.",
  },
  {
    id: "business-focused",
    icon: "trending-up",
    title: "Business-Focused Development",
    description:
      "Aligning engineering architecture directly with your business goals to drive user engagement, conversion rates, and revenue.",
  },
  {
    id: "responsive-design",
    icon: "smartphone",
    title: "Responsive Design",
    description:
      "Delivering pixel-perfect, fluid user experiences that look and function impeccably across mobile, tablet, and desktop devices.",
  },
  {
    id: "fast-performance",
    icon: "zap",
    title: "Fast Performance",
    description:
      "Optimizing Core Web Vitals, asset caching, code splitting, and server responses for lightning-fast page loading speeds.",
  },
  {
    id: "reliable-communication",
    icon: "message-square",
    title: "Reliable Communication",
    description:
      "Transparent milestones, proactive progress updates, and dependable on-time delivery tailored for international clients.",
  },
];
