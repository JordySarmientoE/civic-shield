import { isDatabaseConfigured, query } from "@/lib/db/client";
import type { CandidateClaim, DocumentCategory, DocumentSource } from "@/types/document";

export async function getDocumentSources(candidateId: number, category?: DocumentCategory): Promise<DocumentSource[]> {
  if (!isDatabaseConfigured()) {
    return [];
  }

  const result = category
    ? await query(
        `SELECT
          id,
          candidate_id AS "candidateId",
          category,
          title,
          source_name AS "sourceName",
          source_url AS "sourceUrl",
          excerpt,
          extracted_text AS "extractedText",
          published_at AS "publishedAt",
          created_at AS "createdAt"
        FROM document_sources
        WHERE candidate_id = $1 AND category = $2
        ORDER BY COALESCE(published_at, created_at) DESC`,
        [candidateId, category]
      )
    : await query(
        `SELECT
          id,
          candidate_id AS "candidateId",
          category,
          title,
          source_name AS "sourceName",
          source_url AS "sourceUrl",
          excerpt,
          extracted_text AS "extractedText",
          published_at AS "publishedAt",
          created_at AS "createdAt"
        FROM document_sources
        WHERE candidate_id = $1
        ORDER BY COALESCE(published_at, created_at) DESC`,
        [candidateId]
      );

  return result.rows.map((row: Record<string, unknown>) => ({
    id: Number(row.id),
    candidateId: Number(row.candidateId),
    category: String(row.category) as DocumentCategory,
    title: String(row.title),
    sourceName: String(row.sourceName),
    sourceUrl: String(row.sourceUrl),
    excerpt: (row.excerpt as string | null) ?? null,
    extractedText: (row.extractedText as string | null) ?? null,
    publishedAt: (row.publishedAt as string | null) ?? null,
    createdAt: String(row.createdAt)
  }));
}

export async function getCandidateClaims(
  candidateId: number,
  claimType?: "proposal" | "background"
): Promise<CandidateClaim[]> {
  if (!isDatabaseConfigured()) {
    return [];
  }

  const result = claimType
    ? await query(
        `SELECT
          id,
          candidate_id AS "candidateId",
          document_source_id AS "documentSourceId",
          claim_type AS "claimType",
          topic_key AS "topicKey",
          title,
          summary,
          source_name AS "sourceName",
          source_url AS "sourceUrl"
        FROM candidate_claims
        WHERE candidate_id = $1 AND claim_type = $2
        ORDER BY title ASC`,
        [candidateId, claimType]
      )
    : await query(
        `SELECT
          id,
          candidate_id AS "candidateId",
          document_source_id AS "documentSourceId",
          claim_type AS "claimType",
          topic_key AS "topicKey",
          title,
          summary,
          source_name AS "sourceName",
          source_url AS "sourceUrl"
        FROM candidate_claims
        WHERE candidate_id = $1
        ORDER BY claim_type ASC, title ASC`,
        [candidateId]
      );

  return result.rows.map((row: Record<string, unknown>) => ({
    id: Number(row.id),
    candidateId: Number(row.candidateId),
    documentSourceId: Number(row.documentSourceId),
    claimType: row.claimType as "proposal" | "background",
    topicKey: String(row.topicKey),
    title: String(row.title),
    summary: String(row.summary),
    sourceName: String(row.sourceName),
    sourceUrl: String(row.sourceUrl)
  }));
}
