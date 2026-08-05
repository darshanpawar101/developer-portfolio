import type { Metadata } from "next";
import { Syne, Manrope, JetBrains_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { ParticleBackgroundV2 } from "@/components/DynamicParticleBackgroundV2";
import "./globals.css";

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Darshan Pawar | Senior Software Engineer",
    template: "%s | Darshan Pawar",
  },
  description:
    "Senior Frontend Architect & Full Stack Engineer building premium, high-performance web applications with modern technologies.",
  keywords: [
    "Software Engineer",
    "Frontend Architect",
    "Full Stack Developer",
    "React",
    "Next.js",
    "Node.js",
    "TypeScript",
    "Portfolio",
  ],
  authors: [{ name: "Darshan Pawar" }],
  creator: "Darshan Pawar",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://darshanpawar.com",
    title: "Darshan Pawar | Senior Software Engineer",
    description:
      "Senior Frontend Architect & Full Stack Engineer building premium, high-performance web applications with modern technologies.",
    siteName: "Darshan Pawar Portfolio",
  },
  twitter: {
    card: "summary_large_image",
    title: "Darshan Pawar | Senior Software Engineer",
    description:
      "Senior Frontend Architect & Full Stack Engineer building premium, high-performance web applications with modern technologies.",
    creator: "@darshanpawar",
  },
  icons: {
    icon: [{ url: "/favicon.ico", type: "image/x-icon" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="scroll-smooth">
      <body
        suppressHydrationWarning
        className={`${syne.variable} ${manrope.variable} ${jetbrainsMono.variable} font-sans antialiased bg-transparent text-foreground selection:bg-accent/30 selection:text-foreground min-h-screen relative`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          themes={["light", "dark"]}
          enableSystem={false}
          disableTransitionOnChange={false}
        >
          {/* Black hole accretion-disk background (V2) */}
          <ParticleBackgroundV2 />

          <div className="w-full">{children}</div>
        </ThemeProvider>
      </body>
    </html>
  );
}
