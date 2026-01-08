export const SITE_URL = "https://flyingdarkdev.com";

export const SITE_INFO = {
  title: "FlyingDarkDev",
  description:
    "Create stunning videos with the most powerful free video editor. Beautiful, fast, and works everywhere.",
  url: SITE_URL,
  openGraphImage: "/open-graph/default.jpg",
  twitterImage: "/open-graph/default.jpg",
  favicon: "/favicon.ico",
};

export const SOCIAL_LINKS = {
  github: "https://github.com/solobuilds",
  twitter: "https://x.com/darkdev064",
  discord: "https://discord.com/flyingdarkdev",
};

export const EXTERNAL_TOOLS = [
  {
    name: "Marble",
    description:
      "Modern headless CMS for content management and the blog for FlyingDarkDev",
    url: "https://marblecms.com?utm_source=flyingdarkdev",
    icon: "MarbleIcon" as const,
  },
  {
    name: "Vercel",
    description: "Platform where we deploy and host FlyingDarkDev",
    url: "https://vercel.com?utm_source=flyingdarkdev",
    icon: "VercelIcon" as const,
  },
  {
    name: "Databuddy",
    description: "GDPR compliant analytics and user insights for FlyingDarkDev",
    url: "https://databuddy.cc?utm_source=flyingdarkdev",
    icon: "DataBuddyIcon" as const,
  },
];
