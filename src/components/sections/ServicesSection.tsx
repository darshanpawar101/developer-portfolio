"use client"

import { motion, useReducedMotion } from "framer-motion"
import { Monitor, Server, Cloud, Smartphone } from "lucide-react"

export function ServicesSection() {
  const shouldReduceMotion = useReducedMotion()
  const services = [
    {
      icon: <Monitor className="w-6 h-6 text-accent" />,
      title: "Full Stack Web Development",
      description: "Scalable MERN applications with optimized architecture and elegant UI.",
    },
    {
      icon: <Server className="w-6 h-6 text-accent-warm" />,
      title: "Backend Engineering & APIs",
      description: "Secure REST & GraphQL APIs with JWT, RBAC, and caching strategies.",
    },
    {
      icon: <Cloud className="w-6 h-6 text-accent" />,
      title: "Cloud & DevOps Engineering",
      description: "Docker, Kubernetes, AWS, GCP, and automated CI/CD pipelines.",
    },
    {
      icon: <Smartphone className="w-6 h-6 text-accent-warm" />,
      title: "Mobile App Development",
      description: "React Native cross-platform applications with real-time features.",
    },
  ]

  return (
    <section id="services" className="section-shell relative z-10 bg-background/60 backdrop-blur-xs">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_40%_50%_at_80%_20%,color-mix(in_oklch,var(--accent-warm-glow)_8%,transparent),transparent)] pointer-events-none" aria-hidden />
      <div className="section-content relative z-10">
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <p className="eyebrow mb-4">Expertise</p>
          <h2 className="text-3xl md:text-5xl font-semibold leading-tight mb-4 text-foreground">
            Services / Expertise
          </h2>
          <p className="text-base leading-8 text-muted-foreground max-w-2xl mx-auto">
            Comprehensive technical skills across the entire software development lifecycle.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto">
          {services.map((service, i) => (
            <motion.div
              key={i}
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="p-8 rounded-2xl border border-border bg-card/60 backdrop-blur-md shadow-xl hover:bg-card/90 hover:border-accent/40 transition-colors relative group overflow-hidden"
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,color-mix(in_oklch,var(--accent-glow)_14%,transparent),transparent_50%)] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

              <div className="relative z-10">
                <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/25 flex items-center justify-center mb-6 shadow-inner">
                  {service.icon}
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3 group-hover:text-accent transition-colors">{service.title}</h3>
                <p className="text-base leading-8 text-muted-foreground">{service.description}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
