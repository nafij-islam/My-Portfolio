export interface Testimonial {
  id: number;
  name: string;
  role: string;
  content: string;
  rating: number;
  avatar: string;
}

export const testimonials: Testimonial[] = [
  {
    id: 1,
    name: "Sarah Johnson",
    role: "CEO, TechStart E-Commerce",
    content:
      "Nafij delivered an exceptional custom Shopify store that exceeded our expectations. His Liquid coding skills, performance optimization, and proactive communication made our international launch seamless and profitable.",
    rating: 5,
    avatar:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop",
  },
  {
    id: 2,
    name: "Michael Chen",
    role: "Founder, SaaS Facility Hub",
    content:
      "Working with Nafij on our Bubble.io SaaS platform was an outstanding experience. He built complex workflows, calendar scheduling, and database systems with remarkable speed and precision. A top-tier developer!",
    rating: 5,
    avatar:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop",
  },
  {
    id: 3,
    name: "Emily Davis",
    role: "Product Lead, Digital Ventures",
    content:
      "The full-stack Next.js web application Nafij engineered is blazing fast, fully responsive, and beautifully architected. His dedication to clean code and prompt communication made all the difference.",
    rating: 5,
    avatar:
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop",
  },
];
