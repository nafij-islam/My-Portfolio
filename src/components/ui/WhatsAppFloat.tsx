"use client";

import { useEffect, useRef } from "react";
import { FaWhatsapp } from "react-icons/fa";
import gsap from "gsap";

const WhatsAppFloat = () => {
  const iconRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const el = iconRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const floatTween = gsap.to(el, {
      y: -6,
      duration: 1.4,
      repeat: -1,
      yoyo: true,
      ease: "power1.inOut",
    });

    const glowTween = gsap.to(el, {
      boxShadow: "0px 0px 20px 4px rgba(34,197,94,0.45)",
      duration: 1.6,
      repeat: -1,
      yoyo: true,
      ease: "power1.inOut",
    });

    return () => {
      floatTween.kill();
      glowTween.kill();
    };
  }, []);

  return (
    <a
      ref={iconRef}
      href="https://wa.me/8801633003462"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 w-12 h-12 rounded-full bg-green-500 text-white shadow-lg flex items-center justify-center transition-transform duration-300 hover:scale-110"
    >
      <FaWhatsapp size={24} aria-hidden="true" />
    </a>
  );
};

export default WhatsAppFloat;
