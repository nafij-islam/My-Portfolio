import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Featured Projects",
  description:
    "Explore featured projects by Nafij Islam, including custom Shopify stores, Bubble.io web applications, and full-stack React / Next.js web applications.",
  alternates: {
    canonical: "https://www.nafij.com/projects",
  },
  openGraph: {
    type: "website",
    title: "Featured Projects | Nafij Islam - Full-Stack Developer",
    description:
      "Explore featured projects by Nafij Islam, including custom Shopify stores, Bubble.io web applications, and React / Next.js projects.",
    url: "https://www.nafij.com/projects",
    images: [
      {
        url: "/nafij-islam-og.png",
        width: 1919,
        height: 902,
        alt: "Featured Projects by Nafij Islam",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Featured Projects | Nafij Islam - Full-Stack Developer",
    description:
      "Explore featured Shopify, Bubble.io, and Next.js projects by Nafij Islam.",
    images: ["/nafij-islam-og.png"],
  },
};

export default function ProjectsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
