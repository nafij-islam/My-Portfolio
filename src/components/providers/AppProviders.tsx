"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const WhatsAppFloat = dynamic(() => import("@/components/ui/WhatsAppFloat"), {
  ssr: false,
});

const queryClient = new QueryClient();

export default function AppProviders({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />

          <div>
            {children}
            {pathname !== "/" && <WhatsAppFloat />}
          </div>
        </TooltipProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}
