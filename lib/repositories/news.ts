import { isDatabaseConfigured, query } from "@/lib/db/client";
import type { NewsArticleWithSignals, RiskSignal, SignalEvidence, TopicClusterSummary } from "@/types/news";

export async function getNewsByCandidate(candidateId: number): Promise<NewsArticleWithSignals[]> {
  if (!isDatabaseConfigured()) {
    return [];
  }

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
    WHERE candidate_id = $1
    ORDER BY COALESCE(published_at, ingested_at) DESC`,
    [candidateId]
  );

  return Promise.all(
    result.rows.map(async (row: Record<string, unknown>) => ({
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
      extractionError: (row.extractionError as string | null) ?? null,
      signals: await getSignalsForArticle(Number(row.id))
    }))
  );
}

export async function getTopicSummaries(candidateId: number): Promise<TopicClusterSummary[]> {
  if (!isDatabaseConfigured()) {
    return [];
  }

  const result = await query(
    `SELECT
      a.topic_key AS "topicKey",
      COUNT(*) AS "articleCount",
      COUNT(DISTINCT a.publisher) AS "publisherCount",
      COUNT(DISTINCT rs.id) AS "signalCount",
      MAX(a.headline) AS "latestHeadline",
      MAX(rs.label) AS "strongestSignalLabel"
    FROM news_articles a
    LEFT JOIN risk_signals rs ON rs.article_id = a.id
    WHERE a.candidate_id = $1
    GROUP BY a.topic_key
    ORDER BY COUNT(*) DESC, a.topic_key ASC`,
    [candidateId]
  );

  return result.rows.map((row: Record<string, unknown>) => ({
    topicKey: String(row.topicKey),
    articleCount: Number(row.articleCount),
    publisherCount: Number(row.publisherCount),
    signalCount: Number(row.signalCount),
    latestHeadline: (row.latestHeadline as string | null) ?? null,
    strongestSignalLabel: (row.strongestSignalLabel as string | null) ?? null
  }));
}

export async function getDashboardStats() {
  if (!isDatabaseConfigured()) {
    return {
      candidateCount: 0,
      articleCount: 0,
      signalCount: 0,
      lastUpdated: null
    };
  }

  const result = await query(
    `SELECT
      COUNT(DISTINCT c.id) AS "candidateCount",
      COUNT(DISTINCT a.id) AS "articleCount",
      COUNT(DISTINCT rs.id) AS "signalCount",
      MAX(a.ingested_at) AS "lastUpdated"
    FROM candidates c
    LEFT JOIN news_articles a ON a.candidate_id = c.id
    LEFT JOIN risk_signals rs ON rs.article_id = a.id`
  );

  const row = result.rows[0] as Record<string, unknown>;
  return {
    candidateCount: Number(row?.candidateCount ?? 0),
    articleCount: Number(row?.articleCount ?? 0),
    signalCount: Number(row?.signalCount ?? 0),
    lastUpdated: (row?.lastUpdated as string | null) ?? null
  };
}

async function getSignalsForArticle(articleId: number): Promise<RiskSignal[]> {
  const result = await query(
    `SELECT
      id,
      article_id AS "articleId",
      signal_kind AS "signalKind",
      label,
      severity,
      why_shown AS "whyShown",
      created_at AS "createdAt"
    FROM risk_signals
    WHERE article_id = $1
    ORDER BY CASE severity WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END, label ASC`,
    [articleId]
  );

  return Promise.all(
    result.rows.map(async (row: Record<string, unknown>) => ({
      id: Number(row.id),
      articleId: Number(row.articleId),
      signalKind: row.signalKind as RiskSignal["signalKind"],
      label: String(row.label),
      severity: row.severity as RiskSignal["severity"],
      whyShown: String(row.whyShown),
      createdAt: String(row.createdAt),
      evidence: await getEvidenceForSignal(articleId, String(row.signalKind))
    }))
  );
}

async function getEvidenceForSignal(articleId: number, signalKind: string): Promise<SignalEvidence[]> {
  const result = await query(
    `SELECT
      id,
      article_id AS "articleId",
      signal_kind AS "signalKind",
      rule_key AS "ruleKey",
      evidence_type AS "evidenceType",
      excerpt,
      confidence,
      created_at AS "createdAt"
    FROM signal_evidence
    WHERE article_id = $1 AND signal_kind = $2
    ORDER BY confidence DESC, id ASC`,
    [articleId, signalKind]
  );

  return result.rows.map((row: Record<string, unknown>) => ({
    id: Number(row.id),
    articleId: Number(row.articleId),
    signalKind: row.signalKind as SignalEvidence["signalKind"],
    ruleKey: String(row.ruleKey),
    evidenceType: row.evidenceType as SignalEvidence["evidenceType"],
    excerpt: String(row.excerpt),
    confidence: Number(row.confidence),
    createdAt: String(row.createdAt)
  }));
}
