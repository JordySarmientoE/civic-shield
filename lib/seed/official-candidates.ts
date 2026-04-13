import { OFFICIAL_CANDIDATE_SOURCE, OFFICIAL_CANDIDATES } from "@/data/official-candidates";
import { isDatabaseConfigured, query } from "@/lib/db/client";

export async function seedOfficialCandidates() {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL is required to seed official candidates.");
  }

  for (const [slug, fullName, party, bio, officialWebsite] of OFFICIAL_CANDIDATES) {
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
        slug,
        fullName,
        party,
        null,
        OFFICIAL_CANDIDATE_SOURCE.sourceName,
        OFFICIAL_CANDIDATE_SOURCE.sourceUrl,
        officialWebsite,
        bio
      ]
    );
  }
}
