"use client";

import { motion, useReducedMotion } from "framer-motion";

export function ExperienceSection() {
  const shouldReduceMotion = useReducedMotion();
  const experiences = [
    {
      company: "DynamixE, Inc.",
      role: "Full Stack Software Engineer",
      period: "2023 - Present",
      bullets: [
        "Built scalable project operations management systems handling 1M+ daily rows.",
        "Architected secure JWT-based REST APIs with Role-Based Access Control.",
        "Optimized complex database queries, improving overall API performance by 80%.",
      ],
    },
    {
      company: "Freelance",
      role: "Mobile & Web Developer",
      period: "2023",
      bullets: [
        "Developed cross-platform React Native auction & logistics apps.",
        "Integrated real-time socket updates and push notifications.",
        "Improved user retention by creating a butter-smooth UI, boosting adoption by 20%.",
      ],
    },
    {
      company: "Tekdi Technologies Pvt. Ltd.",
      role: "React Native Developer",
      period: "2023",
      bullets: [
        "Developed mobile features for live auction bidding and item management.",
        "Implemented real-time updates and push notifications for auction events.",
      ],
    },
    {
      company: "Lobb Logistics Truck Central",
      role: "Full-Stack Software Engineer",
      period: "2022",
      bullets: [
        "Enhanced React Native mobile app for freight tracking, increasing adoption rate by 20%.",
        "Integrated third-party APIs for backend communication and order processing.",
      ],
    },
    {
      company: "Accenture",
      role: "Associate Software Engineer",
      period: "2021 - 2022",
      bullets: [
        "Built and maintained scalable energy data monitoring solutions.",
        "Reduced latency by 45% using Redis caching for high-frequency data reads.",
        "Delivered secure, performant backend systems adhering to strict enterprise standards.",
      ],
    },
  ];

  return (
    <section
      id="experience"
      className="section-shell relative z-10 bg-background/10 backdrop-blur-sm"
    >
      <div className="section-content">
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.5 }}
          className="text-center mb-20"
        >
          <p className="eyebrow mb-4">Career</p>
          <h2 className="text-3xl md:text-5xl font-semibold leading-tight mb-4 text-foreground">
            Experience <span className="text-gradient-accent">Timeline</span>
          </h2>
          <p className="text-base leading-8 text-muted-foreground max-w-2xl mx-auto">
            A track record of building performant, scalable solutions across
            varied domains.
          </p>
        </motion.div>

        <div className="relative max-w-4xl mx-auto">
          {/* Vertical Timeline Line (Desktop Only) */}
          <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-[1.5px]  bg-gradient-to-b from-transparent via-border to-transparent -translate-x-1/2" />

          <div className="flex flex-col gap-12 md:gap-24">
            {experiences.map((exp, i) => (
              <motion.div
                key={i}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{
                  duration: 0.6,
                  delay: i * 0.1,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className={`relative flex flex-col md:flex-row items-center gap-8 ${
                  i % 2 === 0 ? "md:flex-row-reverse" : ""
                }`}
              >
                {/* Timeline Dot (Desktop) */}
                <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-background border-2 border-accent accent-glow z-10" />

                {/* Date / Metadata Half */}
                <div
                  className={`w-full md:w-1/2 flex flex-col ${i % 2 === 0 ? "md:items-start" : "md:items-end"} px-4 md:px-12`}
                >
                  <span className="text-sm font-mono text-accent mb-2 px-3 py-1 rounded-full border border-accent/30 bg-accent/10 backdrop-blur-lg">
                    {exp.period}
                  </span>
                  <h3 className="text-xl md:text-2xl font-semibold text-foreground">
                    {exp.company}
                  </h3>
                  <span className="text-base text-muted-foreground mb-4">
                    {exp.role}
                  </span>
                </div>

                {/* Content / Bullets Half */}
                <div className="w-full md:w-1/2 ">
                  <div className="p-8 rounded-xl border border-border bg-card/62 shadow-xl hover:bg-card/90 transition-colors relative group">
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-accent/12 via-accent-warm/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

                    <ul className="space-y-3 relative z-10">
                      {exp.bullets.map((bullet, j) => (
                        <li
                          key={j}
                          className="text-sm md:text-base text-foreground flex items-start gap-3"
                        >
                          <span className="size-1.5 rounded-full bg-accent mt-2 shrink-0" />
                          <span className="leading-relaxed text-sm">
                            {bullet}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
