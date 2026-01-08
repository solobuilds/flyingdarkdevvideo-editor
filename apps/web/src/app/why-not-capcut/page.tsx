import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GithubIcon } from "@/components/icons";
import Link from "next/link";
import { SOCIAL_LINKS } from "@/constants/site";
import { ArrowRight } from "lucide-react";

export default function WhyNotCapcut() {
  return (
    <div className="min-h-screen bg-background px-5">
      <Header />

      <main className="relative mt-12">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
          <div className="absolute top-1/2 -left-40 w-80 h-80 bg-pink-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-72 h-72 bg-orange-500/10 rounded-full blur-3xl" />
        </div>

        <div className="absolute inset-0 -z-10 opacity-30 pointer-events-none">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#8882_1px,transparent_1px),linear-gradient(to_bottom,#8882_1px,transparent_1px)] bg-[size:50px_50px]" />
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
                  Fuck CapCut
                </span>
              </h1>
              <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
                Roasting time, so get ready motherfucker. Here is why you should
                stop getting scammed by big tech and switch to something that
                actually respects you.
              </p>
            </div>

            <div className="space-y-12">
              <Card className="bg-white/5 backdrop-blur-sm border border-white/10 overflow-hidden">
                <CardContent className="p-8">
                  <h2 className="text-3xl font-bold mb-6 bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent">
                    Seriously, what the fuck else do you want?
                  </h2>
                  <p className="text-lg mb-6 text-muted-foreground">
                    You probably use CapCut and think your video editing is
                    special. You think your fucking TikTok with 47 transitions
                    and 12 different fonts is going to get you some viral fame.
                    You think loading up every goddamn effect in their library
                    makes your content better. Wrong, motherfucker. Let me
                    describe what CapCut actually gives you:
                  </p>
                  <ul className="text-lg space-y-4 mb-6 list-none">
                    <li className="flex items-start gap-3">
                      <span className="text-red-500 mt-1">✕</span>
                      <span>A paywall every time you breathe</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="text-red-500 mt-1">✕</span>
                      <span>Terms of service that steal your shit</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="text-red-500 mt-1">✕</span>
                      <span>
                        More "Get Pro" dialogs than a Windows 95 error message
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="text-red-500 mt-1">✕</span>
                      <span>
                        Features that disappear behind paywalls while you're
                        using them
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="text-red-500 mt-1">✕</span>
                      <span>Bugs disguised as "premium features"</span>
                    </li>
                  </ul>
                  <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20">
                    <p className="text-lg font-bold text-red-400">
                      Well guess what, motherfucker: You. Are. Getting. Scammed.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
                <CardContent className="p-8">
                  <h2 className="text-3xl font-bold mb-6 bg-gradient-to-r from-pink-500 to-orange-400 bg-clip-text text-transparent">
                    The "Get Pro" dialog is everywhere
                  </h2>
                  <p className="text-lg mb-6 text-muted-foreground leading-relaxed">
                    This motherfucking dialog pops up more than ads on a pirated
                    movie site. Want to add a transition? Get Pro. Want to
                    export without their watermark? Get Pro. Want to use more
                    than 2 fonts? Get fucking Pro, peasant.
                  </p>
                  <p className="text-lg text-muted-foreground leading-relaxed">
                    Did you seriously think you could edit a video without
                    seeing this dialog 47 times? You click one button and BAM -
                    there it is again, asking for your credit card like a
                    desperate ex asking for money.
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
                <CardContent className="p-8">
                  <h2 className="text-3xl font-bold mb-6 bg-gradient-to-r from-orange-400 to-yellow-400 bg-clip-text text-transparent">
                    Everything costs money now
                  </h2>
                  <p className="text-lg mb-6 text-muted-foreground leading-relaxed">
                    You dumbass. You thought CapCut was free, but no. Free means
                    they let you open the app. Everything else costs money.
                    Basic shake effect? That'll be $20/month. A decent
                    transition that isn't "fade"? Pay up, motherfucker.
                  </p>
                  <p className="text-lg mb-6 text-muted-foreground leading-relaxed">
                    Here's my favorite piece of bullshit: You import an MP3 file
                    - you know, AUDIO - and try to export. "Sorry, can't export
                    because you're using our premium extract audio feature!"
                  </p>
                  <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20 mb-6">
                    <p className="text-lg font-bold text-purple-400">
                      My MP3 was already fucking audio, you absolute morons.
                    </p>
                  </div>
                  <p className="text-lg text-muted-foreground leading-relaxed">
                    But wait, there's more! If you drag that same MP3 to their
                    media panel first, then to the timeline, it magically
                    works. This isn't a bug, it's a fucking scam disguised as
                    software engineering.
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
                <CardContent className="p-8">
                  <h2 className="text-3xl font-bold mb-6 bg-gradient-to-r from-green-400 to-emerald-500 bg-clip-text text-transparent">
                    Their Terms of Service are insane
                  </h2>
                  <p className="text-lg mb-6 text-muted-foreground leading-relaxed">
                    Look at this shit. You upload your content and they
                    basically say "thanks for the free content, we own it now,
                    but if Disney sues anyone, that's your problem."
                  </p>
                  <div className="space-y-4 mb-6">
                    <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                      <p className="font-semibold mb-2">
                        CapCut's Terms of Service:
                      </p>
                      <p className="text-muted-foreground italic">
                        "We get full rights to use, modify, distribute, and
                        monetize everything you upload - permanently and
                        without paying you shit. But you're still responsible if
                        anything goes wrong."
                      </p>
                    </div>
                    <p className="text-lg font-bold text-emerald-400">
                      Translation: "We'll make money off your viral video, you
                      handle the lawsuits."
                    </p>
                  </div>
                </CardContent>
              </Card>

              <section className="py-12 border-t border-white/10 mt-16">
                <h2 className="text-4xl font-bold text-center mb-12 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
                  Why FlyingDarkDev is Different
                </h2>
                <div className="grid md:grid-cols-2 gap-6">
                  <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
                    <CardContent className="p-6">
                      <h3 className="text-xl font-bold mb-3 text-purple-400">
                        100% Privacy
                      </h3>
                      <p className="text-muted-foreground">
                        Your videos never leave your device. We don't have
                        servers to "steal" your content. Everything is processed
                        locally in your browser.
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
                    <CardContent className="p-6">
                      <h3 className="text-xl font-bold mb-3 text-pink-400">
                        Truly Free
                      </h3>
                      <p className="text-muted-foreground">
                        No watermarks. No "Get Pro" dialogs. No monthly
                        subscriptions. Just a powerful video editor that stays
                        out of your way.
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
                    <CardContent className="p-6">
                      <h3 className="text-xl font-bold mb-3 text-orange-400">
                        Open Source
                      </h3>
                      <p className="text-muted-foreground">
                        You can see exactly how it works. No hidden trackers, no
                        shady background processes. Just code built by the
                        community.
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
                    <CardContent className="p-6">
                      <h3 className="text-xl font-bold mb-3 text-emerald-400">
                        You Own Your Content
                      </h3>
                      <p className="text-muted-foreground">
                        Our terms are simple: You own it. We make no claims to
                        your projects. Ever.
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </section>

              <div className="text-center py-16">
                <h2 className="text-3xl font-bold mb-6 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
                  Stop Being the Product
                </h2>
                <p className="text-lg text-muted-foreground mb-10 max-w-2xl mx-auto">
                  If you're not paying for the product, you are the product.
                  But with FlyingDarkDev, you're the creator.
                </p>
                <Link href="/projects">
                  <Button
                    size="lg"
                    className="px-8 h-14 text-lg bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 hover:opacity-90 border-0 shadow-lg shadow-purple-500/25"
                  >
                    Start Creating for Free
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
              </div>

              <div className="text-sm text-muted-foreground text-center italic opacity-50 pb-8">
                "Good software gets out of your way." - Some smart motherfucker
                who definitely wasn't working at CapCut
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
