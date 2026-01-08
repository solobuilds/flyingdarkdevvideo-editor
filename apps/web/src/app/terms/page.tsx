import { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GithubIcon } from "@/components/icons";
import Link from "next/link";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { SOCIAL_LINKS } from "@/constants/site";

export const metadata: Metadata = {
  title: "Terms of Service - FlyingDarkDev",
  description:
    "FlyingDarkDev's Terms of Service. Fair, transparent terms for our free video editor.",
  openGraph: {
    title: "Terms of Service - FlyingDarkDev",
    description:
      "FlyingDarkDev's Terms of Service. Fair, transparent terms for our free video editor.",
    type: "website",
  },
};

export default function TermsPage() {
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
                  Terms of Service
                </span>
              </h1>
              <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
                Fair and transparent terms for our free video editor.
              </p>
            </div>
            <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
              <CardContent className="p-8 text-base leading-relaxed space-y-8">
                <section>
                  <h2 className="text-2xl font-semibold mb-4 bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent">
                    Welcome to FlyingDarkDev
                  </h2>
                  <p className="mb-4 text-muted-foreground">
                    FlyingDarkDev is a free video editor that runs in your
                    browser. By using our service, you agree to these terms.
                    We've designed these terms to be fair and protect both you
                    and our project.
                  </p>
                  <p className="text-muted-foreground">
                    <strong className="text-foreground">Key principle:</strong>{" "}
                    Your content stays on your device. We never claim ownership
                    of your videos or projects.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold mb-4 bg-gradient-to-r from-pink-500 to-orange-400 bg-clip-text text-transparent">
                    Your Content, Your Rights
                  </h2>
                  <p className="mb-4 text-muted-foreground">
                    <strong className="text-foreground">
                      You own everything you create.
                    </strong>{" "}
                    FlyingDarkDev processes your videos locally on your device,
                    so we never have access to your content. We make no claims
                    to ownership, licensing, or rights over your videos,
                    projects, or any content you create.
                  </p>
                  <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
                    <li>
                      Your videos remain completely private and under your
                      control
                    </li>
                    <li>
                      You retain all intellectual property rights to your
                      content
                    </li>
                    <li>
                      You can export and use your content however you choose
                    </li>
                    <li>No watermarks, no licensing restrictions</li>
                  </ul>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold mb-4 bg-gradient-to-r from-orange-400 to-yellow-400 bg-clip-text text-transparent">
                    How You Can Use FlyingDarkDev
                  </h2>
                  <p className="mb-4 text-muted-foreground">
                    FlyingDarkDev is free for personal and commercial use. You
                    can:
                  </p>
                  <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
                    <li>
                      Create videos for personal, educational, or commercial
                      purposes
                    </li>
                    <li>Use FlyingDarkDev for client work and paid projects</li>
                    <li>
                      Share and distribute videos created with FlyingDarkDev
                    </li>
                  </ul>
                  <p className="text-muted-foreground">
                    <strong className="text-foreground">What we ask:</strong>{" "}
                    Don't use FlyingDarkDev for illegal activities, harassment,
                    or creating harmful content. Be respectful of others and
                    follow applicable laws.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold mb-4 bg-gradient-to-r from-green-400 to-emerald-500 bg-clip-text text-transparent">
                    Account and Service
                  </h2>
                  <p className="mb-4 text-muted-foreground">
                    To use certain features, you may create an account:
                  </p>
                  <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
                    <li>Provide accurate information when signing up</li>
                    <li>
                      Keep your account secure and don't share credentials
                    </li>
                    <li>You're responsible for activity under your account</li>
                    <li>You can delete your account at any time</li>
                  </ul>
                  <p className="text-muted-foreground">
                    FlyingDarkDev is provided "as is" without warranties. While
                    we strive for reliability, we can't guarantee uninterrupted
                    service.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold mb-4 bg-gradient-to-r from-blue-400 to-cyan-500 bg-clip-text text-transparent">
                    Third-Party Content
                  </h2>
                  <p className="mb-4 text-muted-foreground">
                    When using FlyingDarkDev, make sure you have the right to
                    use any content you import:
                  </p>
                  <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
                    <li>
                      Only upload content you own or have permission to use
                    </li>
                    <li>
                      Respect copyright, trademarks, and other intellectual
                      property
                    </li>
                    <li>
                      Don't use copyrighted music, images, or videos without
                      permission
                    </li>
                    <li>
                      You're responsible for any claims related to your content
                    </li>
                  </ul>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold mb-4 bg-gradient-to-r from-violet-500 to-purple-500 bg-clip-text text-transparent">
                    Limitations and Liability
                  </h2>
                  <p className="mb-4 text-muted-foreground">
                    FlyingDarkDev is provided free of charge. To the extent
                    permitted by law:
                  </p>
                  <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
                    <li>We're not liable for any loss of data or content</li>
                    <li>
                      Projects are stored in your browser and may be lost if you
                      clear browser data
                    </li>
                    <li>We're not responsible for how you use the service</li>
                    <li>
                      Our liability is limited to the maximum extent allowed by
                      law
                    </li>
                  </ul>
                  <p className="text-muted-foreground">
                    Since your content stays on your device, we have no way to
                    recover lost projects. Consider exporting important videos
                    when finished editing.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold mb-4 bg-gradient-to-r from-fuchsia-500 to-pink-500 bg-clip-text text-transparent">
                    Contact and Disputes
                  </h2>
                  <p className="mb-4 text-muted-foreground">
                    Questions about these terms or need to report an issue?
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
                    . We prefer to resolve disputes through friendly discussion.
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
