import dynamic from "next/dynamic";
import { Navbar } from "@/components/layout/Navbar";
import { HeroSection } from "@/components/sections/HeroSection";
import { Footer } from "@/components/layout/Footer";

const AboutSection = dynamic(() => import("@/components/sections/AboutSection").then((mod) => mod.AboutSection));
const MetricsSection = dynamic(() => import("@/components/sections/MetricsSection").then((mod) => mod.MetricsSection));
const ServicesSection = dynamic(() => import("@/components/sections/ServicesSection").then((mod) => mod.ServicesSection));
const ExperienceSection = dynamic(() => import("@/components/sections/ExperienceSection").then((mod) => mod.ExperienceSection));
const ProjectsSection = dynamic(() => import("@/components/sections/ProjectsSection").then((mod) => mod.ProjectsSection));
const TechnicalDepthSection = dynamic(() => import("@/components/sections/TechnicalDepthSection").then((mod) => mod.TechnicalDepthSection));
const ContactSection = dynamic(() => import("@/components/sections/ContactSection").then((mod) => mod.ContactSection));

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
