"use client";

import Link from "next/link";
import { motion, useMotionValue, useSpring, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { useRef } from "react";

const cardFrameClass =
  "absolute aspect-[4/3] rounded-2xl border border-border/70 bg-card/40 p-1.5 sm:p-2 md:p-3 backdrop-blur-xl shadow-lg shadow-black/5 dark:shadow-black/25 overflow-hidden";

const heroCards = [
  {
    src: "/taskapp.webp",
    alt: "Task Management App",
    href: "#projects",
    wrapClass: `${cardFrameClass} z-10 -rotate-6 top-[0%] left-[0%] w-[78%]`,
    priority: false,
  },
  {
    src: "/finance.webp",
    alt: "Finance Dashboard",
    href: "#projects",
    wrapClass: `${cardFrameClass} z-20 top-[4%] right-[0%] w-[86%]`,
    priority: false,
  },
  {
    src: "/travelapp.webp",
    alt: "Travel Mobile App",
    href: "#projects",
    wrapClass: `${cardFrameClass} z-30 -rotate-6 bottom-[0%] left-[8%] w-[82%]`,
    priority: true,
  },
] as const;

const ease = [0.16, 1, 0.3, 1] as const;

function ImageCard({
  src,
  alt,
  href,
  wrapClass,
  priority = false,
}: {
  src: string;
  alt: string;
  href: string;
  wrapClass: string;
  priority?: boolean;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 120, damping: 22 });
  const sry = useSpring(ry, { stiffness: 120, damping: 22 });

  function handleMove(e: React.MouseEvent<HTMLAnchorElement>) {
    const rect = ref.current!.getBoundingClientRect();
    rx.set(((e.clientY - rect.top - rect.height / 2) / (rect.height / 2)) * -7);
    ry.set(((e.clientX - rect.left - rect.width / 2) / (rect.width / 2)) * 7);
  }
  function handleLeave() {
    rx.set(0);
    ry.set(0);
  }

  return (
    <motion.a
      ref={ref}
      href={href}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        rotateX: srx,
        rotateY: sry,
        transformStyle: "preserve-3d",
        perspective: 800,
      }}
      whileHover={{ scale: 1.025 }}
      transition={{ type: "spring", stiffness: 200, damping: 24 }}
      className={`${wrapClass} group cursor-pointer block`}
      aria-label={`View ${alt} in projects`}
    >
      <div
        className="absolute inset-0 rounded-2xl pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{ boxShadow: "0 0 50px 6px color-mix(in oklch, var(--accent-glow) 40%, transparent)" }}
      />
      <div className="relative w-full h-full rounded-xl overflow-hidden bg-muted ring-1 ring-inset ring-border/50">
        <Image
          src={src}
          alt={alt}
          fill
          priority={priority}
          className="object-cover group-hover:scale-[1.025] transition-transform duration-500"
          sizes="(max-width: 1024px) 100vw, 50vw"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-accent/10 via-transparent to-transparent mix-blend-overlay" />
        <div className="absolute inset-0 bg-gradient-to-t from-background/20 via-background/10 to-transparent" />
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
      </div>
    </motion.a>
  );
}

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

          {/* <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.8, ease, delay: 0.1 }}
            className="flex-[1.35] w-full min-w-0 flex justify-center lg:justify-end mt-8 lg:mt-0 relative z-10"
            style={{ perspective: "1000px" }}
          >
            <div className="relative w-full max-w-full h-[380px] sm:h-[480px] md:h-[600px] lg:h-[720px] xl:h-[800px]">
              <div
                className="absolute inset-6 sm:inset-8 rounded-3xl bg-hero-highlight pointer-events-none opacity-60"
                aria-hidden
              />
              <div className="absolute inset-[8%] sm:inset-[10%] md:inset-[11%] lg:inset-[12%]">
                {heroCards.map((card) => (
                  <ImageCard
                    key={card.src}
                    src={card.src}
                    alt={card.alt}
                    href={card.href}
                    wrapClass={card.wrapClass}
                    priority={card.priority}
                  />
                ))}
              </div>
            </div>
          </motion.div> */}
        </div>
      </section>
    </div>
  );
}
