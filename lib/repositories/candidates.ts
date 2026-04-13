import { query, isDatabaseConfigured } from "@/lib/db/client";
import { computeCautionLevel } from "@/lib/view-models/candidate-insights";
import type { Candidate, CandidateWithStats } from "@/types/candidate";

type CandidateRow = {
  id: string | number;
  slug: string;
  fullName: string;
  party: string;
  photoUrl: string | null;
  profileSourceName: string;
  profileSourceUrl: string;
  officialWebsite: string | null;
  bio: string | null;
  createdAt: string;
  articleCount?: string | number;
  signalCount?: string | number;
  latestPublication?: string | null;
  documentedProposalCount?: string | number;
  documentedBackgroundCount?: string | number;
};

export async function getCandidates(): Promise<CandidateWithStats[]> {
  if (!isDatabaseConfigured()) {
    return [];
  }

  const result = await query<CandidateRow>(
    `SELECT
      c.id,
      c.slug,
      c.full_name AS "fullName",
      c.party,
      c.photo_url AS "photoUrl",
      c.profile_source_name AS "profileSourceName",
      c.profile_source_url AS "profileSourceUrl",
      c.official_website AS "officialWebsite",
      c.bio,
      c.created_at AS "createdAt",
      COUNT(DISTINCT a.id) AS "articleCount",
      COUNT(DISTINCT rs.id) AS "signalCount",
      MAX(a.published_at) AS "latestPublication",
      COUNT(DISTINCT CASE WHEN cc.claim_type = 'proposal' THEN cc.id END) AS "documentedProposalCount",
      COUNT(DISTINCT CASE WHEN cc.claim_type = 'background' THEN cc.id END) AS "documentedBackgroundCount"
    FROM candidates c
    LEFT JOIN news_articles a ON a.candidate_id = c.id
    LEFT JOIN risk_signals rs ON rs.article_id = a.id
    LEFT JOIN candidate_claims cc ON cc.candidate_id = c.id
    GROUP BY c.id
    ORDER BY MAX(a.published_at) DESC NULLS LAST, c.full_name ASC`
  );

  return Promise.all(
    result.rows.map(async (row: CandidateRow) => {
      const articleCount = Number(row.articleCount ?? 0);
      const signalCount = Number(row.signalCount ?? 0);
      const caution = computeCautionLevel(articleCount, signalCount);

      return {
        id: Number(row.id),
        slug: row.slug,
        fullName: row.fullName,
        party: row.party,
        photoUrl: row.photoUrl,
        profileSourceName: row.profileSourceName,
        profileSourceUrl: row.profileSourceUrl,
        officialWebsite: row.officialWebsite,
        bio: row.bio,
        createdAt: row.createdAt,
        articleCount,
        signalCount,
        latestPublication: row.latestPublication ?? null,
        documentedProposalCount: Number(row.documentedProposalCount ?? 0),
        documentedBackgroundCount: Number(row.documentedBackgroundCount ?? 0),
        topTopics: await getTopTopicsForCandidate(Number(row.id)),
        cautionLevel: caution.level,
        cautionLabel: caution.label
      };
    })
  );
}

export async function getCandidateBySlug(slug: string): Promise<Candidate | null> {
  if (!isDatabaseConfigured()) {
    return null;
  }

  const result = await query<CandidateRow>(
    `SELECT
      id,
      slug,
      full_name AS "fullName",
      party,
      photo_url AS "photoUrl",
      profile_source_name AS "profileSourceName",
      profile_source_url AS "profileSourceUrl",
      official_website AS "officialWebsite",
      bio,
      created_at AS "createdAt"
    FROM candidates
    WHERE slug = $1`,
    [slug]
  );

  const row = result.rows[0];
  if (!row) {
    return null;
  }

  return {
    id: Number(row.id),
    slug: row.slug,
    fullName: row.fullName,
    party: row.party,
    photoUrl: row.photoUrl,
    profileSourceName: row.profileSourceName,
    profileSourceUrl: row.profileSourceUrl,
    officialWebsite: row.officialWebsite,
    bio: row.bio,
    createdAt: row.createdAt
  };
}

export async function createOrUpdateCandidate(input: {
  slug: string;
  fullName: string;
  party: string;
  photoUrl: string | null;
  profileSourceName: string;
  profileSourceUrl: string;
  officialWebsite: string | null;
  bio: string | null;
}) {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL is required.");
  }

  await query(
    `INSERT INTO candidates (
      slug, full_name, party, photo_url, profile_source_name, profile_source_url, official_website, bio
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    ON CONFLICT (slug) DO UPDATE SET
      full_name = EXCLUDED.full_name,
      party = EXCLUDED.party,
      photo_url = EXCLUDED.photo_url,
      profile_source_name = EXCLUDED.profile_source_name,
      profile_source_url = EXCLUDED.profile_source_url,
      official_website = EXCLUDED.official_website,
      bio = EXCLUDED.bio`,
    [
      input.slug,
      input.fullName,
      input.party,
      input.photoUrl,
      input.profileSourceName,
      input.profileSourceUrl,
      input.officialWebsite,
      input.bio
    ]
  );
}

async function getTopTopicsForCandidate(candidateId: number) {
  const result = await query<{ topicKey: string }>(
    `SELECT topic_key AS "topicKey"
    FROM news_articles
    WHERE candidate_id = $1
    GROUP BY topic_key
    ORDER BY COUNT(*) DESC, topic_key ASC
    LIMIT 3`,
    [candidateId]
  );

  return result.rows.map((row: { topicKey: string }) => row.topicKey);
}
