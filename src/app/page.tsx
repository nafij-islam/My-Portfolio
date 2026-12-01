import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/home/HeroSection";
import { WhatIDoSection } from "@/components/home/WhatIDoSection";
import { SkillsSection } from "@/components/home/SkillsSection";
import { ServicesSection } from "@/components/home/ServicesSection";
import { WhyChooseMeSection } from "@/components/home/WhyChooseMeSection";
import { ProjectsSection } from "@/components/home/ProjectsSection";
import { ReviewsSection } from "@/components/home/ReviewsSection";

export default function Home() {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="pt-24 md:pt-32">
        <HeroSection />
        <WhatIDoSection />
        <SkillsSection />
        <ProjectsSection />
        <ServicesSection />
        <WhyChooseMeSection />
        <ReviewsSection />
      </main>
      <Footer />
    </div>
  );
}
