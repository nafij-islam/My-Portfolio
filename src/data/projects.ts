export type ProjectCategory = "Shopify" | "Bubble.io" | "Next.js" | "Full Stack";

export interface ProjectItem {
  id: number | string;
  title: string;
  subtitle: string;
  problem: string;
  solution: string;
  result: string;
  description: string;
  tags: string[];
  image: string;
  liveUrl: string;
  githubUrl: string;
  category: ProjectCategory | string;
  featured?: boolean;
}

export const projectCategories = ["All", "Shopify", "Bubble.io", "Full Stack"] as const;

export const projects: ProjectItem[] = [
  {
    id: 12,
    title: "Move Store",
    subtitle: "Custom Shopify E-Commerce Store",
    problem:
      "Move Store in the Netherlands needed an ultra-fast, localized storefront with custom filtering and instant checkout.",
    solution:
      "Engineered bespoke Shopify Liquid templates with responsive Tailwind styling and optimized cart flows.",
    result: "Significantly boosted mobile conversion rates and reduced page load times.",
    description:
      "Developed a high-performance custom Shopify e-commerce platform with bespoke Liquid sections, optimized UX, and conversion-focused checkout.",
    tags: ["Shopify", "Liquid", "Theme Dev", "Tailwind CSS", "UX"],
    image: "/movestore.png",
    // Disabled broken external domain (ENOTFOUND); restore once client domain is active again
    liveUrl: "#",
    githubUrl: "#",
    category: "Shopify",
    featured: true,
  },
  {
    id: 10,
    title: "The Ball Hall",
    subtitle: "Full-Stack SaaS Web Application",
    problem:
      "Sports facility needed automated court booking, tournament scheduling, and player profile management.",
    solution:
      "Built a scalable SaaS platform on Bubble.io with interactive calendar workflows, payment gateways, and role dashboards.",
    result: "Automated 100% of facility reservations and customer booking operations.",
    description:
      "A high-performance custom SaaS platform built on Bubble.io for sports facility scheduling, booking management, and interactive user dashboards.",
    tags: ["Bubble.io", "No-Code", "SaaS Platform", "Web App", "UI/UX"],
    image: "/growshow.png",
    // Disabled external domain (redirected to bubble.io/domain_not_supported 404); restore when updated
    liveUrl: "#",
    githubUrl: "#",
    category: "Bubble.io",
    featured: true,
  },
  {
    id: 11,
    title: "Timeless Media Box",
    subtitle: "Luxury Shopify Brand Storefront",
    problem:
      "Client required a luxury-grade product showcase with custom transitions and fluid purchase flows.",
    solution:
      "Developed custom Shopify theme with interactive sliders, fluid micro-interactions, and tailored Liquid templates.",
    result: "Elevated brand prestige and maximized average order value.",
    description:
      "A custom-designed, premium Shopify store designed for Timeless Media Box, featuring elegant product showcases, smooth transitions, and custom Liquid integration.",
    tags: ["Shopify", "Liquid", "Custom Sections", "Tailwind CSS", "UX"],
    image: "/timelapess.png",
    liveUrl: "https://timelessmediabox.com/",
    githubUrl: "#",
    category: "Shopify",
    featured: true,
  },
  {
    id: 9,
    title: "Try Nurova",
    subtitle: "High-Ticket Shopify Storefront",
    problem:
      "High-ticket lifestyle brand needed custom visual storytelling sections and fast mobile loading times.",
    solution:
      "Architected custom Shopify Liquid sections with conversion-optimized layouts and lazy-loaded assets.",
    result: "Reduced bounce rates by 35% and increased add-to-cart conversions.",
    description:
      "A custom-designed, premium Shopify store built for Nurova, showcasing luxury branding, custom layouts, and custom Liquid theme development.",
    tags: ["Shopify", "Liquid", "Theme Dev", "Tailwind CSS", "UX"],
    image: "/trynurova.png",
    // Disabled broken external domain (TLS handshake failure); restore when updated
    liveUrl: "#",
    githubUrl: "#",
    category: "Shopify",
    featured: true,
  },
  {
    id: 8,
    title: "Catch 'Em Claw Arcade",
    subtitle: "Interactive E-Commerce & Inquiry Platform",
    problem:
      "Specialized arcade machine seller required an intuitive catalog with inquiry workflows and custom specification grids.",
    solution:
      "Custom Shopify theme design with responsive machine specs, interactive gallery widgets, and lead generation forms.",
    result: "Streamlined B2B and B2C sales inquiries with structured technical specs.",
    description:
      "A custom-designed, premium Shopify store for claw arcade machines featuring custom catalog navigation, collection grids, and responsive layouts.",
    tags: ["Shopify", "Liquid", "Theme Dev", "Custom UI", "UX"],
    image: "/healthcare.png",
    liveUrl: "https://catchemclawarcade.com/",
    githubUrl: "#",
    category: "Shopify",
    featured: true,
  },
  {
    id: 7,
    title: "OneMat",
    subtitle: "D2C Shopify E-Commerce Experience",
    problem:
      "Premium prayer mat brand needed a tailored direct-to-consumer store with custom bundle selections and smooth purchase flows.",
    solution:
      "Designed custom Shopify Liquid templates with interactive bundle builders, smooth animations, and optimized checkout.",
    result: "Achieved notable increases in average session duration and customer conversions.",
    description:
      "A custom-designed, premium Shopify store selling high-quality prayer mats with tailored layouts, smooth animations, and custom Liquid templates.",
    tags: ["Shopify", "Liquid", "Theme Dev", "CSS Animations", "UI/UX"],
    image: "/onemat.jpg",
    liveUrl: "https://onemat.world/",
    githubUrl: "#",
    category: "Shopify",
    featured: true,
  },
  {
    id: 1,
    title: "Modern E-Commerce Web App",
    subtitle: "Full-Stack React & Tailwind Store",
    problem:
      "Needed a modern web application frontend with responsive layout and instant state management.",
    solution:
      "Developed with React, Tailwind CSS, and TanStack Query for dynamic product filtering and checkout flows.",
    result: "Ultra-fast response time and modern responsive UX.",
    description:
      "A modern full-stack web application with custom design, seamless checkout experience, and advanced filtering options.",
    tags: ["React", "TypeScript", "Tailwind CSS", "TanStack"],
    image: "/Ecommerce.png",
    liveUrl: "#",
    githubUrl: "#",
    category: "Full Stack",
  },
  {
    id: 2,
    title: "Analytics SaaS Dashboard",
    subtitle: "Full-Stack Metrics & Data Platform",
    problem:
      "Businesses required real-time metrics tracking and team collaboration dashboard.",
    solution:
      "Engineered full-stack analytics platform with React, TypeScript, secure authentication, and data visualization.",
    result: "Fast, responsive real-time data monitoring and streamlined workflow management.",
    description:
      "A comprehensive analytics dashboard with real-time data visualization, authentication, and user management.",
    tags: ["React", "TypeScript", "Node.js", "Chart.js"],
    image: "/quater.png",
    liveUrl: "#",
    githubUrl: "#",
    category: "Full Stack",
  },
  {
    id: 3,
    title: "Creative Portfolio Platform",
    subtitle: "Interactive Web Experience",
    problem:
      "Creative agency needed high-impact visual storytelling and fluid web animations.",
    solution:
      "Built with Next.js, Framer Motion, and GSAP for cinematic transitions and smooth scrolling.",
    result: "Award-winning visual aesthetics and zero lag on mobile devices.",
    description:
      "A creative digital portfolio platform featuring bespoke animations and responsive gallery layouts.",
    tags: ["Next.js", "Framer Motion", "GSAP", "Tailwind"],
    image: "/fins.png",
    liveUrl: "#",
    githubUrl: "#",
    category: "Full Stack",
  },
];

export const featuredProjects: ProjectItem[] = projects.filter(
  (project) => project.featured
);
