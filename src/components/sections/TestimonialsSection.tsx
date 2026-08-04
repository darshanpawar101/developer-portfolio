"use client"

import { motion } from "framer-motion"
import { Card, CardContent } from "@/components/ui/card"
import { Quote } from "lucide-react"
import Image from "next/image"

export function TestimonialsSection() {
  const testimonials = [
    {
      quote: "The latest portfolio features scalable backend outputs and utilizing cutting-edge caching technqiues. Phenomenal work.",
      author: "Sarah J.",
      role: "CTO at TechCo",
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80"
    },
    {
      quote: "Paul has some outstanding capability to customize complex API logic into neat variable bindings and high-performance responses.",
      author: "David L.",
      role: "Project Lead",
      avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80"
    },
    {
      quote: "Testimonial with name box that focuses on handling multi-process and currency processes.",
      author: "Michael T.",
      role: "Engineering Manager",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80"
    }
  ]

  return (
    <section id="testimonials" className="section-shell relative z-10 border-t border-border bg-background/10">
      <div className="section-content">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <p className="eyebrow mb-4">Testimonials</p>
          <h2 className="text-3xl md:text-5xl font-semibold leading-tight mb-4 text-foreground">
            Testimonials
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {testimonials.map((test, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
            >
              <Card className="h-full bg-card/60 border-border p-6 flex flex-col relative overflow-hidden backdrop-blur-md">
                <Quote className="absolute top-4 right-4 w-24 h-24 text-accent/10 -rotate-12" />
                <CardContent className="p-0 flex-1 flex flex-col relative z-10">
                  <p className="text-base leading-8 text-muted-foreground italic mb-8 flex-1">&ldquo;{test.quote}&rdquo;</p>
                  <div className="flex items-center gap-4">
                    <div className="relative w-12 h-12 rounded-full overflow-hidden bg-muted border border-border">
                      <Image
                        src={test.avatar}
                        alt={test.author}
                        fill
                        className="object-cover"
                        sizes="48px"
                      />
                    </div>
                    <div>
                      <h4 className="font-semibold text-foreground text-sm">{test.author}</h4>
                      <p className="text-xs text-muted-foreground">{test.role}</p>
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
