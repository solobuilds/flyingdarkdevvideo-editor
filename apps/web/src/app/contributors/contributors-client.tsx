"use client";

import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Users,
  GitCommit,
  ExternalLink,
  Sparkles,
  Trophy,
  Crown,
  Star,
} from "lucide-react";
import Link from "next/link";
import {
  GithubIcon,
  MarbleIcon,
  VercelIcon,
  DataBuddyIcon,
} from "@/components/icons";

interface Contributor {
  id: number;
  login: string;
  avatar_url: string;
  html_url: string;
  contributions: number;
  type: string;
}

interface ExternalTool {
  name: string;
  description: string;
  url: string;
  icon: string;
}

interface ContributorsClientProps {
  contributors: Contributor[];
  externalTools: ExternalTool[];
}

const gradients = [
  "from-purple-500 to-indigo-500",
  "from-pink-500 to-rose-500",
  "from-orange-500 to-amber-500",
  "from-green-500 to-emerald-500",
  "from-blue-500 to-cyan-500",
  "from-violet-500 to-purple-500",
];

export function ContributorsClient({
  contributors,
  externalTools,
}: ContributorsClientProps) {
  const topContributors = contributors.slice(0, 3);
  const otherContributors = contributors.slice(3);
  const totalContributions = contributors.reduce(
    (sum, c) => sum + c.contributions,
    0
  );

  const IconComponents: Record<
    string,
    React.ComponentType<{ className?: string; size?: number }>
  > = {
    MarbleIcon,
    VercelIcon,
    DataBuddyIcon,
  };

  return (
    <main className="relative overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/20 rounded-full blur-3xl animate-pulse delay-1000" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-orange-500/10 rounded-full blur-3xl" />
      </div>

      <div className="absolute inset-0 -z-10 opacity-30">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#8882_1px,transparent_1px),linear-gradient(to_bottom,#8882_1px,transparent_1px)] bg-[size:50px_50px]" />
      </div>

      <section className="py-24 px-4">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="mb-6"
            >
              <Link
                href="https://github.com/solobuilds/flyingdarkdev-video-editor"
                target="_blank"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-orange-500/10 border border-purple-500/20 text-sm font-medium hover:border-purple-500/40 transition-colors"
              >
                <GithubIcon className="w-4 h-4" />
                <span className="bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
                  Open Source Project
                </span>
              </Link>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.8 }}
              className="text-5xl md:text-7xl font-bold tracking-tight mb-6"
            >
              <span className="block">Meet Our</span>
              <span className="block bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
                Contributors
              </span>
            </motion.h1>

            <motion.p
              className="text-lg text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.8 }}
            >
              Amazing developers who are building the future of video editing.
              Every contribution makes FlyingDarkDev better.
            </motion.p>

            <motion.div
              className="flex flex-wrap justify-center gap-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7, duration: 0.8 }}
            >
              <motion.div
                whileHover={{ scale: 1.05, y: -5 }}
                className="flex items-center gap-3 px-5 py-3 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm"
              >
                <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-500">
                  <Users className="w-4 h-4 text-white" />
                </div>
                <div className="text-left">
                  <p className="text-2xl font-bold">{contributors.length}</p>
                  <p className="text-xs text-muted-foreground">Contributors</p>
                </div>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.05, y: -5 }}
                className="flex items-center gap-3 px-5 py-3 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm"
              >
                <div className="p-2 rounded-lg bg-gradient-to-br from-pink-500 to-rose-500">
                  <GitCommit className="w-4 h-4 text-white" />
                </div>
                <div className="text-left">
                  <p className="text-2xl font-bold">
                    {totalContributions.toLocaleString()}
                  </p>
                  <p className="text-xs text-muted-foreground">Contributions</p>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>

          {topContributors.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="mb-24"
            >
              <div className="text-center mb-12">
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-yellow-500/10 via-orange-500/10 to-red-500/10 border border-yellow-500/20 text-sm font-medium mb-4">
                  <Trophy className="w-4 h-4 text-yellow-500" />
                  <span className="bg-gradient-to-r from-yellow-500 via-orange-500 to-red-400 bg-clip-text text-transparent">
                    Top Contributors
                  </span>
                </span>
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
                  Leading the
                  <span className="bg-gradient-to-r from-yellow-500 via-orange-500 to-red-400 bg-clip-text text-transparent">
                    {" "}
                    Way
                  </span>
                </h2>
              </div>

              <div className="flex flex-col md:flex-row gap-8 justify-center items-end max-w-5xl mx-auto">
                {topContributors.map((contributor, index) => {
                  const positions = [1, 0, 2];
                  const orderIndex = positions[index] ?? index;
                  const isFirst = index === 0;
                  const gradientClasses = [
                    "from-yellow-400 via-orange-400 to-yellow-500",
                    "from-gray-300 via-gray-400 to-gray-300",
                    "from-amber-600 via-amber-700 to-amber-600",
                  ];

                  return (
                    <motion.div
                      key={contributor.id}
                      initial={{ opacity: 0, y: 30 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.5, delay: orderIndex * 0.15 }}
                      className={`flex-1 ${isFirst ? "md:-order-1 md:scale-110" : ""}`}
                      style={{ order: orderIndex }}
                    >
                      <Link
                        href={contributor.html_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group block"
                      >
                        <motion.div
                          whileHover={{ y: -10, scale: 1.02 }}
                          className="relative p-8 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm hover:border-purple-500/30 transition-all duration-300"
                        >
                          <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-purple-500/5 via-transparent to-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />

                          <div className="relative flex flex-col items-center">
                            <div className="relative mb-6">
                              <div
                                className={`absolute -inset-2 rounded-full bg-gradient-to-br ${gradientClasses[index]} opacity-75 blur-sm`}
                              />
                              <Avatar className="relative h-24 w-24 ring-4 ring-background shadow-2xl">
                                <AvatarImage
                                  src={contributor.avatar_url}
                                  alt={`${contributor.login}'s avatar`}
                                />
                                <AvatarFallback className="text-2xl font-bold bg-gradient-to-br from-purple-500 to-pink-500 text-white">
                                  {contributor.login.charAt(0).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              {isFirst && (
                                <div className="absolute -top-3 -right-3">
                                  <Crown className="w-8 h-8 text-yellow-500 fill-yellow-500" />
                                </div>
                              )}
                            </div>

                            <h3 className="text-xl font-bold mb-2 group-hover:text-purple-400 transition-colors">
                              {contributor.login}
                            </h3>

                            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-purple-500/20 to-pink-500/20">
                              <GitCommit className="w-4 h-4 text-purple-400" />
                              <span className="font-semibold text-purple-300">
                                {contributor.contributions}
                              </span>
                              <span className="text-sm text-muted-foreground">
                                commits
                              </span>
                            </div>
                          </div>
                        </motion.div>
                      </Link>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {otherContributors.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="mb-24"
            >
              <div className="text-center mb-12">
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-orange-500/10 border border-purple-500/20 text-sm font-medium mb-4">
                  <Star className="w-4 h-4 text-purple-500" />
                  <span className="bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
                    All Contributors
                  </span>
                </span>
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
                  Everyone Who Makes
                  <span className="bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
                    {" "}
                    FlyingDarkDev Better
                  </span>
                </h2>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {otherContributors.map((contributor, index) => (
                  <motion.div
                    key={contributor.id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.4,
                      delay: Math.min(index * 0.05, 0.5),
                    }}
                  >
                    <Link
                      href={contributor.html_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group block"
                    >
                      <motion.div
                        whileHover={{ y: -5, scale: 1.05 }}
                        className="relative p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm hover:border-purple-500/30 transition-all duration-300 text-center"
                      >
                        <Avatar className="h-14 w-14 mx-auto mb-3 ring-2 ring-white/10 group-hover:ring-purple-500/50 transition-all">
                          <AvatarImage
                            src={contributor.avatar_url}
                            alt={`${contributor.login}'s avatar`}
                          />
                          <AvatarFallback className="text-sm font-semibold bg-gradient-to-br from-purple-500 to-pink-500 text-white">
                            {contributor.login.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <h3 className="font-medium text-sm truncate group-hover:text-purple-400 transition-colors mb-1">
                          {contributor.login}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {contributor.contributions} commits
                        </p>
                      </motion.div>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {contributors.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-20"
            >
              <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 flex items-center justify-center">
                <GithubIcon className="h-10 w-10 text-white" />
              </div>
              <h3 className="text-2xl font-bold mb-3">No contributors found</h3>
              <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                Unable to load contributors at the moment. Check back later or
                view on GitHub.
              </p>
              <Link
                href="https://github.com/solobuilds/flyingdarkdev-video-editor/graphs/contributors"
                target="_blank"
                rel="noopener noreferrer"
              >
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Button
                    size="lg"
                    className="px-8 h-14 text-lg bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 hover:opacity-90 border-0 shadow-lg shadow-purple-500/25"
                  >
                    <GithubIcon className="mr-2 h-5 w-5" />
                    View on GitHub
                    <ExternalLink className="ml-2 h-4 w-4" />
                  </Button>
                </motion.div>
              </Link>
            </motion.div>
          )}

          {externalTools.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="mb-24"
            >
              <div className="text-center mb-12">
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-blue-500/10 via-cyan-500/10 to-teal-500/10 border border-blue-500/20 text-sm font-medium mb-4">
                  <Sparkles className="w-4 h-4 text-blue-500" />
                  <span className="bg-gradient-to-r from-blue-500 via-cyan-500 to-teal-400 bg-clip-text text-transparent">
                    Powered By
                  </span>
                </span>
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
                  Tools We
                  <span className="bg-gradient-to-r from-blue-500 via-cyan-500 to-teal-400 bg-clip-text text-transparent">
                    {" "}
                    Love
                  </span>
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
                {externalTools.map((tool, index) => {
                  const IconComponent = IconComponents[tool.icon];

                  return (
                    <motion.div
                      key={tool.name}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.5, delay: index * 0.1 }}
                    >
                      <Link
                        href={tool.url}
                        target="_blank"
                        className="group block"
                      >
                        <motion.div
                          whileHover={{ y: -8, scale: 1.02 }}
                          className="relative p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm hover:border-blue-500/30 transition-all duration-300 h-full"
                        >
                          <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-blue-500/5 via-transparent to-cyan-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                          <div
                            className={`relative w-12 h-12 rounded-xl bg-gradient-to-br ${gradients[index % gradients.length]} flex items-center justify-center mb-4 shadow-lg`}
                          >
                            {IconComponent && (
                              <IconComponent
                                className="w-6 h-6 text-white"
                                size={24}
                              />
                            )}
                          </div>
                          <h3 className="relative text-lg font-semibold mb-2 group-hover:text-blue-400 transition-colors">
                            {tool.name}
                          </h3>
                          <p className="relative text-sm text-muted-foreground leading-relaxed">
                            {tool.description}
                          </p>
                        </motion.div>
                      </Link>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="relative py-16"
          >
            <div className="absolute inset-0 -z-10">
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-purple-500/5 to-transparent" />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-gradient-to-br from-purple-500/20 via-pink-500/20 to-orange-500/20 rounded-full blur-3xl" />
            </div>

            <div className="max-w-4xl mx-auto text-center">
              <motion.div
                initial={{ scale: 0 }}
                whileInView={{ scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 mb-8 shadow-2xl shadow-purple-500/30"
              >
                <Users className="w-10 h-10 text-white" />
              </motion.div>

              <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-6">
                Join the
                <span className="block bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
                  Community
                </span>
              </h2>

              <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
                FlyingDarkDev is built by developers like you. Every
                contribution, no matter how small, helps make video editing more
                accessible for everyone.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                  href="https://github.com/solobuilds/flyingdarkdev-video-editor/blob/main/.github/CONTRIBUTING.md"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Button
                      size="lg"
                      className="px-8 h-14 text-lg bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 hover:opacity-90 border-0 shadow-lg shadow-purple-500/25"
                    >
                      <GithubIcon className="mr-2 h-5 w-5" />
                      Start Contributing
                    </Button>
                  </motion.div>
                </Link>
                <Link
                  href="https://github.com/solobuilds/flyingdarkdev-video-editor/issues"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Button
                      size="lg"
                      variant="outline"
                      className="px-8 h-14 text-lg border-2 border-white/20 hover:bg-white/10 hover:border-purple-500/50"
                    >
                      Browse Issues
                      <ExternalLink className="ml-2 h-5 w-5" />
                    </Button>
                  </motion.div>
                </Link>
              </div>

              <motion.p
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.6, duration: 0.6 }}
                className="mt-6 text-sm text-muted-foreground"
              >
                Open source. Community driven. Free forever.
              </motion.p>
            </div>
          </motion.div>
        </div>
      </section>
    </main>
  );
}
