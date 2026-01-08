import { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { GithubIcon } from "@/components/icons";
import Link from "next/link";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { SOCIAL_LINKS } from "@/constants/site";

export const metadata: Metadata = {
  title: "About - FlyingDarkDev",
  description:
    "Learn about FlyingDarkDev - the free video editor that empowers creators everywhere.",
  openGraph: {
    title: "About - FlyingDarkDev",
    description:
      "Learn about FlyingDarkDev - the free video editor that empowers creators everywhere.",
    type: "website",
  },
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="relative">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
          <div className="absolute top-1/2 -left-40 w-80 h-80 bg-pink-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-72 h-72 bg-orange-500/10 rounded-full blur-3xl" />
        </div>
        <div className="relative container mx-auto px-4 py-16">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-16">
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
                  About FlyingDarkDev
                </span>
              </h1>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                Empowering creators with professional video editing tools that
                are free, private, and beautiful.
              </p>
            </div>

            <div className="space-y-12">
              <section className="p-8 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <h2 className="text-2xl font-bold mb-4 bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent">
                  Our Mission
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  We believe everyone should have access to powerful video
                  editing tools without barriers. FlyingDarkDev was created to
                  give creators the freedom to express themselves without
                  expensive subscriptions, annoying watermarks, or privacy
                  concerns. Your videos stay on your device - always.
                </p>
              </section>

              <section className="p-8 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <h2 className="text-2xl font-bold mb-4 bg-gradient-to-r from-pink-500 to-orange-400 bg-clip-text text-transparent">
                  Why We Built This
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Video editing software has become increasingly complex and
                  expensive. Many free alternatives add watermarks, require
                  accounts, or upload your videos to their servers. We wanted
                  something different.
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  FlyingDarkDev runs entirely in your browser. No downloads, no
                  installations, no server uploads. Just open the app and start
                  creating. It's that simple.
                </p>
              </section>

              <section className="p-8 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <h2 className="text-2xl font-bold mb-4 bg-gradient-to-r from-orange-400 to-yellow-400 bg-clip-text text-transparent">
                  Our Values
                </h2>
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-semibold text-foreground mb-2">
                      Privacy First
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Your videos never leave your device. We can't see them, we
                      don't want to see them.
                    </p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-2">
                      Truly Free
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      No hidden fees, no premium tiers, no watermarks. Every
                      feature is available to everyone.
                    </p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-2">
                      Beautiful Design
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Professional tools don't have to be ugly. We obsess over
                      every pixel.
                    </p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-2">
                      Community Driven
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Built with feedback from real creators. Your voice shapes
                      our roadmap.
                    </p>
                  </div>
                </div>
              </section>

              <section className="p-8 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <h2 className="text-2xl font-bold mb-4 bg-gradient-to-r from-green-400 to-emerald-500 bg-clip-text text-transparent">
                  The Team
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  FlyingDarkDev is built by DarkDev and a growing community of
                  passionate developers and creators who believe in making video
                  editing accessible to everyone.
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  Want to contribute? We'd love to have you! Check out our
                  GitHub or join our Discord to get started.
                </p>
              </section>

              <div className="text-center pt-8">
                <h3 className="text-2xl font-bold mb-6 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
                  Join Our Community
                </h3>
                <div className="flex flex-wrap justify-center gap-4">
                  <Link
                    href={SOCIAL_LINKS.github}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Badge
                      variant="outline"
                      className="text-sm px-6 py-3 hover:bg-purple-500/10 hover:border-purple-500/50 transition-colors"
                    >
                      <GithubIcon className="h-4 w-4 mr-2" />
                      GitHub
                    </Badge>
                  </Link>
                  <Link
                    href={SOCIAL_LINKS.twitter}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Badge
                      variant="outline"
                      className="text-sm px-6 py-3 hover:bg-pink-500/10 hover:border-pink-500/50 transition-colors"
                    >
                      Twitter
                    </Badge>
                  </Link>
                  <Link
                    href={SOCIAL_LINKS.discord}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Badge
                      variant="outline"
                      className="text-sm px-6 py-3 hover:bg-orange-500/10 hover:border-orange-500/50 transition-colors"
                    >
                      Discord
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
