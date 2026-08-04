"use client"

import { motion, useReducedMotion } from "framer-motion"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Server, Database, Cloud } from "lucide-react"

export function TechnicalDepthSection() {
  const shouldReduceMotion = useReducedMotion()
  const deepDives = [
    {
      title: "Real-time Distributed Event Processing",
      icon: <Server className="w-6 h-6 text-accent" />,
      domain: "Backend / Node.js",
      problem: "Handling 10k+ concurrent connections processing user activity logs without dropping events or crashing the monolith.",
      architecture: "Decoupled monolithic architecture to microservices. Implemented a Redis publish/subscribe model combined with Apache Kafka for fault-tolerant event streaming.",
      tradeoffs: "Increased initial deployment complexity and latency by ~10ms, but allowed processing to scale horizontally with demand.",
      impact: "Zero dropped events during peak load. Achieved 99.99% uptime for the analytics engine.",
      metrics: ["10k+ Concurrent Conns", "1M+ Events/min", "99.99% Uptime"]
    },
    {
      title: "Cloud Migration & CI/CD Pipeline",
      icon: <Cloud className="w-6 h-6 text-accent-warm" />,
      domain: "DevOps / AWS",
      problem: "Slow, manual deployment process taking 2+ hours and causing frequent regressions in staging environments.",
      architecture: "Containerized application suite with Docker. Deployed to AWS ECS/Fargate. Built automated GitHub Actions pipeline with Terraform for infrastructure as code.",
      tradeoffs: "Steep team learning curve for Terraform. Higher upfront AWS infrastructure cost, offset by developer time saved.",
      impact: "Reduced deployment time from hours to minutes. Eliminated regressions caused by environment differences.",
      metrics: ["5min Deploys", "Zero Downtime", "Docker / AWS ECS"]
    },
    {
      title: "High-Volume Transaction Database",
      icon: <Database className="w-6 h-6 text-accent" />,
      domain: "System Design",
      problem: "SQL database bottlenecks causing timeouts during end-of-month reporting queries for financial data.",
      architecture: "Implemented a read-replica strategy with PostgreSQL. Introduced materialized views for complex aggregations and a Redis caching layer for frequently accessed reports.",
      tradeoffs: "Eventual consistency for non-critical dashboard data (up to 5 mins staleness), but critical writes remained strongly consistent.",
      impact: "Report generation time reduced by 90%. Database CPU utilization dropped from 95% to 40% during peak hours.",
      metrics: ["40% Max CPU", "90% Faster Queries", "Redis / Postgres"]
    }
  ]

  return (
    <section id="technical-depth" className="section-shell relative z-10 w-full bg-background/10">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_40%_50%_at_70%_30%,color-mix(in_oklch,var(--accent-warm-glow)_7%,transparent),transparent)] pointer-events-none" aria-hidden />
      <div className="section-content relative z-10">
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <p className="eyebrow mb-4">Deep Dives</p>
          <h2 className="text-3xl md:text-5xl font-semibold leading-tight mb-4 text-foreground">
            Technical <span className="text-gradient-accent">Depth</span>
          </h2>
          <p className="text-base leading-8 text-muted-foreground max-w-2xl mx-auto">
            Deep dives into complex engineering challenges, system design, and architecture constraints.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-8 ">
          {deepDives.map((item, i) => (
            <motion.div
              key={i}
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.95, y: 30 }}
              whileInView={{ opacity: 1, scale: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.6, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
            >
              <Card className="h-full bg-card/62 backdrop-blur-sm border-border overflow-hidden group hover:border-accent/40 hover:bg-card/90 transition-all duration-500 shadow-xl flex flex-col">
                <CardHeader className="pt-2 pb-4 relative z-10">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="p-3 bg-accent/10 border border-accent/20 rounded-xl">
                      {item.icon}
                    </div>
                    <span className="text-sm font-mono font-medium text-accent px-3 py-1 rounded-full border border-accent/30 bg-accent/10">
                      {item.domain}
                    </span>
                  </div>
                  <CardTitle className="text-xl md:text-2xl font-semibold leading-tight">{item.title}</CardTitle>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col gap-8 relative z-10 text-sm">
                  
                  <div>
                    <h4 className="font-semibold text-foreground mb-1 flex items-center gap-2">
                       Problem Space
                    </h4>
                    <p className="text-muted-foreground leading-relaxed">{item.problem}</p>
                  </div>

                  <div>
                    <h4 className="font-semibold text-foreground mb-1 flex items-center gap-2">
                       Architecture
                    </h4>
                    <p className="text-muted-foreground leading-relaxed">{item.architecture}</p>
                  </div>

                  <div>
                    <h4 className="font-semibold text-foreground mb-1 flex items-center gap-2">
                       Tradeoffs
                    </h4>
                    <p className="text-muted-foreground leading-relaxed italic border-l-2 border-accent/40 pl-3 py-1 ml-1 bg-accent/10 rounded-r">
                      {item.tradeoffs}
                    </p>
                  </div>

                  <div className="mt-auto">
                    <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                       Impact & Metrics
                    </h4>
                    <p className="text-muted-foreground leading-relaxed mb-4">{item.impact}</p>
                    <div className="flex flex-wrap gap-2">
                      {item.metrics.map((metric) => (
                        <Badge key={metric} variant="secondary" className="bg-secondary text-xs border-border rounded-md py-1">
                          {metric}
                        </Badge>
                      ))}
                    </div>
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
