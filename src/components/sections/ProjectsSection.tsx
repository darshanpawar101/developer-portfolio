"use client"

import { motion, useReducedMotion } from "framer-motion"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Github, ExternalLink } from "lucide-react"
import Image from "next/image"

type Project = {
  title: string
  description: string
  tags: string[]
  metric: string
  image: string
  githubUrl?: string
  liveUrl?: string
}

const projects: Project[] = [
  {
    title: "FlowMind Engine",
    description: "A visual workflow automation engine combining AI powered web scraping with node-based orchestration.",
    tags: ["React", "React Flow", "Node.js", "OpenAI API", "Puppeteer/Playwright", "Redis", "Docker"],
    metric: "2k+ concurrent connections",
    image: "/workflow.webp",
    githubUrl: "https://github.com/darshanpawar",
  },
  {
    title: "Chatty – Real-Time Chat",
    description: "A highly scalable real-time chat application with group channels, media sharing, and read receipts.",
    tags: ["React", "Node.js", "Socket.io", "MongoDB"],
    metric: "10k+ concurrent connections",
    image: "/chatty.png",
    githubUrl: "https://github.com/darshanpawar",
  },
  {
    title: "Espresso Mobile App",
    description: "A premium mobile cross-platform application for ordering and managing coffee loyalty rewards.",
    tags: ["React Native", "Firebase", "Stripe"],
    metric: "4.9 App Store Rating",
    image: "/coffeeapp.png",
    githubUrl: "https://github.com/darshanpawar",
  },
]

export function ProjectsSection() {
  const shouldReduceMotion = useReducedMotion()

  return (
    <section id="projects" className="section-shell relative z-10 bg-background/60">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_45%_40%_at_20%_10%,color-mix(in_oklch,var(--accent-glow)_9%,transparent),transparent)] pointer-events-none" aria-hidden />
      <div className="section-content relative z-10">
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <p className="eyebrow mb-4">Portfolio</p>
          <h2 className="text-3xl md:text-5xl font-semibold leading-tight mb-4 text-foreground">
            Featured <span className="text-gradient-accent">Projects</span>
          </h2>
          <p className="text-base leading-8 text-muted-foreground max-w-2xl mx-auto">
            A selection of production-grade systems and applications.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {projects.map((project, i) => (
            <motion.div
              key={project.title}
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.95, y: 30 }}
              whileInView={{ opacity: 1, scale: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.6, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
            >
              <Card className="h-full bg-card/60 border-border overflow-hidden group hover:border-accent/40 hover:bg-card/90 transition-all duration-500 shadow-xl backdrop-blur-md flex flex-col p-3 md:p-4">
                <div className="relative w-full aspect-[16/10] overflow-hidden rounded-lg bg-muted/20 border border-border">
                  <Image
                    src={project.image}
                    alt={project.title}
                    fill
                    loading="lazy"
                    className="object-cover transform group-hover:scale-105 transition-transform duration-700 ease-out opacity-100"
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  />
                </div>

                <CardHeader className="pt-6 pb-2 px-1 relative z-10 flex-none">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono font-medium text-accent px-3 py-1 rounded-full border border-accent/30 bg-accent/10">
                      {project.metric}
                    </span>
                    {(project.githubUrl || project.liveUrl) && (
                      <div className="flex gap-3 opacity-0 group-hover:opacity-100 transition-opacity translate-y-2 group-hover:translate-y-0 duration-300">
                        {project.githubUrl && (
                          <a
                            href={project.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`View ${project.title} source code on GitHub`}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <Github className="w-5 h-5" />
                          </a>
                        )}
                        {project.liveUrl && (
                          <a
                            href={project.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`View ${project.title} live project`}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <ExternalLink className="w-5 h-5" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                  <CardTitle className="text-xl md:text-2xl font-semibold">{project.title}</CardTitle>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col px-1 pb-1 relative z-10">
                  <p className="text-muted-foreground text-sm mb-6 flex-1">{project.description}</p>

                  <div className="flex flex-wrap gap-2 mt-auto">
                    {project.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="bg-secondary border-border text-xs rounded-full px-3 font-medium">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
