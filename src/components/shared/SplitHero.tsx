"use client";

import { motion } from "framer-motion";
import { ProfileImage } from "@/components/shared/ProfileImage";

interface SplitHeroProps {
  children: React.ReactNode;
}

/**
 * Shared two-column hero layout matching the About page proportions, spacing, and portrait frame.
 */
export function SplitHero({ children }: SplitHeroProps) {
  return (
    <section className="section-padding">
      <div className="container mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            {children}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <ProfileImage
              priority={false}
              sizes="(max-width: 1023px) 92vw, 45vw"
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
