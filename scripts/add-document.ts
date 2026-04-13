import { query } from "@/lib/db/client";

const [candidateSlug, category, title, sourceName, sourceUrl, publishedAt, ...excerptParts] = process.argv.slice(2);

if (!candidateSlug || !category || !title || !sourceName || !sourceUrl) {
  console.error(
    "Usage: npm run add-document -- <candidate-slug> <profile|proposal|background> \"Título\" \"Fuente\" \"https://url\" \"2026-01-02T00:00:00.000Z| -\" \"Extracto opcional\""
  );
  process.exit(1);
}

async function main() {
  const candidateResult = await query<{ id: string }>(`SELECT id FROM candidates WHERE slug = $1`, [candidateSlug]);
  const candidate = candidateResult.rows[0];

  if (!candidate) {
    throw new Error(`Candidate not found: ${candidateSlug}`);
  }

  await query(
    `INSERT INTO document_sources (
      candidate_id, category, title, source_name, source_url, excerpt, extracted_text, published_at
    ) VALUES ($1, $2, $3, $4, $5, $6, NULL, $7)
    ON CONFLICT (source_url) DO UPDATE SET
      title = EXCLUDED.title,
      source_name = EXCLUDED.source_name,
      excerpt = EXCLUDED.excerpt,
      published_at = EXCLUDED.published_at`,
    [
      Number(candidate.id),
      category,
      title,
      sourceName,
      sourceUrl,
      excerptParts.length ? excerptParts.join(" ") : null,
      publishedAt && publishedAt !== "-" ? publishedAt : null
    ]
  );

  console.log(`Document stored for ${candidateSlug}: ${title}`);
}

main().catch((error) => {
  console.error("Failed to store document", error);
  process.exitCode = 1;
});
