export type SkillIconName =
  | "palette"
  | "database"
  | "shopping-bag"
  | "globe"
  | "cpu";

export interface SkillItem {
  name: string;
  level: number;
  tags: string[];
}

export interface SkillCategory {
  id: string;
  name: string;
  icon: SkillIconName;
  description: string;
  skills: SkillItem[];
}

export const skillCategories: SkillCategory[] = [
  {
    id: "frontend",
    name: "Frontend Development",
    icon: "palette",
    description:
      "Creating responsive, fast, and interactive user interfaces with modern frameworks.",
    skills: [
      {
        name: "React.js & Next.js",
        level: 95,
        tags: ["App Router", "SSR", "SSG", "Hooks"],
      },
      {
        name: "JavaScript & TypeScript",
        level: 90,
        tags: ["ES6+", "Typed Architecture", "Async"],
      },
      {
        name: "Tailwind CSS & CSS3",
        level: 95,
        tags: ["Responsive UI", "Animations", "Flex/Grid"],
      },
      {
        name: "HTML5 & Web Semantics",
        level: 95,
        tags: ["Accessibility", "SEO HTML", "Core Web Vitals"],
      },
    ],
  },
  {
    id: "backend",
    name: "Backend Development",
    icon: "database",
    description:
      "Architecting secure server environments, database schemas, and RESTful APIs.",
    skills: [
      {
        name: "Node.js & Express",
        level: 85,
        tags: ["REST APIs", "Middleware", "Server Logic"],
      },
      {
        name: "Database Architecture",
        level: 85,
        tags: ["PostgreSQL", "Supabase", "MongoDB"],
      },
      {
        name: "Authentication & Security",
        level: 85,
        tags: ["JWT", "OAuth", "Role-Based Access"],
      },
      {
        name: "API Integration & Webhooks",
        level: 90,
        tags: ["Third-Party APIs", "Webhooks", "JSON"],
      },
    ],
  },
  {
    id: "ecommerce",
    name: "E-Commerce & Shopify",
    icon: "shopping-bag",
    description:
      "Developing custom Shopify themes, liquid templates, and conversion-optimized stores.",
    skills: [
      {
        name: "Shopify Theme Development",
        level: 95,
        tags: ["Liquid", "Custom Sections", "Dawn Theme"],
      },
      {
        name: "Store Customization & Apps",
        level: 95,
        tags: ["App Integrations", "Custom Features"],
      },
      {
        name: "Conversion Rate Optimization",
        level: 90,
        tags: ["Speed Tuning", "Checkout UX", "Mobile First"],
      },
      {
        name: "E-Commerce Architecture",
        level: 90,
        tags: ["Inventory Sync", "Payment Gateways", "SEO"],
      },
    ],
  },
  {
    id: "nocode",
    name: "No-Code & SaaS (Bubble.io)",
    icon: "globe",
    description:
      "Building scalable SaaS applications, workflows, and dashboards with Bubble.io.",
    skills: [
      {
        name: "Bubble.io SaaS Development",
        level: 95,
        tags: ["Full-Stack No-Code", "SaaS Apps", "Dashboards"],
      },
      {
        name: "Workflow & Logic Automation",
        level: 95,
        tags: ["Complex Logic", "Backend Workflows", "Triggers"],
      },
      {
        name: "API Connector & Integrations",
        level: 90,
        tags: ["External APIs", "Stripe", "Webhooks"],
      },
      {
        name: "Database Tuning & Performance",
        level: 90,
        tags: ["Privacy Rules", "Data Structure", "Optimization"],
      },
    ],
  },
  {
    id: "programming",
    name: "Programming & Tools",
    icon: "cpu",
    description:
      "Writing clean, scalable code and using modern developer tooling and version control.",
    skills: [
      {
        name: "JavaScript & TypeScript Programming",
        level: 90,
        tags: ["Data Structures", "Algorithms", "OOP"],
      },
      {
        name: "Software Architecture & Scalability",
        level: 85,
        tags: ["Clean Code", "Design Patterns", "Modularity"],
      },
      {
        name: "Git, GitHub & CI/CD",
        level: 90,
        tags: ["Version Control", "Branches", "Automated Deployments"],
      },
      {
        name: "Problem Solving & Debugging",
        level: 95,
        tags: ["Bug Fixing", "Optimization", "Testing"],
      },
    ],
  },
];
