export type SocialPlatform =
  | "github"
  | "linkedin"
  | "twitter"
  | "facebook"
  | "youtube"
  | "whatsapp"
  | "mail";

export interface SocialLink {
  id: SocialPlatform;
  label: string;
  href: string;
}

export type ContactIconName = "mail" | "map-pin" | "phone";

export interface ContactDetail {
  id: string;
  icon: ContactIconName;
  label: string;
  value: string;
  href?: string;
}

export type ProfileStatIconName = "award" | "users" | "coffee" | "heart";

export interface ProfileStat {
  icon: ProfileStatIconName;
  value: string;
  label: string;
}

export type JourneyIconName = "code" | "shopping-bag" | "graduation-cap";

export interface JourneyItem {
  id: number;
  year: string;
  title: string;
  company: string;
  description: string;
  icon: JourneyIconName;
  color: string;
}

export interface NavLinkItem {
  name: string;
  path: string;
}

export interface ProfileData {
  name: string;
  brand: string;
  availabilityLabel: string;
  heroTitle: string;
  heroSubtitle: string;
  heroDescription: string;
  aboutHeadlinePrimary: string;
  aboutHeadlineAccent: string;
  aboutParagraphs: string[];
  avatarUrl: string;
  avatar512Url: string;
  avatar128Url: string;
  avatarBlurDataURL: string;
  avatarAlt: string;
  ogImageUrl: string;
  logoUrl: string;
  missionBannerUrl: string;
  resumeUrl: string;
  resumeFilename: string;
  email: string;
  phone: string;
  whatsappUrl: string;
  linkedinUrl: string;
  bookingUrl: string;
  spotifyUrl: string;
  location: string;
  footerTagline: string;
}

export const profile: ProfileData = {
  name: "Nafij Islam",
  brand: "Nafij",
  availabilityLabel: "Available for freelance projects",
  heroTitle: "Hi, I'm Nafij Islam",
  heroSubtitle: "Full Stack Developer Creating Modern Digital Experiences",
  heroDescription:
    "I am a Full Stack Developer and Web Developer specializing in React, Next.js, Shopify, and Bubble.io. I build modern websites, scalable web applications, SaaS platforms, and e-commerce solutions that help businesses grow online.",
  aboutHeadlinePrimary: "Building Modern",
  aboutHeadlineAccent: "Web Experiences",
  aboutParagraphs: [
    "I am Nafij Islam, a passionate Full Stack Developer and Web Developer from Bangladesh. I specialize in creating modern, fast, and scalable digital solutions using the latest web technologies.",
    "My expertise includes frontend development, backend development, Shopify development, Bubble.io applications, SaaS platforms, and custom web solutions.",
    "I help startups, entrepreneurs, and businesses transform ideas into powerful digital products through clean code, modern design, and performance-focused development.",
  ],
  avatarUrl: "/profile/profile-1200.webp",
  avatar512Url: "/profile/profile-512.webp",
  avatar128Url: "/profile/profile-128.webp",
  avatarBlurDataURL:
    "data:image/webp;base64,UklGRpwAAABXRUJQVlA4IJAAAABQBACdASoQABMAPtFUo0uoJKMhsAgBABoJYwCxDMggtxODqeo5O3P5CBHAAP3RfRJw77stjpqLkQoyt5GT8Wq3gRrd0htPSuIk+a9yESFemBCx2Fsh3tLtgX0effLtHQaVxnHq99/4+Xq9rpA9atQm7Y9uCuexlR1t2b6JN3Z1LTKVjJJE7WkCrpthzp6gAAA=",
  avatarAlt: "Nafij Islam",
  ogImageUrl: "/nafij-islam-og.png",
  logoUrl: "/nafij-islam-logo.png",
  missionBannerUrl: "/bannerimg.jpeg",
  resumeUrl: "/resume/Nafij-Islam-Resume.pdf",
  resumeFilename: "Nafij-Islam-Resume.pdf",
  email: "sahariannafis70@gmail.com",
  phone: "+8801633003462",
  whatsappUrl: "https://wa.me/8801633003462",
  linkedinUrl: "https://www.linkedin.com/in/nafij-islam/",
  // Placeholder booking & Spotify URLs — replace with your live links
  bookingUrl: "https://cal.com/",
  spotifyUrl: "https://open.spotify.com/",
  location: "Dhaka, Bangladesh",
  footerTagline: "Full-Stack & Shopify Developer",
};

export const navLinks: NavLinkItem[] = [
  { name: "Home", path: "/" },
  { name: "About", path: "/about" },
  { name: "Projects", path: "/projects" },
  { name: "Contact", path: "/contact" },
];

export const contactDetails: ContactDetail[] = [
  {
    id: "email",
    icon: "mail",
    label: "Email",
    value: profile.email,
    href: `mailto:${profile.email}`,
  },
  {
    id: "location",
    icon: "map-pin",
    label: "Location",
    value: profile.location,
  },
  {
    id: "phone",
    icon: "phone",
    label: "Phone",
    value: profile.phone,
    href: `tel:${profile.phone}`,
  },
];

export const socialLinks: SocialLink[] = [
  { id: "github", label: "GitHub", href: "https://github.com/nafij-islam/" },
  {
    id: "linkedin",
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/nafij-islam/",
  },
  { id: "twitter", label: "Twitter", href: "https://x.com/nafij_islam1" },
  {
    id: "facebook",
    label: "Facebook",
    href: "https://www.facebook.com/nafijislam99",
  },
  {
    id: "youtube",
    label: "YouTube",
    href: "https://www.youtube.com/@LearnwithNafij",
  },
  { id: "whatsapp", label: "WhatsApp", href: profile.whatsappUrl },
  { id: "mail", label: "Email", href: `mailto:${profile.email}` },
];

export const profileStats: ProfileStat[] = [
  { icon: "award", value: "50+", label: "Projects Completed" },
  { icon: "users", value: "40+", label: "Happy Clients" },
];

export const journeyItems: JourneyItem[] = [
  {
    id: 1,
    year: "2024 - Present",
    title: "Full-Stack Developer",
    company: "Freelance & Personal Projects",
    description:
      "Building responsive and modern web applications using React, Next.js, Tailwind CSS, and robust full-stack technologies.",
    icon: "code",
    color: "from-orange-500 to-amber-500",
  },
  {
    id: 2,
    year: "2024 - Present",
    title: "Backend Developer",
    company: "Freelance & Personal Projects",
    description:
      "Working with backend technologies, APIs, databases, and full-stack application development.",
    icon: "code",
    color: "from-green-500 to-emerald-500",
  },
  {
    id: 3,
    year: "2025 - Present",
    title: "Shopify Developer",
    company: "E-commerce Projects",
    description:
      "Developing and customizing Shopify stores with custom themes, Liquid, and modern e-commerce solutions.",
    icon: "shopping-bag",
    color: "from-violet-500 to-purple-500",
  },
  {
    id: 4,
    year: "2025 - Present",
    title: "Bubble.io Developer",
    company: "No-Code Web Applications",
    description:
      "Creating scalable no-code web applications and automation systems using Bubble.io.",
    icon: "code",
    color: "from-pink-500 to-rose-500",
  },
  {
    id: 5,
    year: "2023 - 2024",
    title: "Computer Course",
    company: "Habiganj Polytechnic Institute",
    description:
      "Completed a computer course with practical training in basic computing and IT skills.",
    icon: "graduation-cap",
    color: "from-blue-500 to-indigo-500",
  },
  {
    id: 6,
    year: "2023 - 2024",
    title: "HSC (Higher Secondary Certificate)",
    company: "Kamalganj Govt. College",
    description:
      "Completed HSC in 2024 with a GPA of 3.75 in Business Studies.",
    icon: "graduation-cap",
    color: "from-orange-500 to-amber-500",
  },
];
