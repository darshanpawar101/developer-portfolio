import { Github, Linkedin, Mail } from "lucide-react"
import { siteConfig } from "@/lib/site"

const footerLinks = [
  { href: siteConfig.social.linkedin, label: "LinkedIn", icon: Linkedin },
  { href: siteConfig.social.github, label: "GitHub", icon: Github },
  { href: siteConfig.social.email, label: "Email", icon: Mail },
] as const

export function Footer() {
  return (
    <footer className="py-8 border-t border-border bg-background/75 relative">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent" aria-hidden />
      <div className="section-content flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          {footerLinks.map(({ href, label, icon: Icon }) => (
            <a
              key={label}
              href={href}
              target={href.startsWith("mailto:") ? undefined : "_blank"}
              rel={href.startsWith("mailto:") ? undefined : "noopener noreferrer"}
              className="font-mono text-sm quiet-link flex items-center gap-2 hover:text-accent"
            >
              <Icon className="w-4 h-4 text-accent/70" /> {label}
            </a>
          ))}
        </div>
        <p className="text-sm text-muted-foreground mt-4 md:mt-0 font-mono">
          © {new Date().getFullYear()} {siteConfig.name}. All Rights Reserved.
        </p>
      </div>
    </footer>
  )
}
