"use client";

import { motion } from "framer-motion";
import { Star, Quote } from "lucide-react";
import { testimonials } from "@/data/testimonials";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
    },
  },
};

const item = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0 },
};

export const ReviewsSection = () => {
  return (
    <section className="section-padding bg-card/30">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <span className="text-[12px] font-semibold text-[var(--text-2)] mb-3 block">
            Client Testimonials
          </span>
          <h2 className="text-[20px] font-semibold mb-3 text-[var(--text)]">
            What Clients Say
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Feedback from international founders, e-commerce brand owners, and business leaders who trusted me with their digital products.
          </p>
        </motion.div>

        <motion.div
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          className="grid md:grid-cols-3 gap-6 lg:gap-8"
        >
          {testimonials.map((review) => (
            <motion.div
              key={review.id}
              variants={item}
              className="p-8 rounded-2xl glass relative flex flex-col justify-between hover:border-primary/40 transition-all duration-300"
            >
              <div>
                <Quote className="absolute top-6 right-6 text-primary/20" size={36} />
                <div className="flex items-center gap-1 mb-4">
                  {Array.from({ length: review.rating }).map((_, i) => (
                    <Star
                      key={i}
                      size={16}
                      className="fill-primary text-primary"
                    />
                  ))}
                </div>
                <p className="text-muted-foreground text-sm mb-6 relative z-10 leading-relaxed italic">
                  &quot;{review.content}&quot;
                </p>
              </div>
              <div className="flex items-center gap-4 pt-4 border-t border-white/5">
                <img
                  src={review.avatar}
                  alt={`${review.name} - Testimonial for Nafij Islam`}
                  className="w-12 h-12 rounded-full object-cover ring-2 ring-primary/20"
                />
                <div>
                  <p className="font-semibold text-sm">{review.name}</p>
                  <p className="text-xs text-muted-foreground">{review.role}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};
