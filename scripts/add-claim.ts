import { query } from "@/lib/db/client";

const [candidateSlug, claimType, topicKey, title, summary, sourceUrl, sourceName] = process.argv.slice(2);

if (!candidateSlug || !claimType || !topicKey || !title || !summary || !sourceUrl || !sourceName) {
  console.error(
    "Usage: npm run add-claim -- <candidate-slug> <proposal|background> <topic-key> \"Título\" \"Resumen\" \"https://url\" \"Fuente\""
  );
  process.exit(1);
}

async function main() {
  const candidateResult = await query<{ id: string }>(`SELECT id FROM candidates WHERE slug = $1`, [candidateSlug]);
  const candidate = candidateResult.rows[0];
  if (!candidate) {
    throw new Error(`Candidate not found: ${candidateSlug}`);
  }

  const documentResult = await query<{ id: string }>(
    `SELECT id FROM document_sources WHERE candidate_id = $1 AND source_url = $2`,
    [Number(candidate.id), sourceUrl]
  );
  const document = documentResult.rows[0];

  if (!document) {
    throw new Error("Document source must exist before adding a claim. Run add-document first.");
  }

  await query(
    `INSERT INTO candidate_claims (
      candidate_id, document_source_id, claim_type, topic_key, title, summary, source_name, source_url
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [Number(candidate.id), Number(document.id), claimType, topicKey, title, summary, sourceName, sourceUrl]
  );

  console.log(`Claim stored for ${candidateSlug}: ${title}`);
}

main().catch((error) => {
  console.error("Failed to store claim", error);
  process.exitCode = 1;
});
