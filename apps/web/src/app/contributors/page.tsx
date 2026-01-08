import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { ContributorsClient } from "./contributors-client";
import { EXTERNAL_TOOLS } from "@/constants/site";

export const metadata: Metadata = {
  title: "Contributors - FlyingDarkDev",
  description:
    "Meet the amazing people who contribute to FlyingDarkDev, the free and open-source video editor.",
  openGraph: {
    title: "Contributors - FlyingDarkDev",
    description:
      "Meet the amazing people who contribute to FlyingDarkDev, the free and open-source video editor.",
    type: "website",
  },
};

interface Contributor {
  id: number;
  login: string;
  avatar_url: string;
  html_url: string;
  contributions: number;
  type: string;
}

async function getContributors(): Promise<Contributor[]> {
  try {
    const response = await fetch(
      "https://api.github.com/repos/solobuilds/flyingdarkdev-video-editor/contributors?per_page=100",
      {
        headers: {
          Accept: "application/vnd.github.v3+json",
          "User-Agent": "FlyingDarkDev-Web-App",
        },
        next: { revalidate: 600 },
      } as RequestInit
    );

    if (!response.ok) {
      console.error("Failed to fetch contributors");
      return [];
    }

    const contributors = (await response.json()) as Contributor[];

    const filteredContributors = contributors.filter(
      (contributor: Contributor) => contributor.type === "User"
    );

    return filteredContributors;
  } catch (error) {
    console.error("Error fetching contributors:", error);
    return [];
  }
}

export default async function ContributorsPage() {
  const contributors = await getContributors();

  return (
    <div className="relative min-h-screen bg-background">
      <Header />
      <ContributorsClient
        contributors={contributors}
        externalTools={EXTERNAL_TOOLS}
      />
      <Footer />
    </div>
  );
}
