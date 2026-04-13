import { isDatabaseConfigured, query } from "@/lib/db/client";
import { extractOriginalArticle } from "@/lib/ingestion/article-extractor";
import { classifyTopic } from "@/lib/ingestion/classify-topic";
import { fetchGoogleNewsRss } from "@/lib/ingestion/google-news-rss";
import { buildCandidateQueries } from "@/lib/ingestion/queries";
import { computeSignalsForArticle } from "@/lib/risk/compute-signals";
import { getCandidates } from "@/lib/repositories/candidates";
import { getCandidateClaims } from "@/lib/repositories/documents";
import type { NewsArticle } from "@/types/news";

export async function runIngestion() {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL is required to run ingestion.");
  }

  const startedAt = new Date().toISOString();
  await query(
    `UPDATE ingestion_runs
    SET status = 'failed', finished_at = $1, error_count = error_count + 1
    WHERE status = 'running'`,
    [startedAt]
  );

  const run = await query<{ id: string }>(
    `INSERT INTO ingestion_runs (started_at, status) VALUES ($1, 'running') RETURNING id`,
    [startedAt]
  );
  const runId = Number(run.rows[0].id);

  let articlesFetched = 0;
  let articlesInserted = 0;
  let articlesUpdated = 0;
  let signalCount = 0;
  let errorCount = 0;

  try {
    const candidates = await getCandidates();

    for (const candidate of candidates) {
      const candidateQueries = buildCandidateQueries(candidate);
      for (const currentQuery of candidateQueries) {
        const feedItems = await fetchGoogleNewsRss(currentQuery);
        articlesFetched += feedItems.length;

        for (const feedItem of feedItems) {
          const extracted = await extractOriginalArticle(feedItem.googleNewsUrl);
          const topicKey = classifyTopic([feedItem.title, feedItem.description, extracted.summary, extracted.articleText]);
          const existingArticleId = await getArticleIdBySourceUrl(extracted.sourceUrl);

          const result = await query<{ id: string }>(
            `INSERT INTO news_articles (
              candidate_id, headline, publisher, source_url, google_news_url, query, published_at, ingested_at,
              topic_key, summary, author, article_text, extraction_status, extraction_error
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
            ON CONFLICT (source_url) DO UPDATE SET
              google_news_url = EXCLUDED.google_news_url,
              query = EXCLUDED.query,
              published_at = COALESCE(EXCLUDED.published_at, news_articles.published_at),
              ingested_at = EXCLUDED.ingested_at,
              topic_key = EXCLUDED.topic_key,
              summary = COALESCE(EXCLUDED.summary, news_articles.summary),
              author = COALESCE(EXCLUDED.author, news_articles.author),
              article_text = COALESCE(EXCLUDED.article_text, news_articles.article_text),
              extraction_status = EXCLUDED.extraction_status,
              extraction_error = EXCLUDED.extraction_error
            RETURNING id`,
            [
              candidate.id,
              feedItem.title,
              feedItem.publisher,
              extracted.sourceUrl,
              feedItem.googleNewsUrl,
              currentQuery,
              extracted.publishedAt ?? feedItem.publishedAt,
              new Date().toISOString(),
              topicKey,
              extracted.summary ?? feedItem.description,
              extracted.author,
              extracted.articleText,
              extracted.status,
              extracted.error
            ]
          );

          const articleId = existingArticleId || Number(result.rows[0]?.id ?? 0);
          if (!articleId) {
            errorCount += 1;
            continue;
          }

          await query(
            `INSERT INTO article_fetches (
              article_id, fetched_at, status, raw_html, extracted_summary, extracted_author, extracted_published_at, extraction_error
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
              articleId,
              new Date().toISOString(),
              extracted.status,
              extracted.rawHtml,
              extracted.summary,
              extracted.author,
              extracted.publishedAt,
              extracted.error
            ]
          );

          if (existingArticleId) {
            articlesUpdated += 1;
          } else {
            articlesInserted += 1;
          }

          const article = await getArticleById(articleId);
          if (article) {
            signalCount += await recomputeSignalsForArticle(article);
          }
        }
      }
    }

    await query(
      `UPDATE ingestion_runs
      SET finished_at = $1, status = 'success', articles_fetched = $2, articles_inserted = $3,
          articles_updated = $4, signal_count = $5, error_count = $6
      WHERE id = $7`,
      [new Date().toISOString(), articlesFetched, articlesInserted, articlesUpdated, signalCount, errorCount, runId]
    );

    return { articlesFetched, articlesInserted, articlesUpdated, signalCount, errorCount };
  } catch (error) {
    errorCount += 1;
    await query(
      `UPDATE ingestion_runs
      SET finished_at = $1, status = 'failed', articles_fetched = $2, articles_inserted = $3,
          articles_updated = $4, signal_count = $5, error_count = $6
      WHERE id = $7`,
      [new Date().toISOString(), articlesFetched, articlesInserted, articlesUpdated, signalCount, errorCount, runId]
    );
    throw error;
  }
}

export async function recomputeAllSignals() {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL is required to reprocess signals.");
  }

  const articlesResult = await query(
    `SELECT
      id,
      candidate_id AS "candidateId",
      headline,
      publisher,
      source_url AS "sourceUrl",
      google_news_url AS "googleNewsUrl",
      query,
      published_at AS "publishedAt",
      ingested_at AS "ingestedAt",
      topic_key AS "topicKey",
      summary,
      author,
      article_text AS "articleText",
      extraction_status AS "extractionStatus",
      extraction_error AS "extractionError"
    FROM news_articles`
  );

  let signalCount = 0;
  for (const row of articlesResult.rows) {
    signalCount += await recomputeSignalsForArticle(mapArticleRow(row as Record<string, unknown>));
  }
  return signalCount;
}

async function recomputeSignalsForArticle(article: NewsArticle) {
  await query(`DELETE FROM risk_signals WHERE article_id = $1`, [article.id]);
  await query(`DELETE FROM signal_evidence WHERE article_id = $1`, [article.id]);

  const clusterResult = await query(
    `SELECT
      id,
      candidate_id AS "candidateId",
      headline,
      publisher,
      source_url AS "sourceUrl",
      google_news_url AS "googleNewsUrl",
      query,
      published_at AS "publishedAt",
      ingested_at AS "ingestedAt",
      topic_key AS "topicKey",
      summary,
      author,
      article_text AS "articleText",
      extraction_status AS "extractionStatus",
      extraction_error AS "extractionError"
    FROM news_articles
    WHERE candidate_id = $1 AND topic_key = $2`,
    [article.candidateId, article.topicKey]
  );

  const clusterArticles = clusterResult.rows.map((row: Record<string, unknown>) => mapArticleRow(row));
  const claims = await getCandidateClaims(article.candidateId);
  const signals = computeSignalsForArticle({ article, clusterArticles, claims });

  for (const signal of signals) {
    await query(
      `INSERT INTO risk_signals (article_id, signal_kind, label, severity, why_shown)
      VALUES ($1, $2, $3, $4, $5)`,
      [article.id, signal.signalKind, signal.label, signal.severity, signal.whyShown]
    );

    for (const evidence of signal.evidence) {
      await query(
        `INSERT INTO signal_evidence (article_id, signal_kind, rule_key, evidence_type, excerpt, confidence)
        VALUES ($1, $2, $3, $4, $5, $6)`,
        [article.id, evidence.signalKind, evidence.ruleKey, evidence.evidenceType, evidence.excerpt, evidence.confidence]
      );
    }
  }

  return signals.length;
}

async function getArticleIdBySourceUrl(sourceUrl: string) {
  const result = await query<{ id: string }>(`SELECT id FROM news_articles WHERE source_url = $1`, [sourceUrl]);
  return Number(result.rows[0]?.id ?? 0);
}

async function getArticleById(id: number) {
  const result = await query(
    `SELECT
      id,
      candidate_id AS "candidateId",
      headline,
      publisher,
      source_url AS "sourceUrl",
      google_news_url AS "googleNewsUrl",
      query,
      published_at AS "publishedAt",
      ingested_at AS "ingestedAt",
      topic_key AS "topicKey",
      summary,
      author,
      article_text AS "articleText",
      extraction_status AS "extractionStatus",
      extraction_error AS "extractionError"
    FROM news_articles
    WHERE id = $1`,
    [id]
  );

  const row = result.rows[0];
  return row ? mapArticleRow(row as Record<string, unknown>) : undefined;
}

function mapArticleRow(row: Record<string, unknown>): NewsArticle {
  return {
    id: Number(row.id),
    candidateId: Number(row.candidateId),
    headline: String(row.headline),
    publisher: String(row.publisher),
    sourceUrl: String(row.sourceUrl),
    googleNewsUrl: String(row.googleNewsUrl),
    query: String(row.query),
    publishedAt: (row.publishedAt as string | null) ?? null,
    ingestedAt: String(row.ingestedAt),
    topicKey: String(row.topicKey),
    summary: (row.summary as string | null) ?? null,
    author: (row.author as string | null) ?? null,
    articleText: (row.articleText as string | null) ?? null,
    extractionStatus: row.extractionStatus as "partial" | "success" | "failed",
    extractionError: (row.extractionError as string | null) ?? null
  };
}
