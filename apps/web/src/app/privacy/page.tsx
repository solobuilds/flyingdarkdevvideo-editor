import { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GithubIcon } from "@/components/icons";
import Link from "next/link";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { SOCIAL_LINKS } from "@/constants/site";

export const metadata: Metadata = {
  title: "Privacy Policy - FlyingDarkDev",
  description:
    "Learn how FlyingDarkDev handles your data and privacy. Your videos stay on your device - always.",
  openGraph: {
    title: "Privacy Policy - FlyingDarkDev",
    description:
      "Learn how FlyingDarkDev handles your data and privacy. Your videos stay on your device - always.",
    type: "website",
  },
};

export default function PrivacyPage() {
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
                  Privacy Policy
                </span>
              </h1>
              <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
                Your privacy matters to us. Here's how we protect your data and
                respect your rights.
              </p>
            </div>
            <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
              <CardContent className="p-8 text-base leading-relaxed space-y-8">
                <section>
                  <h2 className="text-2xl font-semibold mb-4 bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent">
                    Your Videos Stay Private
                  </h2>
                  <p className="mb-4 text-muted-foreground">
                    <strong className="text-foreground">
                      FlyingDarkDev processes all videos locally on your device.
                    </strong>{" "}
                    We never upload, store, or have access to your video files.
                    Your content remains completely private and under your
                    control at all times.
                  </p>
                  <p className="text-muted-foreground">
                    All video editing, rendering, and processing happens in your
                    browser using WebAssembly and local storage. No video data
                    is transmitted to our servers.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold mb-4 bg-gradient-to-r from-pink-500 to-orange-400 bg-clip-text text-transparent">
                    Account Information
                  </h2>
                  <p className="mb-4 text-muted-foreground">
                    When you create an account, we only collect:
                  </p>
                  <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
                    <li>Email address (for account access)</li>
                    <li>
                      Profile information from Google OAuth (if you choose to
                      sign in with Google)
                    </li>
                  </ul>
                  <p className="mb-4 text-muted-foreground">
                    <strong className="text-foreground">
                      We do NOT store your projects on our servers.
                    </strong>{" "}
                    All project data, including names, thumbnails, and creation
                    dates, is stored locally in your browser using IndexedDB.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold mb-4 bg-gradient-to-r from-orange-400 to-yellow-400 bg-clip-text text-transparent">
                    Analytics
                  </h2>
                  <p className="mb-4 text-muted-foreground">
                    We use privacy-focused analytics to understand how people
                    use FlyingDarkDev. We never collect personal information,
                    track individual users, or store any data that could
                    identify you.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold mb-4 bg-gradient-to-r from-green-400 to-emerald-500 bg-clip-text text-transparent">
                    Local Storage & Cookies
                  </h2>
                  <p className="mb-4 text-muted-foreground">
                    We use browser local storage and IndexedDB to:
                  </p>
                  <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
                    <li>Save your projects locally on your device</li>
                    <li>Remember your editor preferences and settings</li>
                    <li>Keep you logged in across browser sessions</li>
                  </ul>
                  <p className="text-muted-foreground">
                    All data stays on your device and can be cleared at any time
                    through your browser settings.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold mb-4 bg-gradient-to-r from-blue-400 to-cyan-500 bg-clip-text text-transparent">
                    Your Rights
                  </h2>
                  <p className="mb-4 text-muted-foreground">
                    You have complete control over your data:
                  </p>
                  <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
                    <li>
                      Delete your account and all associated data at any time
                    </li>
                    <li>Export your project data</li>
                    <li>Clear local storage to remove all saved projects</li>
                    <li>Contact us with any privacy concerns</li>
                  </ul>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold mb-4 bg-gradient-to-r from-violet-500 to-purple-500 bg-clip-text text-transparent">
                    Contact Us
                  </h2>
                  <p className="mb-4 text-muted-foreground">
                    Questions about this privacy policy or how we handle your
                    data?
                  </p>
                  <p className="text-muted-foreground">
                    Reach out on{" "}
                    <a
                      href={SOCIAL_LINKS.twitter}
                      target="_blank"
                      rel="noopener"
                      className="text-purple-500 hover:underline"
                    >
                      Twitter
                    </a>{" "}
                    or join our{" "}
                    <a
                      href={SOCIAL_LINKS.discord}
                      target="_blank"
                      rel="noopener"
                      className="text-purple-500 hover:underline"
                    >
                      Discord community
                    </a>
                    .
                  </p>
                </section>

                <p className="text-sm text-muted-foreground mt-8 pt-8 border-t border-white/10">
                  Last updated: January 2026
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
