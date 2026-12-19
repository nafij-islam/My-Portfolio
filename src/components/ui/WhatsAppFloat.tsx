"use client";

import { FaWhatsapp } from "react-icons/fa";
import { profile } from "@/data/profile";

export const WhatsAppFloat = () => {
  return (
    <a
      href={profile.whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="os-popover os-focus-ring fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 w-12 h-12 rounded-full text-[var(--text)] flex items-center justify-center hover:bg-[var(--fill-hover)] transition-colors"
    >
      <FaWhatsapp size={22} aria-hidden="true" />
    </a>
  );
};

export default WhatsAppFloat;
