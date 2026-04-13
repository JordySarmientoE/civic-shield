import * as cheerio from "cheerio";
import { normalizeWhitespace, truncate } from "@/lib/utils/text";

export type ExtractedArticle = {
  sourceUrl: string;
  summary: string | null;
  author: string | null;
  publishedAt: string | null;
  articleText: string | null;
  rawHtml: string;
  status: "success" | "partial" | "failed";
  error: string | null;
};

export async function extractOriginalArticle(googleNewsUrl: string): Promise<ExtractedArticle> {
  try {
    const resolvedUrl = await resolveGoogleNewsRedirect(googleNewsUrl);
    const response = await fetch(resolvedUrl, {
      headers: {
        "user-agent": "Mozilla/5.0 CivicShieldBot/0.1"
      },
      redirect: "follow",
      signal: AbortSignal.timeout(10_000),
      next: { revalidate: 0 }
    });

    if (!response.ok) {
      return {
        sourceUrl: resolvedUrl,
        summary: null,
        author: null,
        publishedAt: null,
        articleText: null,
        rawHtml: "",
        status: "failed",
        error: `Article responded with ${response.status}`
      };
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    const metaDescription =
      $('meta[name="description"]').attr("content") ??
      $('meta[property="og:description"]').attr("content") ??
      null;

    const author =
      $('meta[name="author"]').attr("content") ??
      $('meta[property="article:author"]').attr("content") ??
      null;

    const publishedAt =
      $('meta[property="article:published_time"]').attr("content") ??
      $('time[datetime]').attr("datetime") ??
      null;

    const paragraphs = $("article p, main p, p")
      .slice(0, 8)
      .toArray()
      .map((node) => normalizeWhitespace($(node).text()))
      .filter((value) => value.length > 60);

    const articleText = paragraphs.length ? truncate(paragraphs.join(" "), 2000) : null;
    const summary = metaDescription ? truncate(normalizeWhitespace(metaDescription), 260) : articleText;

    return {
      sourceUrl: response.url,
      summary,
      author: author ? normalizeWhitespace(author) : null,
      publishedAt: publishedAt ? new Date(publishedAt).toISOString() : null,
      articleText,
      rawHtml: html,
      status: articleText || summary ? "success" : "partial",
      error: null
    };
  } catch (error) {
    return {
      sourceUrl: googleNewsUrl,
      summary: null,
      author: null,
      publishedAt: null,
      articleText: null,
      rawHtml: "",
      status: "failed",
      error: error instanceof Error ? error.message : "Unknown extraction error"
    };
  }
}

async function resolveGoogleNewsRedirect(url: string) {
  const response = await fetch(url, {
    headers: {
      "user-agent": "Mozilla/5.0 CivicShieldBot/0.1"
    },
    redirect: "follow",
    signal: AbortSignal.timeout(10_000),
    next: { revalidate: 0 }
  });

  return response.url;
}
