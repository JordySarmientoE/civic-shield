import { XMLParser } from "fast-xml-parser";
import { normalizeWhitespace } from "@/lib/utils/text";

type RssItem = {
  title: string;
  link: string;
  pubDate?: string;
  source?: string | { "#text"?: string };
  description?: string;
};

export type RawFeedArticle = {
  title: string;
  googleNewsUrl: string;
  publishedAt: string | null;
  publisher: string;
  description: string | null;
};

const parser = new XMLParser({
  ignoreAttributes: false,
  trimValues: true
});

export async function fetchGoogleNewsRss(query: string) {
  const url = buildGoogleNewsRssUrl(query);
  const response = await fetch(url, {
    headers: {
      "user-agent": "CivicShieldBot/0.1 (+https://civicshield.local)"
    },
    signal: AbortSignal.timeout(10_000),
    next: { revalidate: 0 }
  });

  if (!response.ok) {
    throw new Error(`Google News RSS responded with ${response.status}`);
  }

  const xml = await response.text();
  const parsed = parser.parse(xml) as {
    rss?: { channel?: { item?: RssItem | RssItem[] } };
  };
  const items = parsed.rss?.channel?.item ?? [];
  const list = Array.isArray(items) ? items : [items];

  return list
    .filter((item): item is RssItem => Boolean(item?.title && item?.link))
    .slice(0, 8)
    .map<RawFeedArticle>((item) => ({
      title: normalizeWhitespace(item.title),
      googleNewsUrl: item.link,
      publishedAt: item.pubDate ? new Date(item.pubDate).toISOString() : null,
      publisher:
        typeof item.source === "string"
          ? normalizeWhitespace(item.source)
          : normalizeWhitespace(item.source?.["#text"] ?? "Google News"),
      description: item.description ? normalizeWhitespace(item.description) : null
    }));
}

export function buildGoogleNewsRssUrl(query: string) {
  const params = new URLSearchParams({
    q: query,
    hl: "es-419",
    gl: "PE",
    ceid: "PE:es-419"
  });
  return `https://news.google.com/rss/search?${params.toString()}`;
}
