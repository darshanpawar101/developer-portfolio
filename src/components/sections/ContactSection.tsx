import { Button } from "@/components/ui/button"
import { siteConfig } from "@/lib/site"

export function ContactSection() {
  return (
    <section id="contact" className="section-shell relative bg-background/90">
      <div className="section-content text-center">
        <div className="p-12 md:p-20 rounded-2xl relative overflow-hidden border border-border/70 bg-card/40 backdrop-blur-md">
          <div className="absolute inset-0 bg-hero-highlight pointer-events-none opacity-70" aria-hidden />
          <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/2 w-[600px] h-[600px] bg-accent/10 rounded-full blur-[100px] pointer-events-none" />

          <h2 className="text-3xl md:text-5xl font-semibold leading-tight mb-4 relative z-10">
            Let&apos;s Build High-Performance <br className="hidden md:block" /> Systems Together
          </h2>
          <p className="text-base leading-8 text-muted-foreground relative z-10 mb-10 max-w-xl mx-auto">
            Currently open to new opportunities. Whether you have a question or just want to say hi, I&apos;ll try my best to get back to you!
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 relative z-10">
            <Button asChild size="lg" className="h-12 rounded-full px-6 w-full sm:w-auto">
              <a href={siteConfig.email}>Start a Conversation</a>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 rounded-full px-6 bg-card/70 border-border/80 hover:bg-card/90 w-full sm:w-auto">
              <a href={siteConfig.resumeUrl} target="_blank" rel="noopener noreferrer">
                Download Resume
              </a>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
