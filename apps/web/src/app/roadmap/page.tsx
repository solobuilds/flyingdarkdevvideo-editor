import { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { GithubIcon } from "@/components/icons";
import Link from "next/link";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import ReactMarkdown from "react-markdown";
import { cn } from "@/lib/utils";
import { SOCIAL_LINKS } from "@/constants/site";

const roadmapItems: {
  title: string;
  description: string;
  status: {
    text: string;
    type: "complete" | "pending" | "default" | "info";
  };
}[] = [
  {
    title: "Project Launch",
    description:
      "The beginning of FlyingDarkDev! We set up the foundation, created the repository, and established our vision for a truly free, privacy-focused video editor that anyone can use.",
    status: {
      text: "Completed",
      type: "complete",
    },
  },
  {
    title: "Core Interface",
    description:
      "Built a beautiful, modern UI with smooth animations. The main layout, navigation, timeline container, and component architecture that makes editing intuitive and enjoyable.",
    status: {
      text: "Completed",
      type: "complete",
    },
  },
  {
    title: "Timeline Editing",
    description:
      "The heart of video editing. Precise timeline controls, zoom functionality, clip trimming, drag-and-drop arrangement, multi-selection, and smooth playhead scrubbing. **This is where the magic happens.**",
    status: {
      text: "In Progress",
      type: "pending",
    },
  },
  {
    title: "Export & Preview",
    description:
      "Real-time preview engine and professional export capabilities. Multiple format support, quality settings, and optimized rendering - all happening right in your browser.",
    status: {
      text: "Completed",
      type: "complete",
    },
  },
  {
    title: "Text & Typography",
    description:
      "Beautiful text overlays with custom fonts, animations, shadows, and effects. Make your videos pop with stunning typography that captures attention.",
    status: {
      text: "In Progress",
      type: "pending",
    },
  },
  {
    title: "Visual Effects",
    description:
      "A comprehensive effects library - filters, color grading, blur, glow, and more. Transform your footage with professional-grade visual enhancements.",
    status: {
      text: "Coming Soon",
      type: "default",
    },
  },
  {
    title: "Transitions Library",
    description:
      "Smooth, cinematic transitions between clips. Fades, slides, zooms, wipes, and creative effects to make your videos flow seamlessly.",
    status: {
      text: "Coming Soon",
      type: "default",
    },
  },
  {
    title: "AI-Powered Features",
    description:
      "Smart editing tools powered by AI. Auto-captions, background removal, smart cropping, and intelligent suggestions to speed up your workflow.",
    status: {
      text: "Future",
      type: "info",
    },
  },
  {
    title: "Mobile & Desktop Apps",
    description:
      "Native applications for iOS, Android, Windows, and Mac. Edit anywhere with the same powerful features and seamless sync across all your devices.",
    status: {
      text: "Future",
      type: "info",
    },
  },
];

export const metadata: Metadata = {
  title: "Roadmap - FlyingDarkDev",
  description:
    "See what's coming next for FlyingDarkDev - the free video editor that respects your privacy.",
  openGraph: {
    title: "FlyingDarkDev Roadmap - What's Coming Next",
    description:
      "See what's coming next for FlyingDarkDev - the free video editor that respects your privacy.",
    type: "website",
    images: [
      {
        url: "/open-graph/roadmap.jpg",
        width: 1200,
        height: 630,
        alt: "FlyingDarkDev Roadmap",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "FlyingDarkDev Roadmap - What's Coming Next",
    description:
      "See what's coming next for FlyingDarkDev - the free video editor that respects your privacy.",
    images: ["/open-graph/roadmap.jpg"],
  },
};

export default function RoadmapPage() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="relative">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
          <div className="absolute top-1/2 -left-40 w-80 h-80 bg-pink-500/10 rounded-full blur-3xl" />
        </div>
        <div className="relative container mx-auto px-4 py-16">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-10">
              <Link href={SOCIAL_LINKS.github} target="_blank">
                <Badge
                  variant="secondary"
                  className="gap-2 mb-6 bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-orange-500/10 border-purple-500/20"
                >
                  <GithubIcon className="h-3 w-3" />
                  Open Source
                </Badge>
              </Link>
              <h1 className="text-5xl md:text-6xl font-bold tracking-tight mb-6">
                <span className="bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
                  Roadmap
                </span>
              </h1>
              <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
                Our journey to build the best free video editor. See what we're
                working on and what's coming next.
              </p>
            </div>
            <div className="space-y-6">
              {roadmapItems.map((item, index) => (
                <div
                  key={index}
                  className="relative p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm hover:border-purple-500/30 transition-all"
                >
                  <div className="flex items-start gap-4">
                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 text-white font-bold text-sm">
                      {index + 1}
                    </span>
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold text-lg">{item.title}</h3>
                        <Badge
                          className={cn("shadow-none", {
                            "bg-green-500! text-white":
                              item.status.type === "complete",
                            "bg-yellow-500! text-white":
                              item.status.type === "pending",
                            "bg-blue-500! text-white":
                              item.status.type === "info",
                            "bg-foreground/10! text-accent-foreground":
                              item.status.type === "default",
                          })}
                        >
                          {item.status.text}
                        </Badge>
                      </div>
                      <div className="text-muted-foreground leading-relaxed">
                        <ReactMarkdown
                          components={{
                            a: ({ className, children, ...props }) => (
                              <a
                                className={cn(
                                  "text-purple-500 hover:underline",
                                  className
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                {...props}
                              >
                                {children}
                              </a>
                            ),
                            strong: ({ children }) => (
                              <strong className="font-semibold text-foreground">
                                {children}
                              </strong>
                            ),
                          }}
                        >
                          {item.description}
                        </ReactMarkdown>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-12 pt-8 border-t border-white/10">
              <div className="text-center space-y-4">
                <h3 className="text-2xl font-bold bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
                  Want to Contribute?
                </h3>
                <p className="text-muted-foreground max-w-2xl mx-auto">
                  FlyingDarkDev is built by passionate developers. Every
                  contribution helps us create the best free video editor
                  possible.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center mt-6">
                  <Link
                    href={SOCIAL_LINKS.github}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Badge
                      variant="outline"
                      className="text-sm px-4 py-2 hover:bg-purple-500/10 hover:border-purple-500/50 transition-colors"
                    >
                      <GithubIcon className="h-4 w-4 mr-2" />
                      View on GitHub
                    </Badge>
                  </Link>
                  <Link
                    href={SOCIAL_LINKS.discord}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Badge
                      variant="outline"
                      className="text-sm px-4 py-2 hover:bg-purple-500/10 hover:border-purple-500/50 transition-colors"
                    >
                      Join Discord
                    </Badge>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
