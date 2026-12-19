import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with Nafij Islam for freelance full-stack web development, custom Shopify themes, Bubble.io applications, and web performance optimization.",
  alternates: {
    canonical: "https://www.nafij.com/contact",
  },
  openGraph: {
    type: "website",
    title: "Contact Nafij Islam | Full-Stack Developer & Shopify Expert",
    description:
      "Get in touch with Nafij Islam for full-stack web development, Shopify stores, and Bubble.io applications.",
    url: "https://www.nafij.com/contact",
    images: [
      {
        url: "/nafij-islam-og.png",
        width: 1919,
        height: 902,
        alt: "Contact Nafij Islam - Full-Stack Developer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Contact Nafij Islam | Full-Stack Developer & Shopify Expert",
    description:
      "Contact Nafij Islam for custom websites, Shopify development, and Bubble.io SaaS applications.",
    images: ["/nafij-islam-og.png"],
  },
};

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
