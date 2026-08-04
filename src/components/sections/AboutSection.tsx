export function AboutSection() {
  return (
    <section id="about" className="section-shell relative bg-background/60 backdrop-blur-xs">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_40%_at_50%_0%,color-mix(in_oklch,var(--accent-glow)_10%,transparent),transparent)] pointer-events-none" aria-hidden />
      <div className="section-content relative z-10">
        <div className="text-center mb-16">
          <p className="eyebrow mb-4">About</p>
          <h2 className="text-3xl md:text-5xl font-semibold leading-tight mb-4 text-foreground">
            Building With <span className="text-gradient-accent">Purpose</span>
          </h2>
          <p className="text-base leading-8 text-muted-foreground max-w-3xl mx-auto">
            Based in Pune, India. Passionate about building secure, scalable, and
            high-performance products using modern web technologies and DevOps best practices.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
          {[
            { label: "Experience", value: "4+ Years" },
            { label: "Development", value: "Cloud-Native" },
            { label: "Automation", value: "CI/CD" },
            { label: "Optimization", value: "Performance" },
          ].map((stat, i) => (
            <div
              key={i}
              className="flex flex-col items-center justify-center p-6 rounded-xl border border-border bg-card/62 backdrop-blur-sm hover:border-accent/40 hover:bg-card/80 transition-colors group"
            >
              <span className="text-xl md:text-2xl font-semibold text-foreground mb-2 text-center group-hover:text-accent transition-colors">
                {stat.value}
              </span>
              <span className="text-sm leading-7 text-muted-foreground text-center uppercase tracking-wider">
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
