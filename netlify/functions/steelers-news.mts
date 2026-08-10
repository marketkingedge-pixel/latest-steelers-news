import type { Context, Config } from "@netlify/functions";

// Public RSS feeds covering Pittsburgh Steelers news. Fetched server-side
// so the browser never hits CORS issues and we can merge multiple sources.
const FEEDS: { url: string; source: string }[] = [
  { url: "https://steelerswire.usatoday.com/feed/", source: "Steelers Wire" },
  { url: "https://steelersdepot.com/feed/", source: "Steelers Depot" },
  { url: "https://www.behindthesteelcurtain.com/rss/index.xml", source: "Behind the Steel Curtain" },
  { url: "https://stillcurtain.com/rss/current", source: "Still Curtain" },
];

interface NewsItem {
  title: string;
  link: string;
  summary: string;
  pubDate: string;
  source: string;
}

function decodeEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/<[^>]+>/g, "")
    .trim();
}

function extractTag(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return match ? decodeEntities(match[1]) : "";
}

function extractLink(block: string): string {
  const simple = block.match(/<link>([\s\S]*?)<\/link>/i);
  if (simple && simple[1].trim()) return decodeEntities(simple[1]);
  const atom = block.match(/<link[^>]*href=["']([^"']+)["']/i);
  return atom ? atom[1] : "";
}

function parseRSS(xml: string, source: string): NewsItem[] {
  const items: NewsItem[] = [];
  const blocks = xml.match(/<item[\s\S]*?<\/item>/gi) || xml.match(/<entry[\s\S]*?<\/entry>/gi) || [];
  for (const block of blocks) {
    const title = extractTag(block, "title");
    const link = extractLink(block);
    const summary = extractTag(block, "description") || extractTag(block, "summary") || extractTag(block, "content");
    const pubDate =
      extractTag(block, "pubDate") || extractTag(block, "published") || extractTag(block, "updated") || "";
    if (title && link) {
      items.push({ title, link, summary, pubDate, source });
    }
  }
  return items;
}

async function fetchFeed(feed: { url: string; source: string }): Promise<NewsItem[]> {
  try {
    const res = await fetch(feed.url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; LatestSteelersNewsBot/1.0; +https://lateststeelersnews.com)",
        Accept: "application/rss+xml, application/xml, text/xml, */*",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const xml = await res.text();
    return parseRSS(xml, feed.source);
  } catch {
    return [];
  }
}

export default async (req: Request, _context: Context) => {
  const url = new URL(req.url);
  const limit = Math.min(Number(url.searchParams.get("limit")) || 12, 40);

  const results = await Promise.all(FEEDS.map(fetchFeed));
  let items = results.flat();

  // De-duplicate by normalized title
  const seen = new Set<string>();
  items = items.filter((item) => {
    const key = item.title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 60);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // Sort newest first
  items.sort((a, b) => {
    const da = new Date(a.pubDate).getTime() || 0;
    const db = new Date(b.pubDate).getTime() || 0;
    return db - da;
  });

  items = items.slice(0, limit);

  return new Response(JSON.stringify(items), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
    },
  });
};

export const config: Config = {
  path: "/api/steelers-news",
};
