"use client"

import { useEffect, useRef } from "react"
import { motion, useInView, animate, useReducedMotion } from "framer-motion"

function Counter({ from, to, suffix = "", duration = 2 }: { from: number, to: number, suffix?: string, duration?: number }) {
  const nodeRef = useRef<HTMLSpanElement>(null)
  const isInView = useInView(nodeRef, { once: true, margin: "-100px" })

  useEffect(() => {
    if (!isInView) return

    const controls = animate(from, to, {
      duration: duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate(value) {
        if (nodeRef.current) {
          nodeRef.current.textContent = Math.round(value).toString() + suffix
        }
      },
    })
    return () => controls.stop()
  }, [from, to, isInView, duration, suffix])

  return <span ref={nodeRef} className="tabular-nums">{from}{suffix}</span>
}

export function MetricsSection() {
  const shouldReduceMotion = useReducedMotion()
  const metrics = [
    { value: 4, suffix: "+", label: "Years Experience" },
    { value: 20, suffix: "+", label: "Projects Delivered" },
    { value: 80, suffix: "%", label: "API Performance Improvement" },
    { value: 45, suffix: "%", label: "Latency Reduction" },
  ]

  return (
    <section id="metrics" className="section-shell relative z-10 border-y border-border bg-background/10 backdrop-blur-xs">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_20%_50%_at_50%_50%,color-mix(in_oklch,var(--accent-glow)_12%,transparent),transparent)]" />

      <div className="section-content relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-4 max-w-5xl mx-auto">
          {metrics.map((metric, i) => (
            <motion.div
              key={i}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              className="flex flex-col items-center justify-center text-center p-6 rounded-xl bg-background/72 backdrop-blur border border-transparent hover:border-accent/25 transition-colors"
            >
              <div className="text-4xl md:text-5xl lg:text-6xl font-semibold tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-accent via-foreground to-muted-foreground mb-4">
                <Counter from={0} to={metric.value} suffix={metric.suffix} />
              </div>
              <p className="text-sm leading-7 text-muted-foreground font-medium uppercase tracking-wider">
                {metric.label}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
