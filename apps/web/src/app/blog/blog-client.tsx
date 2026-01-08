"use client";

import { motion } from "motion/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  BookOpen,
  Calendar,
  ArrowRight,
  Sparkles,
  FileText,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import type { Post } from "@/types/post";

interface BlogClientProps {
  posts: Post[];
}

export function BlogClient({ posts }: BlogClientProps) {
  const featuredPost = posts[0];
  const otherPosts = posts.slice(1);

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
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
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-orange-500/10 border border-purple-500/20 text-sm font-medium">
                <BookOpen className="w-4 h-4 text-purple-500" />
                <span className="bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
                  Latest Updates
                </span>
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.8 }}
              className="text-5xl md:text-7xl font-bold tracking-tight mb-6"
            >
              <span className="block">Our</span>
              <span className="block bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
                Blog
              </span>
            </motion.h1>

            <motion.p
              className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.8 }}
            >
              Read the latest news, tutorials, and updates about FlyingDarkDev.
              Stay informed about new features and best practices.
            </motion.p>
          </motion.div>

          {posts.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-20"
            >
              <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 flex items-center justify-center">
                <FileText className="w-10 h-10 text-white" />
              </div>
              <h3 className="text-2xl font-bold mb-3">No posts yet</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                We're working on some exciting content. Check back soon for
                updates!
              </p>
            </motion.div>
          ) : (
            <>
              {featuredPost && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6 }}
                  className="mb-16"
                >
                  <div className="text-center mb-8">
                    <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-yellow-500/10 via-orange-500/10 to-red-500/10 border border-yellow-500/20 text-sm font-medium">
                      <Sparkles className="w-4 h-4 text-yellow-500" />
                      <span className="bg-gradient-to-r from-yellow-500 via-orange-500 to-red-400 bg-clip-text text-transparent">
                        Featured Post
                      </span>
                    </span>
                  </div>

                  <Link href={`/blog/${featuredPost.slug}`} className="block">
                    <motion.div
                      whileHover={{ y: -8 }}
                      className="group relative rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm hover:border-purple-500/30 transition-all duration-300 overflow-hidden"
                    >
                      <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-purple-500/5 via-transparent to-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />

                      <div className="grid md:grid-cols-2 gap-6">
                        {featuredPost.coverImage && (
                          <div className="relative aspect-video md:aspect-auto md:h-full overflow-hidden">
                            <Image
                              src={featuredPost.coverImage}
                              alt={featuredPost.title}
                              fill
                              className="object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent to-background/80 md:block hidden" />
                          </div>
                        )}

                        <div className="relative p-8 flex flex-col justify-center">
                          <div className="flex items-center gap-4 mb-4">
                            {featuredPost.category && (
                              <span className="px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 text-xs font-medium">
                                {featuredPost.category.name}
                              </span>
                            )}
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Calendar className="w-4 h-4" />
                              {formatDate(featuredPost.publishedAt)}
                            </div>
                          </div>

                          <h2 className="text-3xl md:text-4xl font-bold mb-4 group-hover:text-purple-400 transition-colors">
                            {featuredPost.title}
                          </h2>

                          <p className="text-muted-foreground mb-6 line-clamp-3 leading-relaxed">
                            {featuredPost.description}
                          </p>

                          {featuredPost.authors &&
                            featuredPost.authors.length > 0 && (
                              <div className="flex items-center gap-3 mb-6">
                                {featuredPost.authors.map((author) => (
                                  <div
                                    key={author.id}
                                    className="flex items-center gap-2"
                                  >
                                    <Avatar className="w-8 h-8 ring-2 ring-purple-500/30">
                                      <AvatarImage
                                        src={author.image}
                                        alt={author.name}
                                      />
                                      <AvatarFallback className="text-xs bg-gradient-to-br from-purple-500 to-pink-500 text-white">
                                        {author.name.charAt(0).toUpperCase()}
                                      </AvatarFallback>
                                    </Avatar>
                                    <span className="text-sm font-medium">
                                      {author.name}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}

                          <div className="flex items-center gap-2 text-purple-400 font-medium group-hover:gap-4 transition-all">
                            Read Article
                            <ArrowRight className="w-4 h-4" />
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  </Link>
                </motion.div>
              )}

              {otherPosts.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6 }}
                >
                  <div className="text-center mb-12">
                    <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
                      More
                      <span className="bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
                        {" "}
                        Articles
                      </span>
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {otherPosts.map((post, index) => (
                      <motion.div
                        key={post.id}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{
                          duration: 0.5,
                          delay: Math.min(index * 0.1, 0.3),
                        }}
                      >
                        <Link
                          href={`/blog/${post.slug}`}
                          className="block h-full"
                        >
                          <motion.div
                            whileHover={{ y: -8, scale: 1.02 }}
                            className="group relative h-full rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm hover:border-purple-500/30 transition-all duration-300 overflow-hidden"
                          >
                            <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-purple-500/5 via-transparent to-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />

                            {post.coverImage && (
                              <div className="relative aspect-video overflow-hidden">
                                <Image
                                  src={post.coverImage}
                                  alt={post.title}
                                  fill
                                  className="object-cover transition-transform duration-500 group-hover:scale-110"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent" />
                              </div>
                            )}

                            <div className="relative p-6">
                              <div className="flex items-center gap-3 mb-3">
                                {post.category && (
                                  <span className="px-2 py-1 rounded-full bg-purple-500/20 text-purple-300 text-xs font-medium">
                                    {post.category.name}
                                  </span>
                                )}
                                <span className="text-xs text-muted-foreground">
                                  {formatDate(post.publishedAt)}
                                </span>
                              </div>

                              <h3 className="text-xl font-bold mb-3 group-hover:text-purple-400 transition-colors line-clamp-2">
                                {post.title}
                              </h3>

                              <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                                {post.description}
                              </p>

                              {post.authors && post.authors.length > 0 && (
                                <div className="flex items-center gap-2">
                                  <Avatar className="w-6 h-6 ring-1 ring-purple-500/30">
                                    <AvatarImage
                                      src={post.authors[0].image}
                                      alt={post.authors[0].name}
                                    />
                                    <AvatarFallback className="text-xs bg-gradient-to-br from-purple-500 to-pink-500 text-white">
                                      {post.authors[0].name
                                        .charAt(0)
                                        .toUpperCase()}
                                    </AvatarFallback>
                                  </Avatar>
                                  <span className="text-sm text-muted-foreground">
                                    {post.authors[0].name}
                                  </span>
                                </div>
                              )}
                            </div>
                          </motion.div>
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
