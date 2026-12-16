import { MetadataRoute } from "next";

// A crawler that matches a named group ignores the "*" group entirely, so every group
// has to repeat the disallow list.
const DISALLOW = ["/admin", "/private"];

// Search / AI crawlers we want to be citable by. OAI-SearchBot feeds ChatGPT search,
// ChatGPT-User fetches pages on a user's request, PerplexityBot and Claude-SearchBot
// feed their answer engines. GPTBot, ClaudeBot and Google-Extended are model-training
// crawlers; allowed here so the brand shows up in model knowledge too.
const AI_CRAWLERS = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "GPTBot",
  "PerplexityBot",
  "Claude-SearchBot",
  "Claude-User",
  "ClaudeBot",
  "Google-Extended",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: AI_CRAWLERS,
        allow: "/",
        disallow: DISALLOW,
      },
      {
        userAgent: "*",
        allow: "/",
        disallow: DISALLOW,
      },
    ],
    sitemap: "https://moreltechnologyrd.com/sitemap.xml",
  };
}
