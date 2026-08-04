import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { ParticleBackground } from "@/components/DynamicParticleBackground";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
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
    icon: "public/favicon.ico",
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
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-transparent text-foreground selection:bg-primary/30 selection:text-primary min-h-screen relative`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          themes={["light", "dark"]}
          enableSystem={false}
          disableTransitionOnChange={false}
        >
          {/* Particle Background with React Three Fiber */}
          <ParticleBackground />

          <div className="w-full">{children}</div>
        </ThemeProvider>
      </body>
    </html>
  );
}
