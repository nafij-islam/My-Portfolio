import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn more about Nafij Islam, a Full-Stack Developer, Shopify Expert, and Bubble.io Developer building modern web applications and e-commerce solutions.",
  alternates: {
    canonical: "https://www.nafij.com/about",
  },
  openGraph: {
    type: "profile",
    title: "About Nafij Islam | Full-Stack Developer & Shopify Expert",
    description:
      "Learn more about Nafij Islam, a Full-Stack Developer, Shopify Expert, and Bubble.io Developer building modern web applications.",
    url: "https://www.nafij.com/about",
    images: [
      {
        url: "/nafij-islam-og.png",
        width: 1919,
        height: 902,
        alt: "About Nafij Islam - Full-Stack Developer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "About Nafij Islam | Full-Stack Developer & Shopify Expert",
    description:
      "Learn more about Nafij Islam, a Full-Stack Developer, Shopify Expert, and Bubble.io Developer.",
    images: ["/nafij-islam-og.png"],
  },
};

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
