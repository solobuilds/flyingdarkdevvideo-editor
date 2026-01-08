import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { getPosts } from "@/lib/blog-query";
import { BlogClient } from "./blog-client";

export const metadata: Metadata = {
  title: "Blog - FlyingDarkDev",
  description:
    "Read the latest news and updates about FlyingDarkDev, the free and open-source video editor.",
  openGraph: {
    title: "Blog - FlyingDarkDev",
    description:
      "Read the latest news and updates about FlyingDarkDev, the free and open-source video editor.",
    type: "website",
  },
};

export default async function BlogPage() {
  const data = await getPosts();

  return (
    <div className="relative min-h-screen bg-background">
      <Header />
      <BlogClient posts={data?.posts || []} />
      <Footer />
    </div>
  );
}
