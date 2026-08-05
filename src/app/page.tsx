import { Navbar } from "@/components/layout/Navbar";
import { HeroSection } from "@/components/sections/HeroSection";
import { AboutSection } from "@/components/sections/AboutSection";
import { MetricsSection } from "@/components/sections/MetricsSection";
import { ServicesSection } from "@/components/sections/ServicesSection";
import { ExperienceSection } from "@/components/sections/ExperienceSection";
import { ProjectsSection } from "@/components/sections/ProjectsSection";
import { TechnicalDepthSection } from "@/components/sections/TechnicalDepthSection";
import { ContactSection } from "@/components/sections/ContactSection";
import { Footer } from "@/components/layout/Footer";

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1 w-full mx-auto overflow-x-hidden">
        <HeroSection />
        <AboutSection />
        <MetricsSection />
        <ServicesSection />
        <ExperienceSection />
        <ProjectsSection />
        <TechnicalDepthSection />
        <ContactSection />
      </main>
      <Footer />
    </div>
  );
}
