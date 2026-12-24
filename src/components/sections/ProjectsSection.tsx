import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { FadeIn } from "@/components/ui/FadeIn"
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
    image: "/chatty.webp",
    githubUrl: "https://github.com/darshanpawar",
  },
  {
    title: "SplytRite",
    description: "A smart group expense management platform that simplifies splitting and tracking shared expenses among friends, flatmates, and travel groups. It helps users manage shared costs, track contributions, and maintain transparent expense records.",
    tags: ["Android", "iOS"],
    metric: "Android & iOS",
    image: "/splytrite.webp",
    liveUrl: "https://splytrite.in/",
  },
]

export function ProjectsSection() {
  return (
    <section id="projects" className="section-shell relative z-10 bg-background/10 backdrop-blur-sm">
      <div className="section-content">
        <FadeIn className="text-center mb-16">
          <p className="eyebrow mb-4">Portfolio</p>
          <h2 className="text-3xl md:text-5xl font-semibold leading-tight mb-4 text-foreground">
            Featured <span className="text-gradient-accent">Projects</span>
          </h2>
          <p className="text-base leading-8 text-muted-foreground max-w-2xl mx-auto">
            A selection of production-grade systems and applications.
          </p>
        </FadeIn>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {projects.map((project, i) => (
            <FadeIn
              key={project.title}
              delay={i * 0.1}
              y={30}
              duration={0.6}
              scale
              margin="-50px"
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
                      <div className="flex gap-3 opacity-100 translate-y-0 transition-all duration-300 [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:translate-y-2 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0 [@media(hover:hover)_and_(pointer:fine)]:group-focus-within:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-focus-within:translate-y-0">
                        {project.githubUrl && (
                          <a
                            href={project.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`View ${project.title} source code on GitHub`}
                            className="text-muted-foreground hover:text-foreground focus-visible:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-sm"
                          >
                            <Github className="w-5 h-5" />
                          </a>
                        )}
                        {project.liveUrl && (
                          <a
                            href={project.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Visit ${project.title} website`}
                            className="text-muted-foreground hover:text-foreground focus-visible:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-sm"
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
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  )
}
