"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/button";

const ease = [0.16, 1, 0.3, 1] as const;

export function HeroSection() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="relative">
      <section
        id="hero"
        className="relative min-h-svh flex items-center pt-24 pb-16 lg:pb-12"
        style={{ zIndex: 2 }}
      >
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border to-transparent" />

        <div className="section-content flex flex-col lg:flex-row items-center justify-between pb-12 gap-12 lg:gap-16">
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease }}
            className="flex-1 text-center lg:text-left max-w-lg lg:max-w-md xl:max-w-lg mx-auto lg:mx-0 relative z-20 shrink-0"
          >
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, delay: 0.1 }}
              className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full border border-accent/30 bg-accent/10 text-sm font-medium text-foreground mb-8 backdrop-blur shadow-sm cursor-default select-none"
            >
              <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_0_4px_rgba(52,211,153,0.14)]" />
              Available for new opportunities
            </motion.div>

            <h1 className="text-[clamp(2.1rem,9vw,4.25rem)] font-semibold leading-[1] lg:leading-[0.98] mb-5">
              Engineering <br className="hidden md:block" />
              <span className="text-gradient-accent">Scalable Digital</span>
              <br />
              <span className="text-gradient-accent">Experiences</span>
            </h1>

            <motion.p
              initial={shouldReduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="text-lg leading-8 text-foreground mb-7 max-w-md mx-auto lg:mx-0 px-4 sm:px-0"
            >
              Senior Frontend Architect &amp; Full Stack Engineer building premium, high-performance
              web applications with modern technologies.
            </motion.p>

            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.45 }}
              className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 px-4 sm:px-0"
            >
              <Button asChild size="lg" className="h-12 rounded-full px-6 w-full sm:w-auto">
                <Link href="#projects">View Featured Work</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 rounded-full px-6 w-full sm:w-auto bg-card/70 border-border/80"
              >
                <Link href="#contact">Contact Me</Link>
              </Button>
            </motion.div>

            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.65 }}
              className="flex gap-8 mt-10 justify-center lg:justify-start px-4 sm:px-0"
            >
              {[
                { value: "4+", label: "Years Exp." },
                { value: "20+", label: "Projects" },
                { value: "99%", label: "Satisfaction" },
              ].map(({ value, label }) => (
                <div key={label} className="flex flex-col items-center lg:items-start gap-0.5">
                  <span className="text-xl sm:text-2xl font-semibold text-foreground">{value}</span>
                  <span className="text-sm leading-7 text-muted-foreground">{label}</span>
                </div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
